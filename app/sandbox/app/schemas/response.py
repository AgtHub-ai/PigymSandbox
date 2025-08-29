from pydantic import BaseModel, Field
from sqlmodel import SQLModel

from app.utils.context import ReqCtxManager


class Status(BaseModel):
    status: bool = Field(default=True, description='成功状态')
    error: str = Field(default='', description='异常信息')


class BaseResponse(BaseModel):
    x_request_id: str = Field(default_factory=ReqCtxManager.get_trace_id, description='追踪ID')
    errcode: int = Field(default=0, description='错误码')
    errmsg: str = Field(default='', description='错误类型信息')
    detail: str = Field(default='', description='错误详细信息')
    data: dict | BaseModel | SQLModel = Field(default_factory=dict, description='返回数据')


class StatusResponse(BaseResponse):
    data: Status = Field(description='返回数据')

    @classmethod
    def from_success(cls):
        return cls(data=Status(status=True))

    @classmethod
    def from_fail(cls, error: str = ''):
        return cls(data=Status(status=False, error=error))
