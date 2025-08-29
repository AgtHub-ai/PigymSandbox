from fastapi import APIRouter, Body, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.mysql.conn import get_async_session
from app.schemas.common import ReportId
from app.schemas.report import ReportCreateBody, ReportListBody, ReportListResponse, ReportResponse
from app.schemas.response import StatusResponse
from app.services.sandbox import SandboxService
from app.services.report import ReportService
from app.utils.logger import get_logger

logger = get_logger()
router = APIRouter(tags=['Report'])


@router.post('/report/get', summary='获取报告内容')
async def report_get(
        body: ReportId = Body(description='查询信息'),
        asess: AsyncSession = Depends(get_async_session),
) -> ReportResponse:
    data = await ReportService(asess=asess).fetch_one_report(report_id=body.report_id)
    return ReportResponse(data=data)


@router.post('/report/list', summary='获取报告列表')
async def report_list(
        body: ReportListBody = Body(description='查询条件'),
        asess: AsyncSession = Depends(get_async_session),
) -> ReportListResponse:
    data = await ReportService(asess=asess).list_report(body=body)
    return ReportListResponse(data=data)


@router.post('/report/create', summary='创建沙盒报告')
async def report_create(
        body: ReportCreateBody = Body(description='创建信息'),
        asess: AsyncSession = Depends(get_async_session),
) -> ReportResponse:
    sandbox_service = SandboxService(asess=asess)
    data = await ReportService(
        asess=asess,
        sandbox_service=sandbox_service
    ).create_report(body=body)
    return ReportResponse(data=data)


@router.post('/report/delete', summary='删除沙盒报告')
async def report_delete(
        body: ReportId = Body(description='删除信息'),
        asess: AsyncSession = Depends(get_async_session),
) -> StatusResponse:
    await ReportService(asess=asess).delete_report(report_id=body.report_id)
    return StatusResponse.from_success()
