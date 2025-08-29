from motor.motor_asyncio import AsyncIOMotorClient

from app.config import config
from app.utils.logger import get_logger

logger = get_logger('mongodb')

mongodb_client: AsyncIOMotorClient = None
connected: bool = False


async def init_mongodb():
    if config.get('mongodb.enable') is True:
        global mongodb_client, connected
        mongodb_client = AsyncIOMotorClient(config.get('mongodb.url'))
        connected = True
        logger.info('mongodb init')
    else:
        logger.info('mongodb disable')


async def close_mongodb():
    if mongodb_client is not None and connected is True:
        mongodb_client.close()
        logger.info('mongodb close')
    else:
        logger.info('mongodb do not need to close')


async def get_client() -> AsyncIOMotorClient:
    return mongodb_client
