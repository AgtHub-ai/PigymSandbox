import copy
import json
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import APIRouter, Depends, FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.datastructures import UploadFile
from starlette.requests import Request

from app.services.consumers import *
from app import __version__
from app.api import http_routers, ws_routers
from app.config import config
from app.database.kafka.consumer import KafkaConsumer
from app.database.kafka.producer import KafkaProducer
from app.database.mongodb.base import BaseMongoModel
from app.database.mongodb.conn import close_mongodb, init_mongodb
from app.database.mysql.conn import create_all, show_ddl
from app.exceptions.exceptions import CommonErr
from app.exceptions.handlers import ExceptionHandler
from app.middlewares.middlewares import AuthMiddleware, ProfilerMiddleware, RequestContextMiddleware
from app.schemas.common import XRequestIdHeader
from app.services.material import MaterialService
from app.services.sandbox import SandboxService
from app.utils.general import trim_strings
from app.utils.logger import get_logger


logger = get_logger()


@asynccontextmanager
async def lifespan(fastapi_app: FastAPI):
    logger.info(f'startup {fastapi_app}')

    if config.get('mysql.auto_create') is True:
        show_ddl()
        create_all()

    if config.get('mongodb.enable') is True:
        await init_mongodb()
        await BaseMongoModel.create_all_collection()

    await KafkaProducer.startup()
    await KafkaConsumer.startup()
    await MaterialService.init_from_static()

    logger.info('resume all runtime')
    await SandboxService.resume_all_runtime()

    yield

    logger.info('pause all runtime')
    await SandboxService.shutdown_all_runtime()

    await KafkaProducer.shutdown()
    await KafkaConsumer.shutdown()

    if config.get('mongodb.enable') is True:
        await close_mongodb()

    logger.info(f'shutdown {fastapi_app}')


def init_routers(fastapi_app: FastAPI):
    async def request_info(request: Request):
        if not request.url.path == config.get('server.health_router'):
            logger.debug('headers\n' + json.dumps(dict(request.headers), indent=4))
            logger.debug('params\n' + json.dumps(dict(request.query_params), indent=4))

            content_type = request.headers.get('content-type', '')
            ...
            if request.method not in ['GET', 'HEAD', 'OPTIONS']:
                body = {}
                if 'application/json' in content_type:
                    body = await request.json()
                elif 'multipart/form-data' in content_type:
                    body = {}
                    form = dict(await request.form())
                    for k in form.keys():
                        if isinstance(form[k], str):
                            try:
                                body[k] = json.loads(form[k])
                            except Exception as _:
                                ...
                        if isinstance(form[k], UploadFile):
                            body[k] = str(form[k])
                body = trim_strings(copy.deepcopy(body))
                logger.debug('body\n' + json.dumps(body, indent=4, ensure_ascii=False))

    router = APIRouter()
    for r in http_routers:
        router.include_router(r, dependencies=[Depends(request_info), Depends(XRequestIdHeader.from_depends)])
    for r in ws_routers:
        router.include_router(r, dependencies=[Depends(XRequestIdHeader.from_depends)])

    fastapi_app.include_router(router)


def init_exceptions(fastapi_app: FastAPI):
    fastapi_app.add_exception_handler(RequestValidationError, ExceptionHandler.request_exception_handler)
    fastapi_app.add_exception_handler(CommonErr, ExceptionHandler.common_exception_handler)


def init_middlewares(fastapi_app: FastAPI):
    fastapi_app.add_middleware(AuthMiddleware)

    if config.get('server.profiler.enable', False):
        fastapi_app.add_middleware(ProfilerMiddleware)

    if config.get('server.allow_origins', False):
        logger.info('allow origins')
        fastapi_app.add_middleware(
            CORSMiddleware,
            allow_origins=["*"],
            allow_credentials=True,
            allow_methods=['*'],
            allow_headers=['*'],
        )

    fastapi_app.add_middleware(RequestContextMiddleware)


def config_openapi(fastapi_app: FastAPI):
    if config.get('server.openapi.enable', False):
        fastapi_app.openapi_url = config.get('server.openapi.openapi_url', None)
        fastapi_app.docs_url = config.get('server.openapi.docs_url', None)
        fastapi_app.redoc_url = config.get('server.openapi.redoc_url', None)

    openapi_schema = fastapi_app.openapi()
    openapi_schema['info']['title'] = f"{config.get('app.name')} - {__version__} - {config.get('env')}"

    if config.get('env', '') == 'local':
        openapi_schema['servers'] = [
            {
                'url': f'http://127.0.0.1:{config.get("server.port", 8000)}',
                'description': 'localhost'
            }
        ]

        with open(Path(__file__).parent.parent / 'openapi.json', 'w') as f:
            json.dump(openapi_schema, f, indent=4, ensure_ascii=False)


def create_app():

    fastapi_app = FastAPI(
        version=__version__,
        description='Scaffold Project',
        lifespan=lifespan,
    )

    init_middlewares(fastapi_app)
    init_exceptions(fastapi_app)
    init_routers(fastapi_app)
    config_openapi(fastapi_app)

    return fastapi_app


app = create_app()
