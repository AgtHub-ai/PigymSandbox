import asyncio
import time
from typing import AsyncIterable, List, TYPE_CHECKING

import pandas as pd
from pydantic import TypeAdapter
from redis.asyncio.client import Redis
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import config
from app.database.mongodb.models import InitStateStore, SandboxStateStore
from app.database.mysql.conn import get_async_context_session, Transaction
from app.database.mysql.repos.character import CharacterModel
from app.database.mysql.repos.frame import FrameModel, FrameRepo
from app.database.mysql.repos.sandbox import SandboxModel, SandboxRepo
from app.database.obs import ObsClient
from app.exceptions.exceptions import SandboxErr
from app.schemas.common import NullModel
from app.schemas.const import CharacterType, ItemRunType, SandboxRunStatus
from app.schemas.sandbox import (
    SandboxCreateBody, SandboxListPageBody, SandboxListResult, SandboxOptionModel, SandboxReplayBody,
    SandboxUpdateBody,
)
from app.schemas.state import Agent, CharacterFile, Player, SandboxState
from app.schemas.websocket import StateFrameBody, StateFrameStop, StateFrameUpdate
from app.simulator import ActiveItem, LlmClient, Robot, Simulator, World
from app.utils.general import sse_data
from app.utils.logger import get_logger
from app.utils.runtime import Runtime

if TYPE_CHECKING:
    from app.services.material import MaterialService
    from app.services.character import CharacterService
    from app.services.actitem import ActItemService
    from app.services.profile import ProfileService

logger = get_logger('sandbox')


