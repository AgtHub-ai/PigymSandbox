import time
from typing import Any, AsyncIterable, List, TYPE_CHECKING

from sqlalchemy.ext.asyncio import AsyncSession

from app.config import config
from app.database.mongodb.models import ChatConvMessages, SandboxStateStore
from app.database.mysql.repos.character import CharacterModel, CharacterRepo
from app.database.mysql.repos.chatconv import ChatConvModel, ChatConvRepo
from app.database.obs import ObsClient
from app.exceptions.exceptions import CharacterErr, SandboxErr
from app.schemas.character import (
    CharacterAddAgentBody, CharacterAddPlayerBody, CharacterAgentFovBody, CharacterAgentPovResult,
    CharacterChatCreateBody, CharacterChatGetBody, CharacterChatListQuery, CharacterChatListResult,
    CharacterChatQueryBody, CharacterListBody,
    CharacterListResult,
    CharacterUpdateAgentBody, ChatConvWithMsgs,
)
from app.schemas.common import CharacterId, ChatMessage, NullModel
from app.schemas.const import CharacterType, SandboxRunStatus
from app.schemas.state import Agent, CharacterFile, Player
from app.utils.general import sse_data
from app.utils.logger import get_logger
from app.utils.runtime import Runtime

if TYPE_CHECKING:
    from app.services.material import MaterialService
    from app.services.sandbox import SandboxService
else:
    MaterialService = Any
    SandboxService = Any

logger = get_logger('character')


