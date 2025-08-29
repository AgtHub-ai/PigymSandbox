from fastapi import APIRouter, Body, Depends, File, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.mysql.conn import get_async_session
from app.database.obs import ObsClient
from app.schemas.common import PageQuery, SpriteId
from app.schemas.material import SpriteCreateBody, SpriteListResponse, SpriteResponse
from app.services.material import MaterialService
from app.utils.logger import get_logger

logger = get_logger()
router = APIRouter(tags=['Material'])


@router.post('/material/sprite/create', summary='添加精灵素材')
async def sandbox_sprite_create(
        body: SpriteCreateBody = Body(description='创建信息'),
        sprite_json: UploadFile = File(description='sprite.json文件'),
        portrait: UploadFile = File(description='portrait.png文件'),
        texture: UploadFile = File(description='texture.png文件'),
        obs: ObsClient = Depends(ObsClient.from_depend),
        asess: AsyncSession = Depends(get_async_session),
) -> SpriteResponse:
    """上传精灵素材"""
    data = await MaterialService(obs=obs, asess=asess).create_sprite(
        body=body,
        sprite_json=sprite_json,
        portrait=portrait,
        texture=texture
    )
    return SpriteResponse(data=data)


@router.post('/material/sprite/get', summary='查询精灵素材')
async def sandbox_sprite_get(
        body: SpriteId = Body(description='查询条件'),
        obs: ObsClient = Depends(ObsClient.from_depend),
        asess: AsyncSession = Depends(get_async_session),
) -> SpriteResponse:
    """查询精灵素材信息"""
    data = await MaterialService(obs=obs, asess=asess).fetch_one_sprite(sprite_id=body.sprite_id)
    return SpriteResponse(data=data)


@router.post('/material/sprite/list', summary='查询精灵列表')
async def sandbox_sprite_get(
        body: PageQuery = Body(description='查询条件'),
        obs: ObsClient = Depends(ObsClient.from_depend),
        asess: AsyncSession = Depends(get_async_session),
) -> SpriteListResponse:
    """查询精灵素材列表"""
    data = await MaterialService(obs=obs, asess=asess).list_sprite(query=body)
    return SpriteListResponse(data=data)
