import time
from datetime import datetime
from typing import Any, TYPE_CHECKING
from zoneinfo import ZoneInfo

from langchain_core.output_parsers import StrOutputParser
from langchain_openai import ChatOpenAI
from langfuse import Langfuse
from langfuse.langchain import CallbackHandler
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import config
from app.database.kafka.producer import KafkaProducer
from app.database.mysql.repos.frame import FrameModel, FrameRepo
from app.database.mysql.repos.report import ReportModel, ReportRepo
from app.exceptions.exceptions import ReportErr
from app.schemas.common import NullModel
from app.schemas.const import ReportGenStatus, SandboxRunStatus
from app.schemas.kafka import ReportGenData, ReportGenMessage
from app.schemas.report import ReportCreateBody, ReportListBody, ReportListResult
from app.utils.logger import get_logger
from app.utils.prompt import agent_report_prompt, summary_report_prompt

if TYPE_CHECKING:
    from app.services.sandbox import SandboxService
else:
    SandboxService = Any

logger = get_logger('report service')


class ReportService:

    def __init__(
            self,
            asess: AsyncSession = None,
            sandbox_service: SandboxService = None,
    ):
        self.asess = asess
        self.report_repo = ReportRepo(asess)
        self.frame_repo = FrameRepo(asess)
        self.sandbox_service = sandbox_service

    async def create_report(self, body: ReportCreateBody) -> ReportModel:
        sandbox = await self.sandbox_service.fetch_one_sandbox(body.sandbox_id)
        if sandbox.running_status in SandboxRunStatus.not_allow_create_report():
            raise ReportErr(detail='沙盒当前状态不允许创建报告')

        if body.report_name:
            report_name = body.report_name
        else:
            report_name = datetime.fromtimestamp(time.time(), tz=ZoneInfo("Asia/Shanghai"))
            report_name = report_name.strftime('%Y-%m-%d %H:%M:%S')

        report_model = ReportModel(
            report_name=report_name,
            sandbox_id=body.sandbox_id,
            gen_status=ReportGenStatus.RUNNING,
            content='',
            detail=''
        )
        report_model = await self.report_repo.create_by_obj(report_model)

        try:
            msg = ReportGenMessage(data=ReportGenData(report_id=report_model.report_id))
            await KafkaProducer.produce_message(message=msg)
        except Exception as e:
            logger.error('fail to push kafka message')
            report_model.gen_status = ReportGenStatus.FAILED
            report_model.detail = str(e)
            await self.update_report(report_model)

        return report_model

    async def fetch_one_report(self, report_id: int, raise_not_found: bool = True) -> ReportModel:
        return await self.report_repo.fetch_one(pkey=report_id, raise_not_found=raise_not_found)

    async def delete_report(self, report_id: int):
        report = await self.fetch_one_report(report_id)
        if report.gen_status in ReportGenStatus.not_allow_delete_status():
            raise ReportErr(detail='报告当前状态不允许删除')
        await self.report_repo.delete_by_obj(report)

    async def list_report(self, body: ReportListBody) -> ReportListResult:
        criterion = [ReportModel.sandbox_id == body.sandbox_id]

        if body.key:
            criterion.append(ReportModel.report_name.like(f'%{body.key}%'))

        if body.gen_status:
            criterion.append(ReportModel.gen_status == body.gen_status)

        character_ls, total_items, total_pages = await self.report_repo.paginate(
            criterion=criterion,
            page=body.page_num,
            limit=body.page_size,
            order=body.order_by,
            order_desc=body.desc
        )

        return ReportListResult(data=character_ls, total_items=total_items, total_pages=total_pages)

    async def update_report(self, report: ReportModel) -> ReportModel:
        report = await self.report_repo.update_by_obj(report)
        return report

    async def gen_report(self, sandbox_id: int) -> str:
        frames = await self.frame_repo.fetch_all(
            criterion=[FrameModel.sandbox_id == sandbox_id],
            order=FrameModel.simulator_time.name,
            order_desc=False
        )
        logger.info(f'total frames: {len(frames)}')
        if len(frames) == 0:
            return '无任何活动记录'

        data = {}
        for frame in frames:
            if not isinstance(agent_inspect := frame.frame.agent, NullModel):
                if agent_inspect.name not in data:
                    data[agent_inspect.name] = {'name': agent_inspect.name, 'log': ''}

                record = ('<record>\n'
                          f'time: {frame.frame.simulator_time_string}\n'
                          f'{agent_inspect.inspect.to_desc().strip()}\n'
                          '</record>\n\n')

                data[agent_inspect.name]['log'] += record

        logger.info(f'total agents: {len(data)}')

        llm = ChatOpenAI(**config.get('llm'))

        if config.get('langfuse', None):
            Langfuse(**config.get('langfuse'))
            cb_config = {'callbacks': [CallbackHandler()]}
        else:
            cb_config = None

        logger.info('generate agent report')
        agent_results = await (agent_report_prompt | llm | StrOutputParser()).abatch(
            inputs=data.values(),
            config=cb_config
        )

        logger.info('generate summary report')
        agent_report = '\n\n---\n\n'.join(agent_results)
        summary = await (summary_report_prompt | llm | StrOutputParser()).ainvoke(
            input={'agent_reports': agent_report},
            config=cb_config
        )

        report_string = (f'# Summary\n'
                         f'{summary}\n'
                         f'---\n'
                         f'{agent_report}')

        return report_string
