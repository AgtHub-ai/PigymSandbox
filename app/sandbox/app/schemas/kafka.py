from pydantic import Field

from app.config import config
from app.database.kafka.schema import KafkaBaseMessage
from app.schemas.common import ReportId, SandboxId
from app.schemas.websocket import StateFrameUpdate


class StateFrameData(SandboxId):
    frame_update: StateFrameUpdate = Field(description='更新信息')


class StateFrameMessage(KafkaBaseMessage):
    topic: str = config.get('kafka.topic.state_record.topic_name')
    data: StateFrameData = Field(description='任务数据')


class ReportGenData(ReportId):
    pass


class ReportGenMessage(KafkaBaseMessage):
    topic: str = config.get('kafka.topic.report_gen.topic_name')
    data: ReportGenData = Field(description='任务数据')
