import time
import uuid
from typing import Any, Generic, List, Literal, Type, TypeVar

from fastapi import Header
from langchain_core.messages import AIMessage, BaseMessage, HumanMessage
from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator, TypeAdapter

from app.utils.context import ReqCtxManager

x_request_id_name = 'x-request-id'


class NullModel(BaseModel):
    pass


class XRequestIdHeader(BaseModel):
    x_request_id: str = Field(description='请求ID')

    @classmethod
    def from_depends(cls,
                     x_request_id: str | None = Header(default=None, description='请求ID', alias=x_request_id_name)):
        x_request_id = x_request_id or ReqCtxManager.get_trace_id() or uuid.uuid4().hex
        return cls(x_request_id=x_request_id)


class CommonHeaders(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    user_id: int = Field(description="用户ID")
    tenant_id: int = Field(description="租户ID")
    agent_id: str = Field(description="助理ID")

    @classmethod
    def from_depends(cls,
                     user_id: int = Header(description='用户ID', alias='x-user-id', example=1),
                     tenant_id: int = Header(description='租户ID', alias='x-tenant-id', example=1),
                     agent_id: str = Header(description='助理ID', alias='x-agent-id',
                                            example='67882d23c14f4432b46f746cdf374ca3')):
        return cls(user_id=user_id, tenant_id=tenant_id, agent_id=agent_id)


class PageQuery(BaseModel):
    page_size: int = Field(default=10, ge=1, description='每页数量')
    page_num: int = Field(default=1, ge=1, description='页码')
    order_by: str = Field(default='id', description='排序字段')
    desc: bool = Field(default=True, description='是否降序')
    key: str | None = Field(default=None, description='搜索关键字')


class PageResult(BaseModel):
    total_items: int = Field(0, description='数量总数', ge=0)
    total_pages: int = Field(0, description='页数总数', ge=0)
    data: List[Any] = Field(default_factory=list, description='列表数据')


class IdList(BaseModel):
    ids: list[str | int] = Field(..., description='ID列表')

    @property
    def to_int(self):
        return [int(i) for i in self.ids]

    @property
    def to_str(self):
        return [str(i) for i in self.ids]


class SandboxId(BaseModel):
    sandbox_id: int | str = Field(description='沙盒ID')

    @field_validator('sandbox_id')
    def check_session_id(cls, v):
        return int(v)

    @field_serializer('sandbox_id')
    def serialize_id(self, value):
        return str(value)


class SpriteId(BaseModel):
    sprite_id: int | str = Field(description='精灵素材ID')

    @field_validator('sprite_id')
    def check_sprite_id(cls, v):
        return int(v)

    @field_serializer('sprite_id')
    def serialize_sprite_id(self, value):
        return str(value)


class CharacterId(BaseModel):
    character_id: int | str = Field(description='智能体ID')

    @field_validator('character_id')
    def check_character_id(cls, v):
        return int(v)

    @field_serializer('character_id')
    def serialize_character_id(self, value):
        return str(value)


class ActItemId(BaseModel):
    actitem_id: int | str = Field(description='物品ID')

    @field_validator('actitem_id')
    def check_actitem_id(cls, v):
        return int(v)

    @field_serializer('actitem_id')
    def serialize_actitem_id(self, value):
        return str(value)


class ChatConvId(BaseModel):
    chatconv_id: int | str = Field(description='对话ID')

    @field_validator('chatconv_id')
    def check_chatconv_id(cls, v):
        return int(v)

    @field_serializer('chatconv_id')
    def serialize_chatconv_id(self, value):
        return str(value)


class ReportId(BaseModel):
    report_id: int | str = Field(description='报告ID')

    @field_validator('report_id')
    def check_report_id(cls, v):
        return int(v)

    @field_serializer('report_id')
    def serialize_report_id(self, value):
        return str(value)


class ProfileId(BaseModel):
    profile_id: int | str = Field(description='档案ID')

    @field_validator('profile_id')
    def check_profile_id(cls, v):
        return int(v)

    @field_serializer('profile_id')
    def serialize_profile_id(self, value):
        return str(value)


class ChatConvId(BaseModel):
    chatconv_id: int | str = Field(description='会话ID')

    @field_validator('chatconv_id')
    def check_chatconv_id(cls, v):
        return int(v)

    @field_serializer('chatconv_id')
    def serialize_chatconv_id(self, value):
        return str(value)


class Example(BaseModel):
    title: str = Field(description='例子标题')
    description: str = Field('', description='例子描述')
    data: BaseModel = Field(description='数据或参数')

    def to_openapi(self):
        return {'summary': self.title, 'description': self.description, 'value': self.data.model_dump(mode='json')}


class ExampleSet:
    def __init__(self, examples: List[Example]):
        self.examples = examples

    def to_dict(self):
        return {example.title: example.to_openapi() for example in self.examples}


class ChatMessage(BaseModel):
    id: str = Field(default_factory=lambda _: uuid.uuid4().hex, description='消息ID')
    role: Literal['user', 'assistant'] = Field(description='对话角色')
    content: str = Field(description='消息内容')
    create_at: int = Field(description='创建时间')
    done: bool = Field(default=True, description='数据结束标志')

    def as_langchain_message(self) -> BaseMessage:
        if self.role == 'user':
            return HumanMessage(content=self.content)
        elif self.role == 'assistant':
            return AIMessage(content=self.content)
        else:
            return None


T = TypeVar('T', bound='ListAdapter')


class ListAdapter(Generic[T]):

    @classmethod
    def validate_list(cls: Type[T], ls: List[Any]) -> List[T]:
        if isinstance(ls, list):
            return TypeAdapter(List[cls]).validate_python(ls)
        elif isinstance(ls, str):
            return TypeAdapter(List[cls]).validate_json(ls)
        else:
            return TypeAdapter(List[cls]).validate_strings(ls)
