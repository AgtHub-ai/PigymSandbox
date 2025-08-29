from typing import List

from pydantic import BaseModel, Field, HttpUrl

from app.database.mysql.repos.profile import _ProfileModel
from app.schemas.common import PageResult, ProfileId
from app.schemas.const import MapSource
from app.schemas.response import BaseResponse
from app.schemas.state import SandboxState


class ProfileOptionModel(_ProfileModel):
    preview_url: HttpUrl | str = Field('', description='预览图链接')


class ProfileCreateBody(BaseModel):
    profile_name: str = Field(description='档案名称', max_length=128)
    file_key: str = Field(description='原始地图文件压缩包路径', max_length=1024)
    preview_key: str = Field(default='', description='预览图文件路径', max_length=1024)
    map_source: MapSource = Field(description='地图类型来源')


class ProfileUpdateBody(ProfileId):
    profile_name: str | None = Field(default=None, description='档案名称', max_length=128)
    preview_key: str | None = Field(default=None, description='预览图文件路径', max_length=1024)


class ProfileWithState(ProfileOptionModel):
    state: SandboxState = Field(description='状态信息')


class ProfileCreateResponse(BaseResponse):
    data: ProfileWithState = Field(description='档案信息')


class ProfileResponse(BaseResponse):
    data: ProfileOptionModel = Field(description='档案信息')


class ProfileListResult(PageResult):
    data: List[ProfileOptionModel] = Field(description='档案列表信息')


class ProfileListResponse(BaseResponse):
    data: ProfileListResult = Field(description='档案列表信息')
