from sqlalchemy import String
from sqlmodel import Field

from app.database.mysql.base import BaseCURD, BaseSqlModel, SaColKwargs, SnowFlakeID


class _SpriteModel(SnowFlakeID, BaseSqlModel):
    __tablename__ = 'sprite'
    __table_args__ = {'comment': '精灵素材表'}

    sprite_name: str = Field(
        description='素材名称',
        max_length=128,
        sa_type=String(128),
        sa_column_kwargs=SaColKwargs(comment='素材名称', nullable=False, server_default='')
    )

    sprite_json_key: str = Field(
        description='sprite.json 文件',
        max_length=1024,
        sa_type=String(1024),
        sa_column_kwargs=SaColKwargs(comment='sprite.json 文件', nullable=False, server_default='')
    )

    portrait_key: str = Field(
        description='sprite.json 文件',
        max_length=1024,
        sa_type=String(1024),
        sa_column_kwargs=SaColKwargs(comment='头像素材', nullable=False, server_default='')
    )

    texture_key: str = Field(
        description='sprite.json 文件',
        max_length=1024,
        sa_type=String(1024),
        sa_column_kwargs=SaColKwargs(comment='动态素材', nullable=False, server_default='')
    )


class SpriteModel(_SpriteModel, table=True):
    pass


class SpriteRepo(BaseCURD):

    def __init__(self, db):
        super().__init__(db, SpriteModel)
