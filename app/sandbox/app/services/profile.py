import io

from sqlalchemy.ext.asyncio import AsyncSession

from app.database.mongodb.models import InitStateStore
from app.database.mysql.repos.profile import ProfileModel, ProfileRepo
from app.database.mysql.repos.sandbox import SandboxModel, SandboxRepo
from app.database.obs import ObsClient
from app.exceptions.exceptions import ProfileErr
from app.schemas.common import PageQuery
from app.schemas.const import SandboxRunStatus
from app.schemas.profile import (
    ProfileCreateBody, ProfileListResult, ProfileOptionModel, ProfileUpdateBody,
    ProfileWithState,
)
from app.utils.logger import get_logger
from app.utils.parser import MapFileParser

logger = get_logger('profile')


class ProfileService:

    def __init__(
            self,
            asess: AsyncSession = None,
            obs: ObsClient = None,
    ):
        self.obs = obs
        self.asess = asess
        self.profile_repo = ProfileRepo(asess)
        self.sandbox_repo = SandboxRepo(asess)

    async def create_profile(self, body: ProfileCreateBody) -> ProfileWithState:
        profile = ProfileModel(**body.model_dump())

        # 检测地图
        content = await self.obs.download(body.file_key)
        with io.BytesIO(content) as file:
            state = await MapFileParser(
                sandbox_name='',
                sandbox_id=0,
                profile_id=profile.id,
                base_url=self.obs.get_base_url(),
                file_saver=self.obs.upload
            ).parse_from_tile_map(file)

        await InitStateStore(profile_id=profile.id, state=state).save()
        await self.profile_repo.create_by_obj(profile)
        return ProfileWithState(**profile.model_dump(), state=state)

    async def fetch_one_profile(self, profile_id: int) -> ProfileModel:
        return await self.profile_repo.fetch_one(profile_id)

    async def update_profile(self, body: ProfileUpdateBody) -> ProfileModel:
        profile = await self.fetch_one_profile(body.profile_id)
        profile = profile.model_copy(update=body.model_dump(exclude=['profile_id'], exclude_none=True))
        await self.profile_repo.update_by_obj(profile)
        return profile

    async def profile_with_option(self, profile: ProfileModel) -> ProfileOptionModel:
        if profile.preview_key:
            preview_url = f'{self.obs.get_base_url()}{profile.preview_key}'
        else:
            preview_url = ''
        return ProfileOptionModel(**profile.model_dump(), preview_url=preview_url)

    async def list_profiles(self, body: PageQuery) -> ProfileListResult:
        criterion = []
        if body.key:
            criterion.append(ProfileModel.profile_name.like(f'%{body.key}%'))

        sandbox_ls, total_items, total_pages = await self.profile_repo.paginate(
            criterion=criterion,
            page=body.page_num,
            limit=body.page_size,
            order=body.order_by,
            order_desc=body.desc
        )

        data = [await self.profile_with_option(x) for x in sandbox_ls]
        return ProfileListResult(data=data, total_items=total_items, total_pages=total_pages)

    async def delete_profile(self, profile_id: int):
        profile = await self.fetch_one_profile(profile_id)

        # 检查是否有运行中的实例
        criterion = [
            SandboxModel.profile_id == profile_id,
            SandboxModel.running_status.in_(SandboxRunStatus.not_allow_delete_profile())
        ]
        data = await self.sandbox_repo.fetch_all(criterion=criterion)
        if len(data) != 0:
            raise ProfileErr(detail='存在正在运行的沙盒实例，不能删除档案信息')

        await self.profile_repo.delete_by_obj(profile)
