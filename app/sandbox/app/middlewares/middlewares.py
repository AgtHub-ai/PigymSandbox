import json
import traceback
import uuid
from pathlib import Path

from fastapi import Request
from pyinstrument import Profiler
from starlette.responses import JSONResponse

from app.config import config
from app.schemas.common import x_request_id_name
from app.utils.context import ReqCtxManager
from app.exceptions.exceptions import UnknownErr
from app.utils.general import trim_strings
from app.utils.logger import get_logger
from app.schemas.response import BaseResponse

logger = get_logger('middlewares')

filter_path = [
    config.get('server.openapi.docs_url'),
    config.get('server.openapi.redoc_url'),
    config.get('server.openapi.openapi_url'),
]


class RequestContextMiddleware:

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        request = Request(scope, receive=receive)
        x_request_id = request.headers.get(x_request_id_name) or uuid.uuid4().hex

        with ReqCtxManager(x_request_id=x_request_id):
            logger.info(f'path: {request.method} {request.url.path}')
            response_body = b""
            resp_headers = {}

            async def custom_send(message):
                nonlocal response_body, resp_headers
                if message["type"] == "http.response.body":
                    response_body += message.get("body", b"")
                if message["type"] == "http.response.start":
                    resp_headers = {k.decode('latin-1'): v.decode('latin-1') for k, v in message["headers"]}
                await send(message)

            try:
                await self.app(scope, receive, custom_send)

            except Exception as e:
                logger.error('\n' + ''.join(traceback.format_tb(e.__traceback__)))
                logger.error(str(e))
                err = UnknownErr(detail='unknown error')
                resp = BaseResponse(errcode=err.errcode, errmsg=err.errmsg, detail=err.detail).model_dump()
                modified_response = JSONResponse(status_code=err.status_code, content=resp)
                await modified_response(scope, receive, custom_send)

            finally:
                if resp_headers.get('content-type', '') == 'application/json':
                    resp = response_body.decode("utf-8")
                    if resp and request.url.path not in filter_path:
                        resp = trim_strings(json.loads(resp))
                        logger.debug(f'Response:\n {json.dumps(resp, indent=4, ensure_ascii=False)[:5000]}\n...')


class AuthMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        request = Request(scope, receive=receive)
        user_id = request.headers.get('x-user-id')
        with ReqCtxManager.update(user_id=user_id):
            await self.app(scope, receive, send)


class ProfilerMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        profiler = Profiler(async_mode="enabled")
        profiler.start()
        await self.app(scope, receive, send)
        profiler.stop()

        folder = Path(config.get('server.profiler.folder'))
        if not folder.exists():
            folder.mkdir()

        profiler_files = [file for file in folder.iterdir() if file.is_file()]
        sorted_files = sorted(profiler_files, key=lambda x: x.stat().st_mtime, reverse=True)

        for i in sorted_files[config.get('server.profiler.keep_last') - 1:]:
            i.unlink()

        save_html = folder / f"{ReqCtxManager.get_trace_id()}.html"
        with open(save_html, "w") as f:
            f.write(profiler.output_html())
