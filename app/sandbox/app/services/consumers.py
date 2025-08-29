from app.config import config
from app.database.kafka.worker import BaseKafkaConsumerWorker
from app.database.mongodb.models import SandboxStateStore
from app.database.mysql.conn import get_async_context_session
from app.schemas.const import ReportGenStatus
from app.schemas.kafka import ReportGenMessage, StateFrameMessage
from app.schemas.state import Agent
from app.services.report import ReportService
from app.services.sandbox import SandboxService
from app.utils.logger import get_logger

logger = get_logger('consumer')


class StateFrameConsumerWorker(BaseKafkaConsumerWorker):
    topic = config.get('kafka.topic.state_record.topic_name')
    count = config.get('kafka.topic.state_record.count')
    enable = config.get('kafka.topic.state_record.enable')

    @staticmethod
    async def handle_msg(msg: StateFrameMessage):
        async with get_async_context_session() as asess:
            sandbox_service = SandboxService(asess=asess)
            sandbox = await sandbox_service.fetch_one_sandbox(sandbox_id=msg.data.sandbox_id)

            # 新增记录
            await sandbox_service.create_frame(sandbox_id=sandbox.id, frame_update=msg.data.frame_update)

            state_store = await SandboxStateStore.get_by_sandbox_id(sandbox_id=sandbox.id)
            state = state_store.state.update_agent(Agent.model_validate(msg.data.frame_update.agent))
            state_store.state = state
            await state_store.save()


class ReportGenConsumerWorker(BaseKafkaConsumerWorker):
    topic = config.get('kafka.topic.report_gen.topic_name')
    count = config.get('kafka.topic.report_gen.count')
    enable = config.get('kafka.topic.report_gen.enable')

    @staticmethod
    async def handle_msg(msg: ReportGenMessage):
        async with get_async_context_session() as asess:
            report_service = ReportService(asess=asess)
            report = await report_service.fetch_one_report(report_id=msg.data.report_id)

            try:
                content = await report_service.gen_report(sandbox_id=report.sandbox_id)
                report.gen_status = ReportGenStatus.FINISHED
                report.content = content
            except Exception as e:
                report.gen_status = ReportGenStatus.FAILED
                report.content = str(e)

            await report_service.update_report(report)
