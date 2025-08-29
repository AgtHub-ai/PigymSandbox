from typing import List

from pydantic import Field

from app.database.mysql.repos.report import ReportModel
from app.schemas.common import PageQuery, PageResult, SandboxId
from app.schemas.const import ReportGenStatus
from app.schemas.response import BaseResponse


class ReportCreateBody(SandboxId):
    report_name: str | None = Field(default=None, description='报告名称', max_length=128)


class ReportListBody(PageQuery, SandboxId):
    gen_status: ReportGenStatus | None = Field(None, description='生成状态')


class ReportListResult(PageResult):
    data: List[ReportModel] = Field(description='报告列表数据')


class ReportListResponse(BaseResponse):
    data: ReportListResult = Field(description='列表查询结果')


class ReportResponse(BaseResponse):
    data: ReportModel = Field(description='报告内容信息')