class SandboxService:

    def __init__(
            self,
            asess: AsyncSession = None,
            obs: ObsClient = None,
            redis: Redis = None,
            material_service: 'MaterialService' = None,
            character_service: 'CharacterService' = None,
            actitem_service: 'ActItemService' = None,
            profile_service: 'ProfileService' = None,
    ):
        self.obs = obs
        self.asess = asess
        self.redis = redis
        self.sandbox_repo = SandboxRepo(asess)
        self.frame_repo = FrameRepo(asess)
        self.material_service = material_service
        self.character_service = character_service
        self.actitem_service = actitem_service
        self.profile_service = profile_service

    async def create_sandbox(self, body: SandboxCreateBody) -> SandboxModel:
        profile = await self.profile_service.fetch_one_profile(body.profile_id)
        current_time = time.time()
        sandbox = SandboxModel(
            sandbox_name=body.name,
            preview_key=body.preview_key,
            timeout=body.timeout,
            begin_at=body.begin_at or current_time,
            running_status=SandboxRunStatus.PENDING,
            create_at=int(current_time),
            detail='创建成功',
            profile_id=profile.id,
        )

        init_state = await InitStateStore.get_by_profile_id(profile_id=profile.id)
        state = init_state.state
        state.state.world.sandbox_id = sandbox.id
        state.state.world.name = sandbox.sandbox_name

        await SandboxStateStore(sandbox_id=sandbox.id, state=state).save()
        await self.sandbox_repo.create_by_obj(sandbox)
        return sandbox

    async def fetch_one_sandbox(self, sandbox_id: int) -> SandboxModel:
        return await self.sandbox_repo.fetch_one(sandbox_id)

    async def delete_sandbox(self, sandbox_id: int):
        sandbox = await self.fetch_one_sandbox(sandbox_id)
        if sandbox.running_status in SandboxRunStatus.not_allow_change_status():
            raise SandboxErr(detail='沙盒进行中或恢复中不能删除')
        await self.sandbox_repo.delete_by_pkey(sandbox_id)

    async def update_sandbox(self, body: SandboxUpdateBody) -> SandboxModel:
        sandbox = await self.fetch_one_sandbox(body.sandbox_id)
        sandbox.sandbox_name = body.name or sandbox.sandbox_name
        sandbox.timeout = body.timeout or sandbox.timeout
        sandbox.preview_key = body.preview_key or sandbox.preview_key
        sandbox = await self.sandbox_repo.update_by_obj(sandbox)
        return sandbox

    async def update_sandbox_obj(self, sandbox: SandboxModel, data: dict = None) -> SandboxModel:
        if data is not None:
            return await self.sandbox_repo.update_by_data(sandbox, data)
        else:
            return await self.sandbox_repo.update_by_obj(sandbox)

    async def reset(self, sandbox_id: int):
        sandbox = await self.fetch_one_sandbox(sandbox_id)
        if sandbox.running_status in SandboxRunStatus.not_allow_change_status():
            raise SandboxErr(detail='沙盒进行中或恢复中不能重置')

        profile = await self.profile_service.fetch_one_profile(sandbox.profile_id)
        init_state = await InitStateStore.get_by_profile_id(profile_id=profile.id)
        state = init_state.state

        async with Transaction(self.asess):

            # 重新添加 character
            character_ls = await self.character_service.fetch_all_by_sandbox_id(sandbox_id=sandbox.id)
            exclude_fields = ['id', 'create_at', 'update_at', 'delete_at', 'delete_by', 'update_by']

            for character in character_ls:
                sprite = await self.material_service.fetch_one_sprite(character.sprite_id)
                character_file = CharacterFile(
                    type='atlas',
                    key=character.sprite_id,
                    textureURL=sprite.texture_key,
                    atlasURL=sprite.sprite_json_key
                )

                new_character = CharacterModel(**character.model_dump(exclude=exclude_fields))
                await self.character_service.character_repo.create_by_obj(new_character)
                await self.character_service.delete_character_obj(character)

                match character.character_type:
                    case CharacterType.AGENT:
                        agent = Agent(
                            sprite_id=sprite.id,
                            agent_id=new_character.id,
                            name=new_character.character_name,
                            position=new_character.init_pos,
                            direction=new_character.init_direction,
                            attrs={}
                        )
                        state.add_agent(agent)
                        state.add_character_material_file(character_file, 'agent')
                    case CharacterType.PLAYER:
                        player = Player(
                            sprite_id=sprite.id,
                            player_id=new_character.id,
                            name=new_character.character_name,
                            position=new_character.init_pos,
                            direction=new_character.init_direction,
                            attrs={}
                        )
                        state.add_player(player)
                        state.add_character_material_file(character_file, 'player')

            # 删除 record 表信息
            await self.frame_repo.delete_all(criterion=[FrameModel.sandbox_id == sandbox_id])

            # 保存 sandbox 信息
            sandbox.running_status = SandboxRunStatus.PENDING
            sandbox.detail = '重置完成'
            await self.sandbox_repo.update_by_obj(sandbox)

            # 重新保存 state
            state_store = await SandboxStateStore.get_by_sandbox_id(sandbox_id=sandbox.id)
            state_store.state = state
            await state_store.save()

        return sandbox

    async def start(self, sandbox_id: int):
        sandbox = await self.fetch_one_sandbox(sandbox_id)
        actitem_ls = await self.actitem_service.fetch_all_by_sandbox_id(sandbox_id)
        state_store = await SandboxStateStore.get_by_sandbox_id(sandbox_id=sandbox_id)
        state = state_store.state
        logger.info(f'sandbox status: {sandbox.running_status}')

        # 没有精灵不能开始
        if len(state.get_all_agent()) == 0:
            raise SandboxErr(detail='未创建智能体')

        # 未开始状态
        if sandbox.running_status == SandboxRunStatus.PENDING:
            logger.info('create runtime store')

            robots = []
            for agent in state.get_all_agent():
                character = await self.character_service.fetch_one_character(character_id=agent.agent_id)
                llm_config = config.get('llm') if isinstance(character.llm, NullModel) else character.llm.model_dump()
                robots.append(
                    Robot(
                        name=character.character_name,
                        enable=character.enable,
                        robot_id=character.robot_id,
                        description=character.description,
                        pos=character.init_pos,
                        attrs=character.init_attrs,
                        direction=character.init_direction,
                        mem_includes=character.memory,
                        llm_client=LlmClient(**llm_config),
                    )
                )

            actitems = []
            for item in actitem_ls:
                if item.irtype == ItemRunType.Text:
                    llm_client = config.get('llm') if isinstance(item.llm, NullModel) else item.llm.model_dump()
                else:
                    llm_client = item.llm.model_dump()
                actitems.append(
                    TypeAdapter(ActiveItem).validate_python(
                        {
                            'irtype': item.irtype,
                            'actitem_id': item.actitem_id,
                            'region': item.region,
                            'name': item.item_name,
                            'description': item.description,
                            'state': item.init_state,
                            'permitted': item.permitted,
                            'llm_client': llm_client,
                            'rules': item.rules,
                        }
                    )
                )

            world = World(env_id=sandbox.env_id, map=state.grid)

            sim = Simulator.create(
                run_id=sandbox.run_id,
                world=world,
                robots=robots,
                actitems=actitems,
                timeout=sandbox.timeout,
                begin_at=sandbox.begin_at,
                speed=1.0,
                langfuse_config=config.get('langfuse')
            )
            rt = await Runtime.create(sim=sim)

            success = await rt.start()
            if success:
                sandbox.detail = '首次运行中'
                sandbox.running_status = SandboxRunStatus.RUNNING
            await self.update_sandbox_obj(sandbox)

        # 停止状态情况下从 mongodb 恢复
        elif sandbox.running_status == SandboxRunStatus.PAUSED:
            logger.info('resume from runtime store')
            rt = await Runtime.load_from_store(run_id=sandbox.run_id)
            rt.sim.timeout = sandbox.timeout

            if rt.is_timeout:
                raise SandboxErr(detail='已达到最大运行时间')

            success = await rt.start()
            if success:
                sandbox.detail = '继续运行中'
                sandbox.running_status = SandboxRunStatus.RUNNING
            await self.update_sandbox_obj(sandbox)

        # 已经在运行中则不需要额外操作
        elif sandbox.running_status == SandboxRunStatus.RUNNING:
            if Runtime.get_runtime(run_id=sandbox.run_id) is not None:
                logger.info('already running')
            else:
                raise SandboxErr(detail='runtime 运行错误')

    async def pause(self, sandbox_id: int):
        sandbox = await self.fetch_one_sandbox(sandbox_id)

        if sandbox.running_status == SandboxRunStatus.PENDING:
            raise SandboxErr(detail='当前沙盒还未启动')

        rt = Runtime.get_runtime(run_id=sandbox.run_id)
        if rt is not None:
            await rt.pause()
            await rt.delete()

        update_data = {
            SandboxModel.running_status.name: SandboxRunStatus.PAUSED,
            SandboxModel.detail.name: '已暂停'
        }

        await self.update_sandbox_obj(sandbox, update_data)

    async def replay(self, body: SandboxReplayBody) -> AsyncIterable[str]:
        pass_records = await self.frame_repo.fetch_all(
            criterion=[
                FrameModel.sandbox_id == body.sandbox_id,
                FrameModel.simulator_time < body.begin_at,
            ],
            order=FrameModel.simulator_time.name,
            order_desc=False
        )

        logger.info(f'ignore replay records: {len(pass_records)}')

        state_store = await SandboxStateStore.get_by_sandbox_id(sandbox_id=body.sandbox_id)
        state = state_store.state.model_copy(deep=True)
        for record in pass_records:
            state = self.update_state(state=state, update=record.frame)

        replay_frames = await self.frame_repo.fetch_all(
            criterion=[
                FrameModel.sandbox_id == body.sandbox_id,
                FrameModel.simulator_time >= body.begin_at,
            ],
            order=FrameModel.simulator_time.name,
            order_desc=False
        )

        if len(replay_frames) != 0:
            df = pd.DataFrame([{'time': x.simulator_time, 'data': x} for x in replay_frames])
            df['diff'] = df['time'].astype(float).diff().fillna(0.0)

        else:
            df = pd.DataFrame()

        async def g():
            nonlocal state

            # 首先返回当前状态
            yield sse_data(state.model_dump_json())

            # 返回后续状态更新
            for idx, i in df.iterrows():
                await asyncio.sleep(i['diff'] / body.speed)
                yield sse_data(StateFrameUpdate.model_validate(i['data'].frame).model_dump_json())

            # 返回结束标志
            yield sse_data(StateFrameStop().model_dump_json())

        return g()

    async def list_sandbox(self, body: SandboxListPageBody) -> SandboxListResult:
        criterion = []
        if body.key:
            criterion.append(SandboxModel.sandbox_name.like(f'%{body.key}%'))

        if body.profile_id:
            criterion.append(SandboxModel.profile_id == body.profile_id)

        sandbox_ls, total_items, total_pages = await self.sandbox_repo.paginate(
            criterion=criterion,
            page=body.page_num,
            limit=body.page_size,
            order=body.order_by,
            order_desc=body.desc
        )

        data = [await self.sandbox_with_option(x, with_state=body.with_state) for x in sandbox_ls]
        return SandboxListResult(data=data, total_items=total_items, total_pages=total_pages)

    async def sandbox_with_option(self, sandbox: SandboxModel, with_state: bool = True) -> SandboxOptionModel:
        elapsed = 0
        if sandbox.running_status == SandboxRunStatus.PENDING:
            elapsed = 0

        # runtime 运行中的
        elif sandbox.running_status == SandboxRunStatus.RUNNING and Runtime.get_runtime(run_id=sandbox.run_id):
            runtime = Runtime.get_runtime(run_id=sandbox.run_id)
            elapsed = runtime.sim.elapsed

        # runtime 停止中的
        elif sandbox.running_status in SandboxRunStatus.has_runtime():
            runtime = await Runtime.load_from_store(run_id=sandbox.run_id)
            elapsed = runtime.sim.elapsed

        if with_state:
            state = (await SandboxStateStore.get_by_sandbox_id(sandbox_id=sandbox.id)).state
        else:
            state = NullModel()

        if sandbox.preview_key:
            preview_url = f'{self.obs.get_base_url()}{sandbox.preview_key}'
        else:
            preview_url = ''
        return SandboxOptionModel(**sandbox.model_dump(), elapsed=elapsed, state=state, preview_url=preview_url)

    async def ws_update_state(self, sandbox_id: int | str, update: StateFrameBody):
        sandbox = await self.fetch_one_sandbox(sandbox_id)

        if sandbox.running_status != SandboxRunStatus.RUNNING:
            return

        state_store = await SandboxStateStore.get_by_sandbox_id(sandbox_id=sandbox.id)
        state = state_store.state

        match update.player:
            case Player():
                state.update_player(update.player)

        state_store.state = state
        await state_store.save()

    @staticmethod
    def update_state(state: SandboxState, update: StateFrameUpdate) -> SandboxState:
        if isinstance(update.player, Player):
            state.update_player(update.player)

        if isinstance(update.agent, Agent):
            state.update_agent(update.agent)

        return state

    @classmethod
    async def shutdown_all_runtime(cls):
        async def _shutdown(runtime: Runtime):
            await runtime.pause()
            await runtime.delete()

        async with get_async_context_session() as asess:
            sandbox_service = SandboxService(asess)
            runtimes = []
            for rt in await Runtime.all_running():
                sandbox = await sandbox_service.fetch_one_sandbox(sandbox_id=rt.run_id)
                update_data = {
                    SandboxModel.running_status.name: SandboxRunStatus.RECOVERING,
                    SandboxModel.detail.name: '恢复中'
                }
                await sandbox_service.update_sandbox_obj(sandbox, update_data)
                runtimes.append(rt)

        await asyncio.gather(*[_shutdown(rt) for rt in runtimes])

    @classmethod
    async def resume_all_runtime(cls):
        async with get_async_context_session() as asess:
            sandbox_service = SandboxService(asess)
            recovering_sandbox = await sandbox_service.all_recovering_sandbox()
            runtimes = []
            for sandbox in recovering_sandbox:
                logger.info(f'resume sandbox: {sandbox.run_id}')
                update_data = {
                    SandboxModel.running_status.name: SandboxRunStatus.RUNNING,
                    SandboxModel.detail.name: '已恢复'
                }
                await sandbox_service.update_sandbox_obj(sandbox, update_data)

                runtime = await Runtime.load_from_store(run_id=sandbox.run_id)
                runtime.sim.timeout = sandbox.timeout
                runtimes.append(runtime)

            await asyncio.gather(*[rt.start() for rt in runtimes])

    async def all_recovering_sandbox(self) -> List[SandboxModel]:
        return await self.sandbox_repo.all_recovering_sandbox()

    async def create_frame(
            self,
            sandbox_id: int,
            frame_update: StateFrameUpdate
    ) -> FrameModel:
        record = FrameModel(sandbox_id=sandbox_id, simulator_time=frame_update.simulator_time, frame=frame_update)
        await self.frame_repo.create_by_obj(record)
        return record
