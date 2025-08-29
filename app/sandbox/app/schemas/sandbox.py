import json
from typing import List

from pydantic import Field, HttpUrl, model_validator

from app.database.mysql.repos.sandbox import _SandboxModel
from app.schemas.common import NullModel, PageQuery, PageResult, ProfileId, SandboxId
from app.schemas.response import BaseResponse
from app.schemas.state import SandboxState


class SandboxCreateBody(ProfileId):
    name: str = Field(description='名称', max_length=128)
    preview_key: str = Field(default='', description='预览图文件路径', max_length=1024)
    begin_at: float | None = Field(default=None, description='沙盒初始时间（非当前时间）')
    timeout: int = Field(default=600, description='运行超时时间（秒）', ge=0)

    @model_validator(mode='before')
    def compatible_req(cls, v) -> dict:
        if isinstance(v, str):
            return json.loads(v)
        return v


class SandboxUpdateBody(SandboxId):
    name: str | None = Field(None, description='名称', max_length=128)
    timeout: int | None = Field(None, description='运行超时时间（秒）', ge=0)
    preview_key: str | None = Field(None, description='预览图文件路径', max_length=1024)


class SandboxReplayBody(SandboxId):
    begin_at: float = Field(description='开始回放时间戳', ge=0)
    speed: float = Field(description='速度倍率，1.0是正常速度', ge=0, le=10)


class SandboxListPageBody(ProfileId, PageQuery):
    profile_id: int | str | None = Field(default=None, description='档案ID')
    with_state: bool = Field(False, description='是否同时返回状态 `state` 字段信息')


class SandboxOptionModel(_SandboxModel):
    elapsed: float = Field(description='已运行的时间（秒）')
    preview_url: HttpUrl | str = Field('', description='预览图链接')
    state: SandboxState | NullModel = Field(NullModel(), description='状态信息')


class SandboxListResult(PageResult):
    data: List[SandboxOptionModel] = Field(description='沙盒信息列表')


class SandboxResponse(BaseResponse):
    data: SandboxOptionModel = Field(description='沙盒状态信息')


class SandboxListResponse(BaseResponse):
    data: SandboxListResult = Field(description='沙盒列表信息')
