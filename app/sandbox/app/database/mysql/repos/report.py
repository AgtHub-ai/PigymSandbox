from pydantic import field_serializer
from sqlalchemy import String, TEXT
from sqlalchemy.dialects.mysql import BIGINT
from sqlmodel import Field

from app.database.mysql.base import BaseCURD, BaseSqlModel, SaColKwargs, SnowFlakeID
from app.schemas.const import ReportGenStatus


class ReportModel(SnowFlakeID, BaseSqlModel, table=True):
    __tablename__ = 'report'
    __table_args__ = {'comment': '沙盒运行报告'}

    report_name: str = Field(
        max_length=128,
        description='报告名称',
        sa_type=String(128),
        sa_column_kwargs=SaColKwargs(comment='报告名称', nullable=False, server_default='')
    )

    sandbox_id: int = Field(
        description='沙盒ID',
        sa_type=BIGINT(unsigned=True),
        index=True,
        sa_column_kwargs=SaColKwargs(comment='沙盒ID', nullable=False, server_default='0', index=True)
    )

    gen_status: ReportGenStatus = Field(
        description='报告生成状态',
        max_length=128,
        sa_type=String(128),
        sa_column_kwargs=SaColKwargs(comment='报告生成状态', nullable=False, server_default='')
    )

    detail: str = Field(
        description='运行状态描述',
        max_length=512,
        sa_type=String(512),
        sa_column_kwargs=SaColKwargs(comment='运行状态描述', nullable=False, server_default='')
    )

    content: str = Field(
        description='报告内容',
        sa_type=TEXT,
        sa_column_kwargs=SaColKwargs(comment='报告内容', nullable=True)
    )

    @field_serializer('sandbox_id')
    def serialize_ids(self, value):
        return str(value)

    @property
    def report_id(self) -> int:
        return self.id


class ReportRepo(BaseCURD):

    def __init__(self, db):
        super().__init__(db, ReportModel)
