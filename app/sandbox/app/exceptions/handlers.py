import json
import traceback

from fastapi.exceptions import RequestValidationError
from starlette.requests import Request
from starlette.responses import JSONResponse

from app.exceptions.exceptions import CommonErr, ParameterInvalidErr
from app.schemas.response import BaseResponse
from app.utils.logger import get_logger

logger = get_logger()


class ExceptionHandler:

    @staticmethod
    async def common_exception_handler(r: Request, e: CommonErr):
        logger.error(r)
        logger.error('\n' + ''.join(traceback.format_tb(e.__traceback__)))
        logger.error(str(e))
        resp = BaseResponse(errcode=e.errcode, errmsg=e.errmsg, detail=e.detail).model_dump()
        return JSONResponse(status_code=e.status_code, content=resp)

    @staticmethod
    async def request_exception_handler(r: Request, e: RequestValidationError):
        logger.error(r)
        logger.error('\n' + json.dumps(e.errors(), indent=4))
        detail = ''.join([f"{str(err.get('loc'))}:{err.get('msg')};" for err in e.errors()])
        err = ParameterInvalidErr(detail=detail)
        resp = BaseResponse(errcode=err.errcode, errmsg=err.errmsg, detail=err.detail).model_dump()
        return JSONResponse(status_code=err.status_code, content=resp)
