import json
import random
from enum import StrEnum
from typing import Dict, List

from langchain_community.callbacks import OpenAICallbackHandler
from pydantic import BaseModel, Field, field_serializer

from app.schemas.state import Position


class RobotFovResult(BaseModel):
    pos: Dict[str, List[Position]] = Field(default_factory=dict, description='智能体位置')
    image: Dict[str, str] = Field(default_factory=dict, description='图片 base64 数据')


class TokenUsage(BaseModel):
    model_name: str = Field(description='模型名称')
    prompt_tokens: int = Field(0, description='提示词 token 数')
    prompt_cached_tokens: int = Field(0, description='提示词缓存 token 数')
    reasoning_tokens: int = Field(0, description='推理 token 数')
    completion_tokens: int = Field(0, description='模型回复 token 数')

    @property
    def total_tokens(self) -> int:
        return self.prompt_tokens + self.completion_tokens + self.prompt_cached_tokens + self.reasoning_tokens

    @classmethod
    def from_langchain_callback(cls, model_name: str, cb: OpenAICallbackHandler) -> 'TokenUsage':
        return cls(
            model_name=model_name,
            prompt_tokens=cb.prompt_tokens,
            prompt_cached_tokens=cb.prompt_tokens_cached,
            reasoning_tokens=cb.reasoning_tokens,
            completion_tokens=cb.completion_tokens
        )


class ItemResponse(BaseModel):
    entity_attrs: str = Field(description='实体更新后的属性，使用json格式描述')
    item_state: str = Field(description='物品自身的状态信息，使用json格式描述')
    response: str = Field(description='对于这次交互的结果简单回复')

    @field_serializer('entity_attrs', 'item_state')
    def ser_str(self, v: str) -> dict:
        return json.loads(v)

    @classmethod
    def from_error(cls) -> 'ItemResponse':
        return cls(entity_attrs='{}', item_state='{}', response='物品使用错误')


class DirectionCN(StrEnum):
    up = '上'
    down = '下'
    left = '左'
    right = '右'


class Direction(StrEnum):
    UP = 'up'
    DOWN = 'down'
    LEFT = 'left'
    RIGHT = 'right'

    @classmethod
    def random(cls) -> 'Direction':
        return random.choice(list(Direction.__members__.values()))
