from typing import Any, List, TYPE_CHECKING

from pydantic import Field, field_serializer, field_validator

from app.database.mongodb.base import BaseMongoModel
from app.exceptions.exceptions import ObjectNotExistErr
from app.schemas.common import ChatMessage
from app.schemas.state import SandboxState
from app.utils.logger import get_logger

if TYPE_CHECKING:
    from app.utils.runtime import Runtime
else:
    Runtime = Any

logger = get_logger('mongodb')


class RuntimeStore(BaseMongoModel):
    __db__ = 'pigym'

    class Settings:
        name = "Runtime"

    run_id: str = Field(description='沙盒实例ID')
    runtime: dict | Runtime = Field(description='运行状态数据')

    @field_validator('run_id', mode='before')
    def validate_run_id(cls, v):
        return str(v)

    @field_serializer('runtime')
    def serialize_runtime(self, runtime: Runtime | dict) -> dict:
        if not isinstance(runtime, dict):
            return runtime.model_dump()
        return runtime

    @classmethod
    async def get_by_run_id(cls, run_id: int | str, raise_not_found: bool = True) -> 'RuntimeStore':
        run_id = str(run_id)
        if (result := await cls.find_one(cls.run_id == run_id)) is None:
            if raise_not_found:
                raise ObjectNotExistErr(detail=f'object not exist: {run_id}')
            else:
                return None
        return result


class SandboxStateStore(BaseMongoModel):
    __db__ = 'pigym'

    class Settings:
        name = "SandboxState"

    sandbox_id: str = Field(description='沙盒实例ID')
    state: dict | SandboxState = Field(description='运行状态数据')

    @field_validator('sandbox_id', mode='before')
    def validate_sandbox_id(cls, v):
        return str(v)

    @field_validator('state', mode='before')
    def validate_state(cls, v):
        if not isinstance(v, SandboxState):
            return SandboxState.model_validate(v)
        return v

    @field_serializer('state')
    def serialize_state(self, state: SandboxState | dict) -> dict:
        if not isinstance(state, dict):
            return state.model_dump()
        return state

    @classmethod
    async def get_by_sandbox_id(cls, sandbox_id: int | str, raise_not_found: bool = True) -> 'SandboxStateStore':
        sandbox_id = str(sandbox_id)
        if (result := await cls.find_one(cls.sandbox_id == sandbox_id)) is None:
            if raise_not_found:
                raise ObjectNotExistErr(detail=f'object not exist: {sandbox_id}')
            else:
                return None
        return result


class InitStateStore(BaseMongoModel):
    __db__ = 'pigym'

    class Settings:
        name = "InitState"

    profile_id: str = Field(description='沙盒实例ID')
    state: dict | SandboxState = Field(description='运行状态数据')

    @field_validator('profile_id', mode='before')
    def validate_sandbox_id(cls, v):
        return str(v)

    @field_validator('state', mode='before')
    def validate_state(cls, v):
        if not isinstance(v, SandboxState):
            return SandboxState.model_validate(v)
        return v

    @field_serializer('state')
    def serialize_state(self, state: SandboxState | dict) -> dict:
        if not isinstance(state, dict):
            return state.model_dump()
        return state

    @classmethod
    async def get_by_profile_id(cls, profile_id: int | str, raise_not_found: bool = True) -> 'InitStateStore':
        profile_id = str(profile_id)
        if (result := await cls.find_one(cls.profile_id == profile_id)) is None:
            if raise_not_found:
                raise ObjectNotExistErr(detail=f'object not exist: {profile_id}')
            else:
                return None
        return result


class ChatConvMessages(BaseMongoModel):
    __db__ = 'pigym'

    class Settings:
        name = "ChatMsgs"

    chatconv_id: str = Field(description='会话ID')
    messages: List[ChatMessage] = Field(description='对话记录')

    @field_validator('chatconv_id', mode='before')
    def validate_sandbox_id(cls, v):
        return str(v)

    @classmethod
    async def get_by_chatconv_id(cls, chatconv_id: int | str, raise_not_found: bool = True) -> 'ChatConvMessages':
        chatconv_id = str(chatconv_id)
        if (result := await cls.find_one(cls.chatconv_id == chatconv_id)) is None:
            if raise_not_found:
                raise ObjectNotExistErr(detail=f'object not exist: {chatconv_id}')
            else:
                return None
        return result
