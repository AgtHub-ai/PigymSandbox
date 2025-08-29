from typing import List

from pydantic import BaseModel, Field, HttpUrl

from app.schemas.response import BaseResponse
from app.utils.runtime import Runtime


class ObsUploadQuery(BaseModel):
    path: str = Field(description='上传路径', max_length=128)


class ObsUploadResult(BaseModel):
    url: HttpUrl = Field(description='url连接')
    headers: dict = Field(description='请求携带的 headers 信息')
    method: str = Field(description='请求方法')


class ObsUploadResponse(BaseResponse):
    data: ObsUploadResult = Field(description='连接信息')


class RuntimeListResponse(BaseResponse):
    data: List[Runtime] = Field(description='runtime列表')
