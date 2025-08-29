import uuid
from datetime import datetime
from math import ceil
from typing import List, Tuple, Iterable

import sqlparse
from pydantic import field_serializer
from sqlalchemy import delete, func, insert, select, String, update, asc, desc
from sqlalchemy.dialects.mysql import BIGINT, INTEGER
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import Field, SQLModel
from typing_extensions import TypedDict

from app.utils.context import ReqCtxManager
from app.exceptions.exceptions import ObjectNotExistErr
from app.utils.logger import get_logger
from app.utils.snowflake import get_uuid
from app.database.mysql.conn import engine

logger = get_logger()


class SaColKwargs(TypedDict):
    comment: str
    nullable: bool
    server_default: str
    index: bool
    primary_key: bool


class StringUUID(SQLModel):
    id: str = Field(
        default_factory=uuid.uuid4,
        description='ID',
        sa_type=String(36),
        sa_column_kwargs=SaColKwargs(comment='主键ID', primary_key=True)
    )


class SnowFlakeID(SQLModel):
    id: int = Field(
        default_factory=get_uuid,
        description='ID',
        sa_type=BIGINT(unsigned=True),
        sa_column_kwargs=SaColKwargs(comment='主键ID', primary_key=True)
    )

    @field_serializer('id')
    def serialize_id(self, value):
        return str(value)


class BaseSqlModel(SQLModel):
    create_at: int = Field(
        default_factory=lambda: int(datetime.now().timestamp()),
        description='创建时间',
        sa_type=INTEGER(unsigned=True),
        sa_column_kwargs=SaColKwargs(comment='创建时间', server_default='0', nullable=False)
    )
    create_by: int = Field(
        default=0,
        description='创建人ID',
        sa_type=BIGINT(unsigned=True),
        sa_column_kwargs=SaColKwargs(comment='创建人ID', server_default='0', nullable=False)
    )
    update_at: int = Field(
        default=0,
        description='更新时间',
        sa_type=INTEGER(unsigned=True),
        sa_column_kwargs=SaColKwargs(comment='更新时间', server_default='0', nullable=False)
    )
    update_by: int = Field(
        default=0,
        description='更新人ID',
        sa_type=BIGINT(unsigned=True),
        sa_column_kwargs=SaColKwargs(comment='更新人ID', server_default='0', nullable=False)
    )
    delete_at: int = Field(
        default=0,
        description='删除时间',
        sa_type=INTEGER(unsigned=True),
        sa_column_kwargs=SaColKwargs(comment='删除时间', server_default='0', nullable=False)
    )
    delete_by: int = Field(
        default=0,
        description='删除人ID',
        sa_type=BIGINT(unsigned=True),
        sa_column_kwargs=SaColKwargs(comment='删除人ID', server_default='0', nullable=False)
    )


