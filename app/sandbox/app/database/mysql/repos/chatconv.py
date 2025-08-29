from sqlalchemy import String
from sqlalchemy.dialects.mysql import BIGINT
from sqlmodel import Field

from app.database.mysql.base import BaseCURD, BaseSqlModel, SaColKwargs, SnowFlakeID


class _ChatConvModel(SnowFlakeID, BaseSqlModel):
    __tablename__ = 'chatconv'
    __table_args__ = {'comment': '会话记录表'}

    chatconv_name: str = Field(
        max_length=128,
        description='会话名称',
        sa_type=String(128),
        sa_column_kwargs=SaColKwargs(comment='会话名称', nullable=False, server_default='')
    )

    character_id: int = Field(
        description='角色ID',
        sa_type=BIGINT(unsigned=True),
        index=True,
        sa_column_kwargs=SaColKwargs(comment='角色ID', nullable=False, server_default='0', index=True)
    )


class ChatConvModel(_ChatConvModel, table=True):
    pass


class ChatConvRepo(BaseCURD):

    def __init__(self, db):
        super().__init__(db, ChatConvModel)
