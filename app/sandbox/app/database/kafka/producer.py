from aiokafka import AIOKafkaProducer

from app.utils.logger import get_logger
from app.config import config
from app.database.kafka.schema import KafkaBaseMessage

logger = get_logger('kafka producer')


class KafkaProducer:
    client: AIOKafkaProducer = None
    enable: bool = config.get('kafka.enable') and config.get('kafka.producer.enable')
    is_startup: bool = False

    @classmethod
    async def produce_message(cls, message: KafkaBaseMessage, reraise: bool = True):
        if not cls.is_available():
            return

        try:
            value = message.model_dump_json().encode('utf-8')
            await cls.client.send(message.topic, value=value, partition=message.partition)
            logger.info(f"Message sent to topic '{message.topic}': \n{message.model_dump_json(indent=4)}")

        except Exception as e:
            logger.error(f"Error sending message to topic '{message.topic}': {e}")
            logger.info("restart producer")
            try:
                await cls.client.stop()
                cls.is_startup = False
            except Exception as ignore_e:
                logger.info(f"ignore e self._producer.stop() {ignore_e}")
            cls.client = None
            await cls.startup()
            cls.is_startup = True
            if reraise:
                raise e

    @classmethod
    async def startup(cls):
        if not cls.enable:
            logger.info("kafka producer is disabled")
            return

        cls.client = AIOKafkaProducer(
            bootstrap_servers=config.get('kafka.bootstrap_servers'),
            acks=config.get('kafka.producer.acks'),
            linger_ms=config.get('kafka.producer.linger_ms'),
        )
        cls.is_startup = True
        await cls.client.start()
        logger.info("kafka producer started")

    @classmethod
    async def shutdown(cls):
        if not cls.is_available():
            return

        await cls.client.stop()
        logger.info("kafka producer stopped")

    @classmethod
    def is_available(cls) -> bool:
        if cls.enable is False:
            logger.info("kafka producer is disabled")
            return False

        if cls.client is None:
            logger.info("kafka producer is not create")
            return False

        if cls.is_startup is False:
            logger.info("kafka producer is not startup")
            return False

        return True
