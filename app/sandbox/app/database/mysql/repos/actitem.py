from typing import List

from pydantic import field_serializer
from sqlalchemy import BOOLEAN, JSON, String
from sqlalchemy.dialects.mysql import BIGINT, TEXT
from sqlmodel import Field

from app.database.mysql.base import BaseCURD, BaseSqlModel, SaColKwargs, SnowFlakeID
from app.schemas.common import NullModel
from app.schemas.const import ItemRunType
from app.schemas.state import Position
from app.simulator import LlmClient


class ActItemModel(SnowFlakeID, BaseSqlModel, table=True):
    __tablename__ = 'actitem'
    __table_args__ = {'comment': '物品交互表'}

    sandbox_id: int = Field(
        description='沙盒ID',
        sa_type=BIGINT(unsigned=True),
        index=True,
        sa_column_kwargs=SaColKwargs(comment='沙盒ID', nullable=False, server_default='0', index=True)
    )

    region: List[Position] = Field(
        description='可用区域',
        sa_type=JSON,
        sa_column_kwargs=SaColKwargs(comment='可用区域', nullable=True)
    )

    enable: bool = Field(
        default=True,
        description='是否启用',
        sa_type=BOOLEAN,
        sa_column_kwargs=SaColKwargs(comment='是否启用', nullable=False, server_default='0')
    )

    item_name: str = Field(
        description='名称',
        sa_type=String(128),
        sa_column_kwargs=SaColKwargs(comment='名称', nullable=False, server_default='')
    )

    irtype: ItemRunType = Field(
        description='物品运行逻辑类型',
        sa_type=String(128),
        sa_column_kwargs=SaColKwargs(comment='物品运行逻辑类型', nullable=False, server_default='')
    )

    description: str = Field(
        description='物品功能描述',
        sa_type=TEXT,
        sa_column_kwargs=SaColKwargs(comment='功能描述', nullable=True)
    )

    init_state: dict = Field(
        description='物品初始状态',
        sa_type=JSON,
        sa_column_kwargs=SaColKwargs(comment='物品初始状态', nullable=True)
    )

    permitted: List[str] = Field(
        default_factory=list,
        description='仅修改交互对象的属性',
        sa_type=JSON,
        sa_column_kwargs=SaColKwargs(comment='仅修改交互对象的属性', nullable=True)
    )

    rules: str = Field(
        description='物品处理逻辑描述',
        sa_type=TEXT,
        sa_column_kwargs=SaColKwargs(comment='物品处理逻辑描述', nullable=True)
    )

    llm: LlmClient | NullModel = Field(
        default=NullModel(),
        description='模型配置',
        sa_type=JSON,
        sa_column_kwargs=SaColKwargs(comment='模型配置', nullable=True)
    )

    @field_serializer('sandbox_id')
    def serialize_ids(self, value):
        return str(value)

    @property
    def actitem_id(self) -> str:
        return str(self.id)


class ActItemRepo(BaseCURD):

    def __init__(self, db):
        super().__init__(db, ActItemModel)

    async def is_exist_item_name(self, item_name: str, sandbox_id: int) -> bool:
        criterion = [ActItemModel.item_name == item_name, ActItemModel.sandbox_id == sandbox_id]
        result = await self.fetch_all(criterion=criterion)
        return len(result) > 0
