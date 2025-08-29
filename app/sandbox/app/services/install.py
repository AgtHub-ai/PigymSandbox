import json
import uuid
from pathlib import Path

from sqlalchemy.ext.asyncio import AsyncSession

from app.config import config
from app.database.obs import ObsClient
from app.schemas.actitem import ActItemCreateBody
from app.schemas.character import CharacterAddAgentBody
from app.schemas.common import PageQuery
from app.schemas.const import MapSource
from app.schemas.profile import ProfileCreateBody, ProfileUpdateBody
from app.schemas.sandbox import SandboxCreateBody, SandboxUpdateBody
from app.services.actitem import ActItemService
from app.services.character import CharacterService
from app.services.material import MaterialService
from app.services.profile import ProfileService
from app.services.sandbox import SandboxService
from app.utils.logger import get_logger

logger = get_logger('install')


class InstallService:

    def __init__(
            self,
            asess: AsyncSession = None,
            obs: ObsClient = None,
            sandbox_service: SandboxService = None,
            character_service: CharacterService = None,
            profile_service: ProfileService = None,
            actitem_service: ActItemService = None,
            material_service: MaterialService = None
    ):
        self.asess = asess
        self.obs = obs
        self.sandbox_service = sandbox_service
        self.character_service = character_service
        self.profile_service = profile_service
        self.actitem_service = actitem_service
        self.material_service = material_service

    async def install_demo(self) -> str:
        if not config.get('llm', None):
            return '未配置默认llm，跳过初始化demo'

        demo_name = 'DefaultDemo'
        result = await self.profile_service.list_profiles(PageQuery(key=demo_name))
        if result.total_items > 0:
            return '已进行过初始化demo'

        p = Path(__file__).parent.parent / 'static' / 'demo'

        profile_body = ProfileCreateBody(
            profile_name=demo_name,
            file_key='',
            preview_key='',
            map_source=MapSource.TILED
        )
        with open(p / 'demo.zip', 'rb') as f1:
            file_key = f'pigym/origin/{uuid.uuid4().hex}.zip'
            await self.obs.upload(key=file_key, content=f1.read())
            profile_body.file_key = file_key

        profile = await self.profile_service.create_profile(body=profile_body)

        with open(p / 'profile_preview.png', 'rb') as f2:
            preview_key = f'pigym/preview/{profile.id}.png'
            await self.obs.upload(key=preview_key, content=f2.read())
            profile.preview_key = preview_key

        update_body = ProfileUpdateBody(profile_id=profile.id, preview_key=preview_key)
        await self.profile_service.update_profile(body=update_body)

        sandbox_body = SandboxCreateBody(profile_id=profile.id, name=demo_name, timeout=120)
        sandbox = await self.sandbox_service.create_sandbox(body=sandbox_body)

        sandbox_preview_key = f'pigym/preview/{sandbox.id}.png'
        with open(p / 'sandbox_preview.png', 'rb') as f3:
            await self.obs.upload(key=sandbox_preview_key, content=f3.read())
        sandbox.preview_key = sandbox_preview_key

        sandbox_update_body = SandboxUpdateBody(sandbox_id=sandbox.id, preview_key=sandbox_preview_key)
        await self.sandbox_service.update_sandbox(sandbox_update_body)

        with open(p / 'characters.json') as f4:
            characters = json.load(f4)

        query = PageQuery(page_size=len(characters['data']))
        result = await self.material_service.list_sprite(query=query)

        for character, sprite in zip(characters['data'], result.data):
            character_body = CharacterAddAgentBody(**character, sandbox_id=sandbox.id, sprite_id=sprite.id)
            await self.character_service.add_character(character_body)

        with open(p / 'items.json') as f5:
            items = json.load(f5)

        for item in items['data']:
            actitem_body = ActItemCreateBody(**item, sandbox_id=sandbox.id)
            await self.actitem_service.create_actitem(actitem_body)

        return 'ok'