class BaseCURD:

    def __init__(self, asession: AsyncSession, model: BaseSqlModel):
        self.asession = asession
        self.model = model

    async def fetch_one(self, pkey: str | int,
                        raise_not_found: bool = True,
                        include_delete: bool | None = False) -> BaseSqlModel | None:
        whereclause = [self.model.id == pkey]

        if include_delete is False:
            whereclause.append(self.model.delete_at == 0)
        if include_delete is True:
            whereclause.append(self.model.delete_at > 0)

        obj = (await self.asession.execute(select(self.model).where(*whereclause))).scalar_one_or_none()

        if obj is not None:
            return self.model.model_validate(obj)
        else:
            if raise_not_found:
                raise ObjectNotExistErr(detail=f'object not exist: {pkey}')
            else:
                return None

    async def create_by_obj(self,
                            obj: BaseSqlModel | List[BaseSqlModel]
                            ) -> BaseSqlModel | List[BaseSqlModel]:
        objs = obj if isinstance(obj, list) else [obj]
        stmts = [insert(self.model).values(**o.model_dump(mode='json')) for o in objs]
        await self.exec(stmts)

        return objs if isinstance(obj, list) else objs[0]

    async def delete_by_obj(self,
                            obj: BaseSqlModel | List[BaseSqlModel],
                            deleted_by: str | int = 0,
                            safe: bool = True
                            ) -> bool:
        objs = obj if isinstance(obj, list) else [obj]
        cur_timestamp = int(datetime.now().timestamp())
        for o in objs:
            o.delete_at = cur_timestamp
            o.delete_by = deleted_by
        if safe:
            stmts = [update(self.model).where(self.model.id == o.id).values(**o.model_dump(mode='json')) for o in objs]
            await self.exec(stmts)
        else:
            stmt = delete(self.model).where(self.model.id.in_([o.id for o in objs]))
            await self.exec(stmt)

        return True

    async def fetch_all(self,
                        criterion: Iterable | None = None,
                        order: str = 'id',
                        order_desc: bool = True,
                        deleted: bool = False,
                        ) -> List[BaseSqlModel]:

        filter_ls = []

        if criterion:
            filter_ls.extend(criterion)

        if deleted is True:
            filter_ls.append(self.model.delete_at != 0)
        if deleted is False:
            filter_ls.append(self.model.delete_at == 0)

        order_method = desc if order_desc else asc

        base_stmt = (select(self.model).where(*filter_ls).order_by(order_method(order)))

        query_results = (await self.asession.execute(base_stmt)).scalars().all()

        return [self.model.model_validate(x) for x in query_results]

    async def delete_all(self,
                         delete_by: str | int = 0,
                         criterion: Iterable | None = None,
                         safe: bool = True
                         ) -> bool:
        filter_ls = []

        if criterion:
            filter_ls.extend(criterion)

        if safe:
            cur_timestamp = int(datetime.now().timestamp())
            stmt = update(self.model).where(*filter_ls).values(delete_at=cur_timestamp, delete_by=delete_by)
        else:
            stmt = delete(self.model).where(*filter_ls)

        await self.exec(stmt)
        return True

    async def delete_by_pkey(self,
                             pkey: str | int | List[str | int],
                             delete_by: str | int = 0,
                             safe: bool = True
                             ) -> bool:
        _ids = pkey if isinstance(pkey, list) else [pkey]

        if safe:
            cur_timestamp = int(datetime.now().timestamp())
            stmt = update(self.model).where(self.model.id.in_(_ids)).values(delete_at=cur_timestamp,
                                                                            delete_by=delete_by)
        else:
            stmt = delete(self.model).where(self.model.id.in_(_ids))

        await self.exec(stmt)
        return True

    async def update_by_obj(self,
                            obj: BaseSqlModel | List[BaseSqlModel],
                            update_by: str | int = 0
                            ) -> BaseSqlModel | List[BaseSqlModel]:
        objs = obj if isinstance(obj, list) else [obj]
        cur_timestamp = int(datetime.now().timestamp())
        for o in objs:
            o.update_at = cur_timestamp
            o.update_by = update_by
        stmts = [update(self.model).where(self.model.id == o.id).values(**o.model_dump(mode='json')) for o in objs]
        await self.exec(stmts)
        return objs if isinstance(obj, list) else objs[0]

    async def update_by_data(self,
                             obj: BaseSqlModel | List[BaseSqlModel],
                             data: dict,
                             update_by: str | int = 0
                             ) -> BaseSqlModel | List[BaseSqlModel]:
        objs = obj if isinstance(obj, list) else [obj]
        cur_timestamp = int(datetime.now().timestamp())

        data = data | {'update_at': cur_timestamp, 'update_by': update_by}

        stmts = [update(self.model).where(self.model.id == o.id).values(**data) for o in objs]
        await self.exec(stmts)
        return objs if isinstance(obj, list) else objs[0]

    async def paginate(self,
                       criterion: Iterable | None = None,
                       page: int = 1,
                       limit: int = 10,
                       order: str = 'id',
                       order_desc: bool = True,
                       deleted: bool = False,
                       ) -> Tuple[List[BaseSqlModel], int, int]:

        filter_ls = []

        if criterion:
            filter_ls.extend(criterion)

        if deleted is True:
            filter_ls.append(self.model.delete_at != 0)
        if deleted is False:
            filter_ls.append(self.model.delete_at == 0)

        offset = limit * (page - 1 if page > 0 else 0)
        order_method = desc if order_desc else asc

        base_stmt = (select(self.model).where(*filter_ls).order_by(order_method(order)))

        stmt_query = base_stmt.offset(offset).limit(limit)
        query_results = (await self.asession.execute(stmt_query)).scalars().all()

        subquery = base_stmt.subquery()
        total_items = (await self.asession.execute(select(func.count('*')).select_from(subquery))).scalars().first()
        total_pages = ceil(total_items / limit)

        return [self.model.model_validate(x) for x in query_results], total_items, total_pages

    async def exec(self, stmt, print_sql=False):
        if print_sql:
            compile_stmt = stmt.compile(engine, compile_kwargs={"literal_binds": True})
            format_stmt = sqlparse.format(str(compile_stmt), reindent=True, keyword_case='upper')
            logger.debug(f'exec sql: \n{format_stmt}')

        if isinstance(stmt, list):
            for s in stmt:
                await self.asession.execute(s)
        else:
            await self.asession.execute(stmt)\

        if ReqCtxManager.is_commit():
            logger.info('db auto commit')
            await self.asession.commit()
