import json
from typing import List

from pydantic import BaseModel, Field, model_validator

from app.database.mysql.repos.sprite import _SpriteModel
from app.schemas.common import PageResult
from app.schemas.response import BaseResponse


class SpriteModelWithUrl(_SpriteModel):
    base_url: str = Field(description='基础url')


class SpriteResponse(BaseResponse):
    data: SpriteModelWithUrl = Field(description='添加精灵信息')


class SpriteCreateBody(BaseModel):
    sprite_name: str = Field(description='素材名称', max_length=128)

    @model_validator(mode='before')
    def compatible(cls, v):
        if isinstance(v, str):
            return json.loads(v)
        return v


class SpriteListResult(PageResult):
    data: List[SpriteModelWithUrl] = Field(description='精灵素材信息')


class SpriteListResponse(BaseResponse):
    data: SpriteListResult = Field(description='精灵数据列表')
