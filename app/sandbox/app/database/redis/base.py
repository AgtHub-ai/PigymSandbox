from contextlib import asynccontextmanager
from typing import AsyncIterable

from redis.asyncio.client import Redis, StrictRedis

from app.config import config
from app.utils.logger import get_logger

logger = get_logger('redis')


async def get_async_redis() -> Redis:
    logger.info('start redis')
    redis = StrictRedis(
        host=config.get('redis.host'),
        port=config.get('redis.port'),
        db=config.get('redis.db'),
        password=config.get('redis.password'),
        decode_responses=True
    )
    try:
        yield redis
    finally:
        logger.info('close redis')
        await redis.aclose()


@asynccontextmanager
async def get_async_context_redis() -> Redis:
    logger.info('start redis')
    redis = StrictRedis(
        host=config.get('redis.host'),
        port=config.get('redis.port'),
        db=config.get('redis.db'),
        password=config.get('redis.password'),
        decode_responses=True
    )
    try:
        yield redis
    finally:
        logger.info('close redis')
        await redis.aclose()


class BaseRedisChannel:
    GLOBAL_PREFIX = config.get('redis.global_prefix')
    END_OF_CHANNEL = 'END_OF_CHANNEL'
    CHANNEL_NAME = 'channel'

    def __init__(self, redis: StrictRedis):
        self.redis = redis

    async def publish(self, message: str):
        await self.redis.publish(channel=self.channel, message=message)
        logger.info(f'push redis chanel: {self.channel}, message: {message}')

    async def listen(self) -> AsyncIterable[str]:
        pubsub = self.redis.pubsub()
        await pubsub.subscribe(self.channel)

        while True:
            message = await pubsub.get_message(ignore_subscribe_messages=True)
            if message:
                data = message['data']
                logger.info(f'get redis chanel: {self.channel}, message: {data}')
                if data == self.END_OF_CHANNEL:
                    break
                else:
                    yield data

    async def notify_close(self):
        logger.info(f'notify redis channel close: {self.channel}')
        await self.publish(message=self.END_OF_CHANNEL)

    @property
    def channel(self) -> str:
        return f'{self.GLOBAL_PREFIX}:{self.CHANNEL_NAME}'
