from contextlib import asynccontextmanager

from sqlalchemy import create_engine
from sqlalchemy.ext.asyncio import async_sessionmaker, AsyncSession, create_async_engine
from sqlalchemy.orm import Session
from sqlalchemy.schema import CreateTable, CreateIndex
from sqlmodel import SQLModel

from app.utils.context import ReqCtxManager
from app.utils.logger import get_logger
from app.config import config

logger = get_logger('mysql')

engine = create_engine(
    url=config.get('mysql.sync_url'),
    pool_recycle=3600,
    pool_pre_ping=True,
    max_overflow=config.get("mysql.max_overflow"),
    pool_size=config.get("mysql.pool_size"),
)
async_engine = create_async_engine(
    url=config.get('mysql.async_url'),
    pool_recycle=3600,
    pool_pre_ping=True,
    max_overflow=config.get("mysql.max_overflow"),
    pool_size=config.get("mysql.pool_size"),
)

AsyncSessionLocal = async_sessionmaker(
    bind=async_engine,
    autocommit=False,
    autoflush=False,
    class_=AsyncSession,
    expire_on_commit=False
)


def show_ddl():
    create_sqls = []
    for table in SQLModel.metadata.sorted_tables:
        create_sql = str(CreateTable(table).compile(engine)).strip()
        create_sqls.append(f"-- Table {table.name}\n{create_sql};\n")

        for index in table.indexes:
            create_index_sql = str(CreateIndex(index).compile(engine)).strip()
            create_sqls.append(f"-- Index on {table.name}\n{create_index_sql};\n")

    logger.info('\n' + '\n'.join(create_sqls))


def create_all():
    SQLModel.metadata.create_all(engine)


def drop_all():
    SQLModel.metadata.drop_all(engine)


async def get_async_session():
    logger.info('start session')
    asession = AsyncSessionLocal()
    try:
        yield asession
    finally:
        logger.info('close session')
        await asession.close()


@asynccontextmanager
async def get_async_context_session():
    logger.info('start session')
    asession = AsyncSessionLocal()
    try:
        yield asession
    finally:
        logger.info('close session')
        await asession.close()


class Transaction:
    def __init__(self, asession: AsyncSession | Session):
        self.asession = asession
        self.original = None

    def __enter__(self):
        self.original = ReqCtxManager.current().auto_commit
        ReqCtxManager.current().auto_commit = False
        logger.info(f'into transaction')
        return self.asession

    def __exit__(self, exc_type, exc_val, exc_tb):
        if exc_type is not None:
            logger.info('rollback transaction')
            self.asession.rollback()
        else:
            logger.info('commit transaction')
            self.asession.commit()

        logger.info('exit transaction')
        ReqCtxManager.current().auto_commit = self.original

    async def __aenter__(self):
        self.original = ReqCtxManager.current().auto_commit
        ReqCtxManager.current().auto_commit = False
        logger.info(f'into transaction')
        return self.asession

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        if exc_type is not None:
            logger.info('rollback transaction')
            await self.asession.rollback()
        else:
            logger.info('commit transaction')
            await self.asession.commit()

        logger.info('exit transaction')
        ReqCtxManager.current().auto_commit = self.original