class CharacterService:

    def __init__(
            self,
            asess: AsyncSession = None,
            obs: ObsClient = None,
            material_service: MaterialService = None,
            sandbox_service: SandboxService = None
    ):
        self.asess = asess
        self.obs = obs
        self.sandbox_service = sandbox_service
        self.material_service = material_service
        self.character_repo = CharacterRepo(asess)
        self.chatconv_repo = ChatConvRepo(asess)

    async def fetch_one_character(self, character_id: int, raise_not_found: bool = True) -> CharacterModel:
        return await self.character_repo.fetch_one(pkey=character_id, raise_not_found=raise_not_found)

    async def add_character(self, body: CharacterAddAgentBody | CharacterAddPlayerBody) -> CharacterModel:
        sandbox = await self.sandbox_service.fetch_one_sandbox(body.sandbox_id)
        state_store = await SandboxStateStore.get_by_sandbox_id(sandbox_id=sandbox.id)
        sandbox_state = state_store.state

        # 检查已有名称
        if sandbox_state.is_exist_character_name(body.character_name):
            raise CharacterErr(detail='已存在相同名称的人物角色')

        # sandbox已经运行后不能再添加
        if sandbox.running_status in SandboxRunStatus.not_allow_add_character():
            raise CharacterErr(detail='沙盒已运行过不能添加人物角色')

        # 检查初始位置是否碰撞层
        if sandbox_state.is_collision_pos(pos=body.pos):
            raise CharacterErr(detail='当前位置为碰撞层')

        # 检查是否有角色在该位置上
        if not sandbox_state.is_free_pos(pos=body.pos):
            raise CharacterErr(detail='当前位置已经有角色')

        # material 中增加，已经存在的不重复添加
        criterion = [CharacterModel.sandbox_id == body.sandbox_id, CharacterModel.sprite_id == body.sprite_id]
        character_file = None
        if len(await self.character_repo.fetch_all(criterion=criterion)) == 0:
            sprite = await self.material_service.fetch_one_sprite(body.sprite_id)
            character_file = CharacterFile(
                type='atlas',
                key=body.sprite_id,
                textureURL=sprite.texture_key,
                atlasURL=sprite.sprite_json_key
            )
        else:
            logger.info('已存在该 sprite_id 元素')

        match body:
            case CharacterAddAgentBody():
                # 测试 key
                if body.llm is not None:
                    is_success, err = await body.llm.test('hi')
                    if not is_success:
                        raise CharacterErr(detail=f'模型配置错误，{err}')
                    else:
                        llm = body.llm
                else:
                    if config.get('llm', None) is None:
                        raise CharacterErr(detail='需要配置模型信息')
                    else:
                        llm = NullModel()

                character = CharacterModel(
                    sandbox_id=body.sandbox_id,
                    sprite_id=body.sprite_id,
                    description=body.description,
                    character_name=body.character_name,
                    character_type=CharacterType.AGENT,
                    enable=True,
                    init_pos=body.pos,
                    init_direction=body.direction,
                    init_attrs=body.attrs,
                    memory=body.memory,
                    llm=llm
                )
                agent = Agent(
                    sprite_id=body.sprite_id,
                    agent_id=character.id,
                    name=body.character_name,
                    position=body.pos,
                    direction=body.direction,
                    attrs={}
                )
                sandbox_state.add_agent(agent)
                if character_file:
                    sandbox_state.add_character_material_file(character_file, 'agent')

            case CharacterAddPlayerBody():
                character = CharacterModel(
                    sandbox_id=body.sandbox_id,
                    sprite_id=body.sprite_id,
                    description='这是一个玩家',
                    character_name=body.character_name,
                    character_type=CharacterType.PLAYER,
                    enable=True,
                    init_pos=body.pos,
                    init_direction=body.direction,
                    init_attrs={},
                    memory='不需要记忆',
                    llm=NullModel()
                )
                player = Player(
                    sprite_id=body.sprite_id,
                    player_id=character.id,
                    name=body.character_name,
                    position=body.pos,
                    direction=body.direction,
                    attrs={}
                )
                sandbox_state.add_player(player)
                if character_file:
                    sandbox_state.add_character_material_file(character_file, 'player')

            case _:
                raise SandboxErr(detail='不支持该类型角色')

        state_store.state = sandbox_state
        await state_store.save()
        await self.sandbox_service.update_sandbox_obj(sandbox)
        await self.character_repo.create_by_obj(character)
        return character

    async def delete_all_by_sandbox_id(self, sandbox_id: int):
        await self.character_repo.delete_all(criterion=[CharacterModel.sandbox_id == sandbox_id])

    async def fetch_all_by_sandbox_id(self, sandbox_id: int) -> List[CharacterModel]:
        return await self.character_repo.fetch_all(
            criterion=[CharacterModel.sandbox_id == sandbox_id],
            order_desc=False
        )

    async def delete_character_obj(self, character: CharacterModel):
        await self.character_repo.delete_by_obj(character)

    async def update_agent(self, body: CharacterUpdateAgentBody) -> CharacterModel:
        character = await self.fetch_one_character(body.character_id)
        sandbox = await self.sandbox_service.fetch_one_sandbox(character.sandbox_id)
        state_store = await SandboxStateStore.get_by_sandbox_id(sandbox_id=character.sandbox_id)

        # sandbox已经运行后不能再修改
        if sandbox.running_status in SandboxRunStatus.not_allow_update_character():
            raise CharacterErr(detail='当前沙盒状态不允许修改智能体信息')

        if character.character_type != CharacterType.AGENT:
            raise CharacterErr(detail='当前角色不是智能体')

        if body.llm is not None:
            is_success, err = await body.llm.test('hi')
            if not is_success:
                raise CharacterErr(detail=f'模型配置错误')
            else:
                llm = body.llm
        else:
            llm = character.llm

        character.character_name = body.character_name or character.character_name
        character.description = body.description or character.description
        character.init_pos = body.pos or character.init_pos
        character.init_direction = body.direction or character.init_direction
        character.memory = body.memory or character.memory
        character.init_attrs = body.attrs or character.init_attrs
        character.llm = llm

        # 修改 state
        state = state_store.state
        agent = state.get_agent(agent_id=character.id)
        agent.name = character.character_name
        agent.position = character.init_pos
        state_store.state = state
        await state_store.save()

        await self.character_repo.update_by_obj(character)
        return character

    async def delete_agent(self, body: CharacterId):
        character = await self.fetch_one_character(body.character_id)
        sandbox = await self.sandbox_service.fetch_one_sandbox(character.sandbox_id)
        state_store = await SandboxStateStore.get_by_sandbox_id(sandbox_id=character.sandbox_id)

        # sandbox已经运行后不能再删除
        if sandbox.running_status in SandboxRunStatus.not_allow_update_character():
            raise CharacterErr(detail='当前沙盒状态不允删除改智能体信息')

        if character.character_type != CharacterType.AGENT:
            raise CharacterErr(detail='当前角色不是智能体')

        # 修改 state
        state = state_store.state
        state.delete_agent(agent_id=character.id)
        state_store.state = state

        await state_store.save()
        await self.delete_character_obj(character)

    async def list_characters(self, body: CharacterListBody) -> CharacterListResult:
        criterion = [CharacterModel.sandbox_id == body.sandbox_id]

        if body.key:
            criterion.append(CharacterModel.character_name.like(f'%{body.key}%'))

        if body.character_type:
            criterion.append(CharacterModel.character_type == body.character_type)

        character_ls, total_items, total_pages = await self.character_repo.paginate(
            criterion=criterion,
            page=body.page_num,
            limit=body.page_size,
            order=body.order_by,
            order_desc=body.desc
        )

        return CharacterListResult(data=character_ls, total_items=total_items, total_pages=total_pages)

    async def get_agent_fov(self, body: CharacterAgentFovBody) -> CharacterAgentPovResult:
        character = await self.fetch_one_character(character_id=body.character_id, raise_not_found=False)
        if character is None:
            return CharacterAgentPovResult(pos=[], image='')

        rt = Runtime.get_runtime(run_id=character.run_id)
        if rt is None:
            return CharacterAgentPovResult(pos=[], image='')

        result = rt.sim.get_robots_fov(robot_id=character.id, render=body.render, pixel=body.pixel)
        return CharacterAgentPovResult(
            pos=result.pos.get(str(character.id), []),
            image=result.image.get(str(character.id), '')
        )

    async def create_conv(self, body: CharacterChatCreateBody) -> ChatConvModel:
        await self.fetch_one_character(character_id=body.character_id)
        chatconv = ChatConvModel(**body.model_dump())
        await ChatConvMessages(chatconv_id=chatconv.id, messages=[]).save()
        await self.chatconv_repo.create_by_obj(chatconv)
        return chatconv

    async def fetch_one_chatconv(self, chatconv_id: int) -> ChatConvModel:
        return await self.chatconv_repo.fetch_one(chatconv_id)

    async def fetch_one_chatconv_with_msgs(self, body: CharacterChatGetBody) -> ChatConvWithMsgs:
        chatconv = await self.fetch_one_chatconv(chatconv_id=body.chatconv_id)
        chatconv_with_msgs = ChatConvWithMsgs(**chatconv.model_dump(), messages=[])
        if body.with_messages:
            chatconv_messages = await ChatConvMessages.get_by_chatconv_id(chatconv_id=chatconv.id)
            chatconv_with_msgs.messages = chatconv_messages.messages
        return chatconv_with_msgs

    async def delete_chatconv(self, chatconv_id: int):
        chatconv = await self.fetch_one_chatconv(chatconv_id=chatconv_id)
        await self.chatconv_repo.delete_by_obj(chatconv)

    async def list_chatconv(self, body: CharacterChatListQuery) -> CharacterChatListResult:
        criterion = [ChatConvModel.character_id == body.character_id]

        if body.key:
            criterion.append(ChatConvModel.chatconv_name.like(f'%{body.key}%'))

        chatconv_ls, total_items, total_pages = await self.chatconv_repo.paginate(
            criterion=criterion,
            page=body.page_num,
            limit=body.page_size,
            order=body.order_by,
            order_desc=body.desc
        )

        data = []
        if body.with_messages:
            for chatconv in chatconv_ls:
                chatconv_msgs = await ChatConvMessages.get_by_chatconv_id(chatconv_id=chatconv.id)
                data.append(ChatConvWithMsgs(**chatconv.model_dump(), messages=chatconv_msgs.messages))
        else:
            data = [ChatConvWithMsgs(**x.model_dump(), messages=[]) for x in chatconv_ls]

        return CharacterChatListResult(data=data, total_items=total_items, total_pages=total_pages)

    async def character_chat(self, body: CharacterChatQueryBody) -> ChatMessage | AsyncIterable[ChatMessage]:
        chatconv = await self.fetch_one_chatconv(chatconv_id=body.chatconv_id)
        character = await self.fetch_one_character(chatconv.character_id)
        sandbox = await self.sandbox_service.fetch_one_sandbox(character.sandbox_id)
        chatconv_messages = await ChatConvMessages.get_by_chatconv_id(chatconv_id=chatconv.id)

        if sandbox.running_status in SandboxRunStatus.not_allow_chat():
            raise CharacterErr(detail='当前沙盒状态不允许进行对话')

        if (rt := Runtime.get_runtime(run_id=character.run_id)) is None:
            raise CharacterErr(detail='获取运行时错误')

        if (robot := await rt.sim.get_robot(robot_id=character.robot_id)) is None:
            raise CharacterErr(detail='获取智能体错误')

        query_message = ChatMessage(role='user', content=body.query, create_at=int(time.time()))

        msgs = [x.as_langchain_message() for x in chatconv_messages.messages[:10]]
        msgs.append(query_message.as_langchain_message())
        create_at = int(time.time())
        if not body.stream:
            ai_message = await robot.chat(messages=msgs, stream=body.stream)
            result = ChatMessage(role='assistant', content=ai_message.content, create_at=create_at)
            chatconv_messages.messages.extend([query_message, result])
            await chatconv_messages.save()
            return result
        else:
            async def g():
                chunk_base = ChatMessage(role='assistant', content='', create_at=create_at, done=False)
                stream = await robot.chat(messages=msgs, stream=body.stream)
                content = ''
                async for i in stream:
                    content += i.content
                    yield sse_data(chunk_base.model_copy(update={'content': i.content}).model_dump_json())
                yield sse_data(chunk_base.model_copy(update={'done': True}).model_dump_json())

                all_result = chunk_base.model_copy(update={'content': content, 'done': True})
                chatconv_messages.messages.extend([query_message, all_result])
                await chatconv_messages.save()

            return g()
