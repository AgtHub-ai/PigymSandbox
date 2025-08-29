from aredis import StrictRedis

from app.database.redis.base import BaseRedisChannel
from app.utils.logger import get_logger

logger = get_logger('redis-channel')


class StateRedisChannel(BaseRedisChannel):
    CHANNEL_NAME = 'state'

    def __init__(self, redis: StrictRedis, sandbox_id: int):
        super().__init__(redis=redis)
        self.sandbox_id = sandbox_id

    @property
    def channel(self) -> str:
        return f'{self.GLOBAL_PREFIX}:{self.CHANNEL_NAME}:{self.sandbox_id}'
