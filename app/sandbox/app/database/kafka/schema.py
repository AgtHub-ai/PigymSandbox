from typing import Any

from pydantic import BaseModel, Field

from app.utils.context import ReqCtxManager


class KafkaBaseMessage(BaseModel):
    x_request_id: str = Field(default_factory=lambda: ReqCtxManager.current().x_request_id or '', description='追踪ID')
    partition: int | None = Field(default=None, description='分区')
    offset: int | None = Field(default=None, description='偏移量')
    topic: str = Field(description='消息主题')
    data: Any | None = Field(default=None, description='任务数据')
