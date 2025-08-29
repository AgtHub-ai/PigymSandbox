from pydantic import field_serializer, field_validator
from sqlalchemy import JSON
from sqlalchemy.dialects.mysql import BIGINT, DECIMAL
from sqlmodel import Field

from app.database.mysql.base import BaseCURD, BaseSqlModel, SaColKwargs, SnowFlakeID
from app.schemas.websocket import StateFrameUpdate


class FrameModel(SnowFlakeID, BaseSqlModel, table=True):
    __tablename__ = 'frame'
    __table_args__ = {'comment': '状态帧表'}

    sandbox_id: int = Field(
        description='沙盒ID',
        sa_type=BIGINT(unsigned=True),
        index=True,
        sa_column_kwargs=SaColKwargs(comment='沙盒ID', nullable=False, server_default='0', index=True)
    )

    simulator_time: float = Field(
        description='模拟器中的时间',
        sa_type=DECIMAL(precision=20, scale=3),
        sa_column_kwargs=SaColKwargs(comment='开始运行时间', nullable=False, server_default='0.0')
    )

    frame: StateFrameUpdate = Field(
        description='记录信息',
        sa_type=JSON,
        sa_column_kwargs=SaColKwargs(comment='状态信息', nullable=True)
    )

    @field_serializer('simulator_time')
    def serialize_simulator_time(self, v) -> float:
        return float(v)

    @field_validator('frame', mode='before')
    def validate_record(cls, v):
        if not isinstance(v, StateFrameUpdate):
            return StateFrameUpdate.model_validate(v)
        return v


class FrameRepo(BaseCURD):

    def __init__(self, db):
        super().__init__(db, FrameModel)
