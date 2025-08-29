from fastapi import APIRouter, Body, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.mysql.conn import get_async_session
from app.database.obs import ObsClient
from app.schemas.common import PageQuery, ProfileId
from app.schemas.examples import profile_create_examples
from app.schemas.profile import (
    ProfileCreateBody, ProfileCreateResponse, ProfileListResponse, ProfileResponse,
    ProfileUpdateBody,
)
from app.schemas.response import StatusResponse
from app.services.profile import ProfileService
from app.utils.logger import get_logger

logger = get_logger()
router = APIRouter(tags=['Profile'])


@router.post('/profile/create', summary='创建沙盒档案')
async def profile_create(
        body: ProfileCreateBody = Body(description='创建信息', openapi_examples=profile_create_examples),
        obs: ObsClient = Depends(ObsClient.from_depend),
        asess: AsyncSession = Depends(get_async_session),
) -> ProfileCreateResponse:
    """创建沙盒档案"""
    service = ProfileService(asess=asess, obs=obs)
    data = await service.create_profile(body=body)
    return ProfileCreateResponse(data=data)


@router.post('/profile/get', summary='查询档案信息')
async def profile_get(
        body: ProfileId = Body(description='查询档案ID'),
        obs: ObsClient = Depends(ObsClient.from_depend),
        asess: AsyncSession = Depends(get_async_session),
) -> ProfileResponse:
    """查询档案信息"""
    service = ProfileService(asess=asess, obs=obs)
    data = await service.fetch_one_profile(profile_id=body.profile_id)
    data = await service.profile_with_option(data)
    return ProfileResponse(data=data)


@router.post('/profile/update', summary='修改档案信息')
async def profile_update(
        body: ProfileUpdateBody = Body(description='更新信息'),
        asess: AsyncSession = Depends(get_async_session),
        obs: ObsClient = Depends(ObsClient.from_depend),
) -> ProfileResponse:
    """修改档案信息"""
    service = ProfileService(asess=asess, obs=obs)
    data = await service.update_profile(body=body)
    data = await service.profile_with_option(data)
    return ProfileResponse(data=data)


@router.post('/profile/list', summary='查询档案列表')
async def profile_list(
        body: PageQuery = Body(description='分页查询'),
        asess: AsyncSession = Depends(get_async_session),
        obs: ObsClient = Depends(ObsClient.from_depend),
) -> ProfileListResponse:
    """查询档案列表"""
    data = await ProfileService(asess=asess, obs=obs).list_profiles(body=body)
    return ProfileListResponse(data=data)


@router.post('/profile/delete', summary='删除档案信息')
async def profile_delete(
        body: ProfileId = Body(description='删除档案ID'),
        asess: AsyncSession = Depends(get_async_session),
) -> StatusResponse:
    """删除档案信息"""
    await ProfileService(asess=asess).delete_profile(profile_id=body.profile_id)
    return StatusResponse.from_success()
