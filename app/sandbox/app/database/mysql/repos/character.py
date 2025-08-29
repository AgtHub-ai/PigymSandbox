from pydantic import field_serializer
from sqlalchemy import BOOLEAN, String
from sqlalchemy import JSON
from sqlalchemy.dialects.mysql import BIGINT, TEXT
from sqlmodel import Field

from app.database.mysql.base import BaseCURD, BaseSqlModel, SaColKwargs, SnowFlakeID
from app.schemas.common import NullModel
from app.schemas.const import CharacterType
from app.schemas.state import Position
from app.simulator import Direction, LlmClient


class CharacterModel(SnowFlakeID, BaseSqlModel, table=True):
    __tablename__ = 'character'
    __table_args__ = {'comment': '角色表'}

    sandbox_id: int = Field(
        description='沙盒ID',
        sa_type=BIGINT(unsigned=True),
        index=True,
        sa_column_kwargs=SaColKwargs(comment='沙盒ID', nullable=False, server_default='0', index=True)
    )

    sprite_id: int = Field(
        description='精灵素材ID',
        sa_type=BIGINT(unsigned=True),
        index=True,
        sa_column_kwargs=SaColKwargs(comment='精灵素材ID', nullable=False, server_default='0', index=True)
    )

    character_name: str = Field(
        max_length=128,
        description='角色名称',
        sa_type=String(128),
        sa_column_kwargs=SaColKwargs(comment='角色描述', nullable=False, server_default='')
    )

    character_type: CharacterType = Field(
        description='角色类型',
        sa_type=String(128),
        sa_column_kwargs=SaColKwargs(comment='角色类型', nullable=False, server_default='')
    )

    description: str = Field(
        description='角色描述',
        sa_type=TEXT,
        sa_column_kwargs=SaColKwargs(comment='角色描述', nullable=True)
    )

    memory: str = Field(
        description='记忆描述',
        sa_type=TEXT,
        sa_column_kwargs=SaColKwargs(comment='记忆描述', nullable=True)
    )

    enable: bool = Field(
        description='是否启用',
        sa_type=BOOLEAN,
        sa_column_kwargs=SaColKwargs(comment='是否启用', nullable=False, server_default='0')
    )

    init_pos: Position = Field(
        description='初始位置坐标',
        sa_type=JSON,
        sa_column_kwargs=SaColKwargs(comment='初始位置坐标', nullable=True)
    )

    init_direction: Direction = Field(
        description='初始化对象朝向',
        sa_type=String(32),
        sa_column_kwargs=SaColKwargs(comment='初始化朝向', nullable=False, server_default='')
    )

    init_attrs: dict = Field(
        description='初始化对象属性',
        sa_type=JSON,
        sa_column_kwargs=SaColKwargs(comment='初始化属性', nullable=True)
    )

    llm: LlmClient | NullModel = Field(
        description='模型配置',
        sa_type=JSON,
        sa_column_kwargs=SaColKwargs(comment='模型配置', nullable=True)
    )

    @field_serializer('sandbox_id', 'sprite_id')
    def serialize_ids(self, value):
        return str(value)

    @property
    def run_id(self) -> str:
        return str(self.sandbox_id)

    @property
    def robot_id(self) -> str:
        if self.character_type == CharacterType.AGENT:
            return str(self.id)
        else:
            return None


class CharacterRepo(BaseCURD):

    def __init__(self, db):
        super().__init__(db, CharacterModel)
