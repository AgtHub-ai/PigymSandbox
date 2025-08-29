import contextvars

from pydantic import BaseModel, Field


class ContextInfo(BaseModel):
    x_request_id: str | None = Field(default=None, description='日志追踪ID')
    user_id: int | None = Field(default=None, description='用户ID')
    auto_commit: bool = Field(default=True,  description='是否自动提交事务')


class ReqCtxManager:
    CTX_VAR = contextvars.ContextVar('ctx')

    def __init__(self, x_request_id: str = None, user_id: int = None, auto_commit: bool = True):
        self.ctx = ContextInfo(x_request_id=x_request_id, user_id=user_id, auto_commit=auto_commit)
        self.token = None

    def __enter__(self):
        self.token = self.CTX_VAR.set(self.ctx.model_copy(deep=True))
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.CTX_VAR.reset(self.token)
        if exc_type:
            raise exc_val

    @classmethod
    def update(cls, **kwargs):
        new_ctx = cls.current().model_copy(update=kwargs)
        return cls(**new_ctx.model_dump())

    @classmethod
    def current(cls) -> ContextInfo | None:
        try:
            return cls.CTX_VAR.get()
        except Exception as _:
            return ContextInfo()

    @classmethod
    def get_trace_id(cls):
        return cls.current().x_request_id

    @classmethod
    def is_commit(cls):
        return cls.current().auto_commit
