from typing import List

from pydantic import field_serializer
from sqlalchemy import String
from sqlalchemy.dialects.mysql import BIGINT, DECIMAL, INTEGER
from sqlmodel import Field

from app.database.mysql.base import BaseCURD, BaseSqlModel, SaColKwargs, SnowFlakeID
from app.schemas.const import SandboxRunStatus


class _SandboxModel(SnowFlakeID, BaseSqlModel):
    __tablename__ = 'sandbox'
    __table_args__ = {'comment': '沙盒实例表'}

    profile_id: int = Field(
        description='档案ID',
        sa_type=BIGINT(unsigned=True),
        index=True,
        sa_column_kwargs=SaColKwargs(comment='沙盒ID', nullable=False, server_default='0', index=True)
    )

    sandbox_name: str = Field(
        description='沙盒名称',
        max_length=128,
        sa_type=String(128),
        sa_column_kwargs=SaColKwargs(comment='沙盒名称', nullable=False, server_default='')
    )

    preview_key: str = Field(
        description='预览图文件路径',
        max_length=1024,
        sa_type=String(1024),
        sa_column_kwargs=SaColKwargs(comment='预览图文件路径', nullable=False, server_default='')
    )

    begin_at: float = Field(
        description='开始运行时间',
        sa_type=DECIMAL(precision=20, scale=3),
        sa_column_kwargs=SaColKwargs(comment='开始运行时间', nullable=False, server_default='0.0')
    )

    timeout: int = Field(
        ge=0,
        description='运行超时时间',
        sa_type=INTEGER(unsigned=True),
        sa_column_kwargs=SaColKwargs(comment='运行超时时间', nullable=False, server_default='0')
    )

    running_status: SandboxRunStatus = Field(
        description='沙盒运行状态',
        max_length=128,
        sa_type=String(128),
        sa_column_kwargs=SaColKwargs(comment=f'沙盒运行状态', nullable=False, server_default='')
    )

    detail: str = Field(
        default='',
        description='描述信息',
        max_length=256,
        sa_type=String(256),
        sa_column_kwargs=SaColKwargs(comment='描述信息', nullable=False, server_default='')
    )

    @field_serializer('profile_id')
    def serialize_ids(self, value):
        return str(value)

    @property
    def run_id(self) -> str:
        return str(self.id)

    @property
    def env_id(self) -> str:
        return str(self.id)


class SandboxModel(_SandboxModel, table=True):
    pass


class SandboxRepo(BaseCURD):

    def __init__(self, db):
        super().__init__(db, SandboxModel)

    async def all_recovering_sandbox(self) -> List[SandboxModel]:
        criterion = [
            SandboxModel.running_status == SandboxRunStatus.RECOVERING,
        ]
        data = await self.fetch_all(criterion=criterion)
        return data
