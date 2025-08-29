from sqlalchemy import String
from sqlmodel import Field

from app.database.mysql.base import BaseCURD, BaseSqlModel, SaColKwargs, SnowFlakeID
from app.schemas.const import MapSource


class _ProfileModel(SnowFlakeID, BaseSqlModel):
    __tablename__ = 'profile'
    __table_args__ = {'comment': '档案记录信息'}

    profile_name: str = Field(
        max_length=128,
        description='档案名称',
        sa_type=String(128),
        sa_column_kwargs=SaColKwargs(comment='角色描述', nullable=False, server_default='')
    )

    map_source: MapSource = Field(
        description='地图类型来源',
        max_length=128,
        sa_type=String(128),
        sa_column_kwargs=SaColKwargs(comment='地图类型来源', nullable=False, server_default='')
    )

    file_key: str = Field(
        description='原始地图文件压缩包路径',
        max_length=1024,
        sa_type=String(1024),
        sa_column_kwargs=SaColKwargs(comment='原始地图文件压缩包路径', nullable=False, server_default='')
    )

    preview_key: str = Field(
        description='预览图文件路径',
        max_length=1024,
        sa_type=String(1024),
        sa_column_kwargs=SaColKwargs(comment='预览图文件路径', nullable=False, server_default='')
    )


class ProfileModel(_ProfileModel, table=True):
    pass


class ProfileRepo(BaseCURD):

    def __init__(self, db):
        super().__init__(db, ProfileModel)
