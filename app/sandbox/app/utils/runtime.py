import asyncio
from typing import Dict, List, NewType

from pydantic import BaseModel, Field, field_validator, PrivateAttr
from redis.asyncio.client import Redis, StrictRedis

from app.config import config
from app.database.kafka.producer import KafkaProducer
from app.database.mongodb.models import RuntimeStore, SandboxStateStore
from app.database.mysql.conn import get_async_context_session
from app.database.redis.channel import StateRedisChannel
from app.schemas.common import NullModel
from app.schemas.const import SandboxRunStatus
from app.schemas.kafka import StateFrameData, StateFrameMessage
from app.schemas.websocket import ActItemInspect, AgentWithInspect, ConvInspect, Inspect, StateFrameUpdate
from app.simulator import ReactLoop, Simulator
from app.simulator.react import ConvAction, ErrorAction, MoveAction, NavigationAction
from app.utils.logger import get_logger

logger = get_logger('runtime')

RunId = NewType('RunId', str)

instance: Dict[RunId, 'Runtime'] = {}


class Runtime(BaseModel):
    run_id: RunId | int = Field(description='运行ID')
    sim: Simulator = Field(description='模拟器')

    _redis: Redis | None = PrivateAttr(None)

    @field_validator('run_id')
    def run_id_to_str(cls, v):
        return str(v)

    @property
    def redis(self) -> Redis:
        if self._redis is None:
            self._redis = StrictRedis(
                host=config.get('redis.host'),
                port=config.get('redis.port'),
                db=config.get('redis.db'),
                password=config.get('redis.password'),
                decode_responses=True
            )

        return self._redis

    async def pause(self):
        if self.is_running:
            await self.sim.pause()
            await self.save_to_store()
            await StateRedisChannel(redis=self.redis, sandbox_id=self.run_id).notify_close()
        await self.redis.aclose()

    @property
    def is_timeout(self) -> bool:
        return self.sim.is_timeout

    @property
    def timeout(self) -> int:
        return self.sim.timeout

    async def start(self) -> bool:
        if self.sim.is_timeout:
            logger.error(f'已超过设置运行最大时间')
            return False

        async def callback(react_loop: ReactLoop):

            robot_resp = react_loop.robot_resp

            state_store = await SandboxStateStore.get_by_sandbox_id(sandbox_id=self.run_id)
            state = state_store.state
            agent = state.get_agent(agent_id=robot_resp.robot_id)

            # 更新 agent 状态
            robot = self.sim.world.get_robot(robot_id=robot_resp.robot_id)

            conv_inspect = NullModel()
            if robot is not None:
                agent.attrs = robot.attrs
                agent.position = robot.pos
                agent.direction = robot.direction

                inspect = Inspect(
                    observation=react_loop.robot_event.event.observation_desc(),
                    thought=robot_resp.action.thought,
                    memory=react_loop.memory_info.search_to_string(),
                    action=robot_resp.action.action_desc(),
                    feedback=react_loop.feedback,
                    chang=react_loop.memory_info.alter_to_string(),
                    display=robot_resp.action.thought,
                )

                match robot_resp.action:

                    case MoveAction():
                        inspect.chang += f'Move: {agent.position} -> {robot_resp.action.to_pos(agent.position)}\n'

                    case ConvAction(content=content):
                        inspect.display = robot_resp.action.action_desc()
                        conv_inspect = ConvInspect(agent_id=robot_resp.robot_id, content=content)

                    case ErrorAction(content=content):
                        inspect.display = content

                    case NavigationAction():
                        inspect.chang += f'Navigate: {agent.position} -> {robot.pos}\n'
            else:
                inspect = Inspect(alive=False)

            agent_with_inspect = AgentWithInspect(**agent.model_dump(), inspect=inspect)

            # 更新物品状态
            actitem_inspect = NullModel()
            if react_loop.actitem_update is not None:
                actitem_inspect = ActItemInspect(**react_loop.actitem_update.model_dump())

            frame_update = StateFrameUpdate(
                agent=agent_with_inspect,
                actitem=actitem_inspect,
                conv=conv_inspect,
                session_id=react_loop.robot_event.session_id,
                event_id=react_loop.robot_event.event.event_id,
                simulator_time=react_loop.robot_event.create_simulator_time,
            )
            await StateRedisChannel(redis=self.redis, sandbox_id=self.run_id).publish(frame_update.model_dump_json())

            msg = StateFrameMessage(partition=0, data=StateFrameData(sandbox_id=self.run_id, frame_update=frame_update))
            await KafkaProducer.produce_message(message=msg)

        async def run_timeout():
            await self.sim.run()
            if self.is_timeout:

                from app.services.sandbox import SandboxService
                async with get_async_context_session() as asess:
                    sandbox_service = SandboxService(asess)
                    sandbox = await sandbox_service.fetch_one_sandbox(sandbox_id=self.run_id)
                    sandbox.running_status = SandboxRunStatus.PAUSED
                    sandbox.detail = '超时自动停止'
                    await sandbox_service.update_sandbox_obj(sandbox)

                await self.delete()
            elif not self.is_running:
                logger.info('already paused')

            self.sim.timer.pause()
            await self.save_to_store()
            await StateRedisChannel(redis=self.redis, sandbox_id=self.run_id).notify_close()

        self.sim.world._cb = callback
        if not self.is_running:
            asyncio.create_task(run_timeout())
            await self.save_to_store()
        else:
            logger.info(f'run_id: {self.run_id} already running')
        return True

    async def delete(self):
        if self.is_running:
            logger.error('runtime 运行中，不能删除')
            raise Exception('runtime 运行中，不能删除')
        logger.info(f'del runtime run_id: {self.run_id}')
        instance.pop(self.run_id)

    @property
    def is_running(self) -> bool:
        return self.sim.is_running

    async def save_to_store(self):
        if (runtime_store := await RuntimeStore.get_by_run_id(run_id=self.run_id, raise_not_found=False)) is None:
            runtime_store = RuntimeStore(run_id=self.run_id, runtime=self.model_dump())
        else:
            runtime_store.runtime = self.model_dump()
        await runtime_store.save()

    async def clear_from_store(self):
        if (runtime_store := await RuntimeStore.get_by_run_id(run_id=self.run_id, raise_not_found=False)) is not None:
            await runtime_store.delete()

    @classmethod
    async def create(cls, sim: Simulator) -> 'Runtime':
        runtime = cls(run_id=sim.run_id, sim=sim)
        await runtime.clear_from_store()
        instance[runtime.run_id] = runtime
        return runtime

    @classmethod
    def get_runtime(cls, run_id: RunId, raise_not_found: bool = False) -> 'Runtime':
        if raise_not_found:
            return instance[run_id]
        else:
            return instance.get(run_id, None)

    @classmethod
    async def all_running(cls) -> List['Runtime']:
        rts = []
        for run_id, rt in list(instance.items()):
            if not rt.is_running:
                await rt.delete()
            else:
                rts.append(rt)

        return rts

    @classmethod
    async def load_from_store(cls, run_id: str | int) -> 'Runtime':
        run_id = str(run_id)
        runtime_store = await RuntimeStore.get_by_run_id(run_id=run_id)
        runtime = cls.model_validate(runtime_store.runtime)
        instance[runtime.run_id] = runtime
        return runtime
