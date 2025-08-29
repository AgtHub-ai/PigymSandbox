import asyncio
from typing import Dict, List, Optional

from aiokafka import AIOKafkaConsumer

from app.utils.logger import get_logger
from app.config import config
from app.database.kafka.worker import BaseKafkaConsumerWorker

logger = get_logger('kafka manager')


class KafkaConsumer:
    _consumers: Dict[str, List[AIOKafkaConsumer]] = {}
    _tasks: Optional[List[asyncio.Task]] = []
    _enable: int = config.get('kafka.enable') and config.get('kafka.consumer.enable')

    @classmethod
    def get_consumer_client(cls, topic: str, group_id: str = None, enable_auto_commit: bool = True) -> AIOKafkaConsumer:
        group_id = group_id if group_id and len(group_id) > 0 else config.get('kafka.consumer.default_group')
        consumer = AIOKafkaConsumer(
            topic,
            bootstrap_servers=config.get('kafka.bootstrap_servers'),
            group_id=group_id,
            auto_offset_reset=config.get('kafka.consumer.auto_offset_reset'),
            max_poll_records=config.get('kafka.consumer.max_poll_records'),
            session_timeout_ms=config.get('kafka.consumer.session_timeout_ms'),
            heartbeat_interval_ms=config.get('kafka.consumer.heartbeat_interval_ms'),
            consumer_timeout_ms=config.get('kafka.consumer.timeout_ms'),
            enable_auto_commit=enable_auto_commit
        )
        if topic not in cls._consumers:
            cls._consumers[topic] = []
        cls._consumers[topic].append(consumer)
        return consumer

    @classmethod
    async def startup(cls):
        if cls._enable == 0:
            logger.warning("kafka consumer is disabled")
            return
        for worker_class in list(BaseKafkaConsumerWorker.__subclasses__()):
            if worker_class.enable is False:
                logger.info(f'{worker_class.__name__} is disabled')
                continue

            for serial_no in range(worker_class.count):
                consumer = cls.get_consumer_client(
                    topic=worker_class.topic,
                    enable_auto_commit=worker_class.enable_auto_commit,
                    group_id=worker_class.group
                )
                await consumer.start()

                worker = worker_class(serial_no=serial_no, consumer=consumer)
                task = asyncio.create_task(worker._consume_message())
                cls._tasks.append(task)

    @classmethod
    async def shutdown(cls):
        if cls._enable == 0:
            logger.warning("kafka is disabled")
            return

        # stop consumers
        if cls._consumers:
            logger.info("kafka stop consumers")
            for topic in cls._consumers:
                for consumer in cls._consumers[topic]:
                    await consumer.stop()

        # cancel asyncio celery
        if cls._tasks:
            logger.info("kafka cancel tasks")
            for task in cls._tasks:
                task.cancel()

            # wait for tasks canceled
            await asyncio.gather(*cls._tasks, return_exceptions=True)

        logger.info("kafka producer stopped")
