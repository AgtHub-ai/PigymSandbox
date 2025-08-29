from fastapi import APIRouter, Body, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.mysql.conn import get_async_session
from app.schemas.actitem import (
    ActItemCreateBody, ActItemListBody, ActItemListResponse, ActItemOptionalAttrsResponse, ActItemResponse,
    ActItemUpdateBody,
)
from app.schemas.common import ActItemId, SandboxId
from app.schemas.examples import actitem_create_example
from app.schemas.response import StatusResponse
from app.services.actitem import ActItemService
from app.services.character import CharacterService
from app.services.sandbox import SandboxService
from app.utils.logger import get_logger

logger = get_logger()
router = APIRouter(tags=['ActItem'])


@router.post('/actitem/get', summary='获取交互物品')
async def actitem_get(
        body: ActItemId = Body(description='查询信息'),
        asess: AsyncSession = Depends(get_async_session),
) -> ActItemResponse:
    """查询物品信息"""
    data = await ActItemService(asess=asess).fetch_one_actitem(actitem_id=body.actitem_id)
    return ActItemResponse(data=data)


@router.post('/actitem/list', summary='交互物品列表')
async def actitem_list(
        body: ActItemListBody = Body(description='列表查询条件'),
        asess: AsyncSession = Depends(get_async_session),
) -> ActItemListResponse:
    """查询物品列表信息"""
    data = await ActItemService(asess=asess).list_actitems(body=body)
    return ActItemListResponse(data=data)


@router.post('/actitem/create', summary='创建交互物品')
async def actitem_create(
        body: ActItemCreateBody = Body(description='物品创建信息', openapi_examples=actitem_create_example),
        asess: AsyncSession = Depends(get_async_session),
) -> ActItemResponse:
    """创建交互物品"""
    data = await ActItemService(
        asess=asess,
        sandbox_service=SandboxService(asess=asess),
        character_service=CharacterService(asess=asess),
    ).create_actitem(body=body)
    return ActItemResponse(data=data)


@router.post('/actitem/update', summary='更新交互物品')
async def actitem_update(
        body: ActItemUpdateBody = Body(description='更新信息'),
        asess: AsyncSession = Depends(get_async_session),
) -> ActItemResponse:
    """更新交互物品"""
    data = await ActItemService(
        asess=asess,
        sandbox_service=SandboxService(asess=asess),
        character_service=CharacterService(asess=asess),
    ).update_actitem(body=body)
    return ActItemResponse(data=data)


@router.post('/actitem/delete', summary='删除交互物品')
async def actitem_delete(
        body: ActItemId = Body(description='删除信息'),
        asess: AsyncSession = Depends(get_async_session),
) -> StatusResponse:
    """删除交互物品"""
    sandbox_service = SandboxService(asess=asess)
    await ActItemService(asess=asess, sandbox_service=sandbox_service).delete_actitem(actitem_id=body.actitem_id)
    return StatusResponse.from_success()


@router.post('/actitem/optional/attrs', summary='可选属性列表')
async def actitem_optional_attrs(
        body: SandboxId = Body(description='查询信息'),
        asess: AsyncSession = Depends(get_async_session),
) -> ActItemOptionalAttrsResponse:
    """可选修改智能体的属性名称列表"""
    character_service = CharacterService(asess=asess)
    data = await ActItemService(character_service=character_service).list_optional_attrs(sandbox_id=body.sandbox_id)
    return ActItemOptionalAttrsResponse(data=data)
