import json
import traceback
from abc import ABC, abstractmethod
from typing import get_type_hints

from aiokafka import AIOKafkaConsumer

from app.utils.context import ReqCtxManager
from app.utils.logger import get_logger
from app.database.kafka.schema import KafkaBaseMessage

logger = get_logger()


class BaseKafkaConsumerWorker(ABC):
    topic: str
    count: int = 1
    enable: bool = True
    group: str | None = None
    enable_auto_commit: bool = True

    def __init__(self, consumer: AIOKafkaConsumer, serial_no: int = 1):
        super().__init__()
        self.name = f"{self.topic} :#{serial_no}"
        self.consumer = consumer
        logger.info(f"<{self.name} init>")

    async def _consume_message(self):
        pydantic_model: KafkaBaseMessage = get_type_hints(self.handle_msg)['msg']

        async for m in self.consumer:
            data = json.loads(m.value.decode('utf-8'))

            with ReqCtxManager(x_request_id=data.get('x_request_id', '')):

                try:
                    msg = pydantic_model.model_validate(data)
                    msg.partition = m.partition
                    msg.offset = m.offset
                    logger.info(f'{self.name} consume topic {msg.topic}: \n' + msg.model_dump_json(indent=4))
                    await self.handle_msg(msg)
                    logger.info('finish message consume')

                except Exception as e:
                    logger.error(traceback.format_exc())
                    logger.error(f'except message: {str(e)}')

                finally:
                    await self.consumer.commit()

    @staticmethod
    @abstractmethod
    async def handle_msg(msg: KafkaBaseMessage):
        ...
