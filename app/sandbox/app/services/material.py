import asyncio
import io
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.mysql.conn import get_async_context_session
from app.database.mysql.repos.sandbox import SandboxRepo
from app.database.mysql.repos.sprite import SpriteModel, SpriteRepo
from app.database.obs import get_async_context_obs_client, ObsClient
from app.schemas.common import PageQuery
from app.schemas.material import SpriteCreateBody, SpriteListResult, SpriteModelWithUrl
from app.utils.logger import get_logger

logger = get_logger('material')


class MaterialService:

    def __init__(
            self,
            asess: AsyncSession = None,
            obs: ObsClient = None
    ):
        self.obs = obs
        self.asess = asess
        self.sandbox_repo = SandboxRepo(asess)
        self.sprite_repo = SpriteRepo(asess)

    async def create_sprite(
            self,
            body: SpriteCreateBody,
            sprite_json: UploadFile,
            portrait: UploadFile,
            texture: UploadFile
    ) -> SpriteModelWithUrl:
        sprite = SpriteModel(sprite_name=body.sprite_name, sprite_json_key='', portrait_key='', texture_key='')
        sprite.sprite_json_key = f'pigym/sprite/{sprite.id}/{sprite_json.filename}'
        sprite.portrait_key = f'pigym/sprite/{sprite.id}/{portrait.filename}'
        sprite.texture_key = f'pigym/sprite/{sprite.id}/{texture.filename}'

        result = await asyncio.gather(sprite_json.read(), portrait.read(), texture.read())
        sprite_json_content, portrait_content, texture_content = result

        await asyncio.gather(
            self.obs.upload(key=sprite.sprite_json_key, content=sprite_json_content),
            self.obs.upload(key=sprite.portrait_key, content=portrait_content),
            self.obs.upload(key=sprite.texture_key, content=texture_content),
        )

        await self.sprite_repo.create_by_obj(sprite)
        return SpriteModelWithUrl(**sprite.model_dump(), base_url=self.obs.get_base_url())

    async def fetch_one_sprite(self, sprite_id: int) -> SpriteModelWithUrl:
        sprite = await self.sprite_repo.fetch_one(sprite_id)
        sprite = self.model_with_url(sprite)
        return sprite

    def model_with_url(self, sprite: SpriteModel) -> SpriteModelWithUrl:
        return SpriteModelWithUrl(**sprite.model_dump(), base_url=self.obs.get_base_url())

    async def list_sprite(self, query: PageQuery) -> SpriteListResult:
        data, total_items, total_pages = await self.sprite_repo.paginate(
            page=query.page_num,
            limit=query.page_size,
        )

        data = [self.model_with_url(d) for d in data]
        return SpriteListResult(data=data, total_items=total_items, total_pages=total_pages)

    @classmethod
    async def init_from_static(cls):
        async with get_async_context_obs_client() as obs, get_async_context_session() as asess:
            service = cls(obs=obs, asess=asess)

            result = await service.list_sprite(query=PageQuery(page_size=1, page_num=1))
            if result.total_items > 0:
                return

            p = Path(__file__).parent.parent / 'static' / 'sprite'
            if not p.exists():
                return

            for idx, d in enumerate(p.iterdir()):
                try:
                    body = SpriteCreateBody(sprite_name=f'default{idx}')

                    headers = {}
                    with ((d / 'sprite.json').open('rb') as f1,
                          (d / 'portrait.png').open('rb') as f2,
                          (d / 'texture.png').open('rb') as f3):
                        sprite_json = UploadFile(filename='sprite.json', headers=headers, file=io.BytesIO(f1.read()))
                        portrait = UploadFile(filename='portrait.png', headers=headers, file=io.BytesIO(f2.read()))
                        texture = UploadFile(filename='texture.png', headers=headers, file=io.BytesIO(f3.read()))

                    await service.create_sprite(body, sprite_json, portrait, texture)
                except Exception as e:
                    logger.error(e)
