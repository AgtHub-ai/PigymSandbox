from fastapi import APIRouter, Body, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.responses import StreamingResponse

from app.database.mysql.conn import get_async_session
from app.database.obs import ObsClient
from app.schemas.character import (
    CharacterAddAgentBody, CharacterAddPlayerBody, CharacterAgentFovBody, CharacterAgentPovResponse,
    CharacterChatConvGetResponse, CharacterChatCreateBody, CharacterChatCreateResponse, CharacterChatGetBody,
    CharacterChatListQuery, CharacterChatListResponse, CharacterChatQueryBody, CharacterChatQueryResponse,
    CharacterListBody,
    CharacterListResponse,
    CharacterResponse,
    CharacterUpdateAgentBody,
)
from app.schemas.common import CharacterId, ChatConvId
from app.schemas.examples import character_add_agent_example, character_add_player_example
from app.schemas.response import StatusResponse
from app.services.character import CharacterService
from app.services.material import MaterialService
from app.services.sandbox import SandboxService
from app.utils.logger import get_logger

logger = get_logger()
router = APIRouter(tags=['Character'])


@router.post('/character/get', summary='查询角色信息')
async def character_get_agent(
        body: CharacterId = Body(description='查询信息'),
        asess: AsyncSession = Depends(get_async_session),
) -> CharacterResponse:
    """查询沙盒中角色信息（玩家与智能体）"""
    data = await CharacterService(asess=asess).fetch_one_character(character_id=body.character_id)
    return CharacterResponse(data=data)


@router.post('/character/list', summary='查询角色列表')
async def character_list_agent(
        body: CharacterListBody = Body(description='查询信息'),
        asess: AsyncSession = Depends(get_async_session),
) -> CharacterListResponse:
    """查询沙盒中角色列表（玩家与智能体）"""
    data = await CharacterService(asess=asess).list_characters(body=body)
    return CharacterListResponse(data=data)


@router.post('/character/agent/create', summary='新增智能体')
async def character_add_agent(
        body: CharacterAddAgentBody = Body(description='新增信息', openapi_examples=character_add_agent_example),
        obs: ObsClient = Depends(ObsClient.from_depend),
        asess: AsyncSession = Depends(get_async_session),
) -> CharacterResponse:
    """在沙盒添加智能体"""
    material_service = MaterialService(asess=asess, obs=obs)
    sandbox_service = SandboxService(asess=asess)
    data = await CharacterService(
        asess=asess,
        material_service=material_service,
        sandbox_service=sandbox_service,
    ).add_character(body=body)
    return CharacterResponse(data=data)


@router.post('/character/agent/update', summary='修改智能体')
async def character_update_agent(
        body: CharacterUpdateAgentBody = Body(description='修改信息'),
        asess: AsyncSession = Depends(get_async_session),
) -> CharacterResponse:
    """更新修改智能体信息和配置"""
    sandbox_service = SandboxService(asess=asess)
    data = await CharacterService(asess=asess, sandbox_service=sandbox_service).update_agent(body=body)
    return CharacterResponse(data=data)


@router.post('/character/agent/delete', summary='删除智能体')
async def character_update_agent(
        body: CharacterId = Body(description='修改信息'),
        asess: AsyncSession = Depends(get_async_session),
) -> StatusResponse:
    """删除智能体"""
    sandbox_service = SandboxService(asess=asess)
    await CharacterService(asess=asess, sandbox_service=sandbox_service).delete_agent(body=body)
    return StatusResponse.from_success()


@router.post('/character/agent/fov', summary='智能体视野预览')
async def character_agent_fov(
        body: CharacterAgentFovBody = Body(description='参数'),
        asess: AsyncSession = Depends(get_async_session),
) -> CharacterAgentPovResponse:
    """智能体当前视野预览"""
    data = await CharacterService(asess=asess).get_agent_fov(body=body)
    return CharacterAgentPovResponse(data=data)


@router.post('/character/agent/conv/create', summary='创建实时对话')
async def character_agent_conv_create(
        body: CharacterChatCreateBody = Body(description='智能体信息'),
        asess: AsyncSession = Depends(get_async_session),
) -> CharacterChatCreateResponse:
    """创建实时对话"""
    data = await CharacterService(asess=asess).create_conv(body=body)
    return CharacterChatCreateResponse(data=data)


@router.post('/character/agent/conv/get', summary='获取对话记录')
async def character_agent_conv_get(
        body: CharacterChatGetBody = Body(description='查询信息'),
        asess: AsyncSession = Depends(get_async_session),
) -> CharacterChatConvGetResponse:
    """获取对话记录"""
    data = await CharacterService(asess=asess).fetch_one_chatconv_with_msgs(body=body)
    return CharacterChatConvGetResponse(data=data)


@router.post('/character/agent/conv/list', summary='获取对话列表')
async def character_agent_conv_get(
        body: CharacterChatListQuery = Body(description='列表查询信息'),
        asess: AsyncSession = Depends(get_async_session),
) -> CharacterChatListResponse:
    """获取对话列表"""
    data = await CharacterService(asess=asess).list_chatconv(body=body)
    return CharacterChatListResponse(data=data)


@router.post('/character/agent/conv/delete', summary='删除对话记录')
async def character_agent_conv_delete(
        body: ChatConvId = Body(description='对话ID'),
        asess: AsyncSession = Depends(get_async_session),
) -> StatusResponse:
    """删除对话记录"""
    await CharacterService(asess=asess).delete_chatconv(chatconv_id=body.chatconv_id)
    return StatusResponse.from_success()


@router.post('/character/agent/conv/chat', summary='实时对话提交')
async def character_agent_conv_chat(
        body: CharacterChatQueryBody = Body(description='对话内容'),
        asess: AsyncSession = Depends(get_async_session),
) -> CharacterChatQueryResponse:
    """实时对话提交"""
    data = await CharacterService(
        asess=asess,
        sandbox_service=SandboxService(asess=asess)
    ).character_chat(body=body)
    if not body.stream:
        return CharacterChatQueryResponse(data=data)
    else:
        return StreamingResponse(content=data, media_type="text/event-stream")


@router.post('/character/player/create', summary='新增玩家')
async def character_add_player(
        body: CharacterAddPlayerBody = Body(description='新增信息', openapi_examples=character_add_player_example),
        obs: ObsClient = Depends(ObsClient.from_depend),
        asess: AsyncSession = Depends(get_async_session),
) -> CharacterResponse:
    """在沙盒添加智能体"""
    material_service = MaterialService(asess=asess, obs=obs)
    sandbox_service = SandboxService(asess=asess)
    data = await CharacterService(
        asess=asess,
        material_service=material_service,
        sandbox_service=sandbox_service,
    ).add_character(body=body)
    return CharacterResponse(data=data)
