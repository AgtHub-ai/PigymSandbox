import pathlib

from fastapi import APIRouter, HTTPException, Path, Response
from fastapi.responses import HTMLResponse
from stopments import get_stoplight_elements_html

from app.config import config

router = APIRouter(tags=['helper'])


@router.get(config.get('server.health_router', '/heartbeat'), summary='健康检查')
async def heartbeat():
    """
    健康检查
    """
    return Response('ok')


@router.get(f"{config.get('server.profiler.url')}" + "/{id}", summary='性能分析')
async def profiler(x_request_id: str = Path(description='日志追踪ID', alias='id')):
    """
    根据日志 x_request_id 查询性能分析结果，返回性能分析 html 页面
    """
    profiler_file = pathlib.Path(config.get('server.profiler.folder')) / f'{x_request_id}.html'
    if not profiler_file.exists():
        return HTTPException(status_code=404, detail='not found')

    with open(profiler_file, 'r', encoding='utf-8') as f:
        return HTMLResponse(content=f.read())


@router.get("/smdoc/", include_in_schema=False)
async def docs():
    print(config.get('server.openapi.openapi_url'))
    html = get_stoplight_elements_html(
        openapi_url=config.get('server.openapi.openapi_url'),
        title="API Documentation",
    )
    return HTMLResponse(content=html)
