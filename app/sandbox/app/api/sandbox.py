from fastapi import APIRouter, BackgroundTasks, Body, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.responses import StreamingResponse

from app.database.mysql.conn import get_async_session
from app.database.obs import ObsClient
from app.schemas.common import SandboxId
from app.schemas.examples import sandbox_create_example
from app.schemas.response import StatusResponse
from app.schemas.sandbox import (
    SandboxCreateBody, SandboxListPageBody, SandboxListResponse, SandboxReplayBody, SandboxResponse, SandboxUpdateBody,
)
from app.services.actitem import ActItemService
from app.services.character import CharacterService
from app.services.material import MaterialService
from app.services.profile import ProfileService
from app.services.sandbox import SandboxService
from app.utils.logger import get_logger

logger = get_logger()
router = APIRouter(tags=['Sandbox'])


@router.post('/sandbox/create', summary='创建沙盒实例')
async def sandbox_create(
        body: SandboxCreateBody = Body(description='地图信息', openapi_examples=sandbox_create_example),
        asess: AsyncSession = Depends(get_async_session),
) -> SandboxResponse:
    """导入地图数据包创建沙盒实例"""
    service = SandboxService(asess=asess, profile_service=ProfileService(asess=asess))
    data = await service.create_sandbox(body=body)
    data = await service.sandbox_with_option(sandbox=data)
    return SandboxResponse(data=data)


@router.post('/sandbox/get', summary='查询沙盒信息')
async def sandbox_get(
        body: SandboxId = Body(description='查询条件'),
        obs: ObsClient = Depends(ObsClient.from_depend),
        asess: AsyncSession = Depends(get_async_session),
) -> SandboxResponse:
    """查询沙盒实例信息和状态"""
    service = SandboxService(obs=obs, asess=asess)
    data = await service.fetch_one_sandbox(sandbox_id=body.sandbox_id)
    data = await service.sandbox_with_option(sandbox=data)
    return SandboxResponse(data=data)


@router.post('/sandbox/list', summary='沙盒列表信息')
async def sandbox_list(
        body: SandboxListPageBody = Body(description='列表查询参数'),
        obs: ObsClient = Depends(ObsClient.from_depend),
        asess: AsyncSession = Depends(get_async_session),
) -> SandboxListResponse:
    """查询沙盒实例列表"""
    data = await SandboxService(asess=asess, obs=obs).list_sandbox(body=body)
    return SandboxListResponse(data=data)


@router.post('/sandbox/update', summary='修改沙盒信息')
async def sandbox_update(
        body: SandboxUpdateBody = Body(description='修改信息'),
        obs: ObsClient = Depends(ObsClient.from_depend),
        asess: AsyncSession = Depends(get_async_session),
) -> SandboxResponse:
    """修改沙盒信息"""
    service = SandboxService(obs=obs, asess=asess)
    data = await service.update_sandbox(body=body)
    data = await service.sandbox_with_option(sandbox=data)
    return SandboxResponse(data=data)


@router.post('/sandbox/delete', summary='删除沙盒实例')
async def sandbox_delete(
        body: SandboxId = Body(description='删除条件'),
        asess: AsyncSession = Depends(get_async_session),
) -> StatusResponse:
    """删除沙盒实例，包括已配置的智能体，玩家相关数据"""
    await SandboxService(asess=asess).delete_sandbox(sandbox_id=body.sandbox_id)
    return StatusResponse.from_success()


@router.post('/sandbox/reset', summary='重置沙盒状态')
async def sandbox_reset(
        body: SandboxId = Body(description='重置条件'),
        obs: ObsClient = Depends(ObsClient.from_depend),
        asess: AsyncSession = Depends(get_async_session),
) -> SandboxResponse:
    """重置实例状态，恢复到初始导入后的状态"""
    service = SandboxService(
        asess=asess,
        obs=obs,
        character_service=CharacterService(asess=asess),
        material_service=MaterialService(asess=asess, obs=obs),
        profile_service=ProfileService(asess=asess)
    )
    data = await service.reset(sandbox_id=body.sandbox_id)
    data = await service.sandbox_with_option(sandbox=data)
    return SandboxResponse(data=data)


@router.post('/sandbox/start', summary='开始运行沙盒')
async def sandbox_start(
        body: SandboxId = Body(description='开始条件'),
        asess: AsyncSession = Depends(get_async_session),
) -> StatusResponse:
    """开始或继续已经停止的沙盒"""
    await SandboxService(
        asess=asess,
        character_service=CharacterService(asess=asess),
        actitem_service=ActItemService(asess=asess),
    ).start(sandbox_id=body.sandbox_id)
    return StatusResponse.from_success()


@router.post('/sandbox/pause', summary='暂停运行沙盒')
async def sandbox_pause(
        body: SandboxId = Body(description='开始条件'),
        asess: AsyncSession = Depends(get_async_session),
) -> StatusResponse:
    """停止正在运行的沙盒"""
    await SandboxService(asess=asess).pause(sandbox_id=body.sandbox_id)
    return StatusResponse.from_success()


@router.post('/sandbox/replay', summary='沙盒运行回放')
async def sandbox_replay(
        bgt: BackgroundTasks,
        body: SandboxReplayBody = Body(description='回放设置'),
        asess: AsyncSession = Depends(get_async_session),
) -> StreamingResponse:
    """
    * 从某时刻开始回放
    * 响应是一个 SSE text/event-stream 事件流
    * 响应的第一个数据是沙盒状态信息，后面的数据是状态更新的信息，与 `/ws/state` 接口返回一致
    * 结束以 `{"status": "finished"}` 作为结束标志
    """
    bgt.add_task(lambda: logger.info('finished sse'))
    content = await SandboxService(asess=asess).replay(body=body)
    return StreamingResponse(content=content, media_type="text/event-stream", background=bgt)
