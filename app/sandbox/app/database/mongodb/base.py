from typing import List

from beanie import Document, init_beanie

from app.database.mongodb.conn import get_client
from app.utils.logger import get_logger

logger = get_logger('mongodb')


class BaseMongoModel(Document):
    __db__ = ''

    @classmethod
    async def client(cls):
        await get_client()

    @classmethod
    async def create_collection(cls):
        logger.info(f'create collection: {cls.__name__}')
        mongodb_client = await get_client()
        await init_beanie(database=mongodb_client.get_database(cls.__db__), document_models=[cls])

    @classmethod
    async def drop_collection(cls):
        collection = getattr(getattr(cls, 'Settings', {}), 'name', '') or cls.__name__
        logger.info(f'drop collection: {collection}')
        mongodb_client = await get_client()
        await mongodb_client.get_database(cls.__db__).drop_collection(collection)

    @classmethod
    async def batch_create(cls, models: List['BaseMongoModel']):
        await cls.insert_many(models)

    @classmethod
    async def create_all_collection(cls):
        for c in cls.__subclasses__():
            await c.create_collection()
