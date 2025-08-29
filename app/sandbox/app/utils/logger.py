import logging
import sys
import traceback
from datetime import datetime
from zoneinfo import ZoneInfo

from loguru import logger

from app.utils.context import ReqCtxManager
from app.config import config


class InterceptHandler(logging.Handler):
    def emit(self, record):
        (logger
         .opt(depth=6, exception=record.exc_info)
         .bind(name=record.name, trace_id=ReqCtxManager.get_trace_id())
         .log(record.levelname, record.getMessage()))


def datatime_str(record):
    cur = datetime.fromtimestamp(record["time"].timestamp(), tz=ZoneInfo(config.get('log.timezone')))
    return cur.strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]


def patcher(record):
    record['extra']['trace_id'] = ReqCtxManager.get_trace_id()
    record['extra']['cur_time'] = datatime_str(record)


def patcher_json(record):
    json_format = {
        "timestamp": datatime_str(record),
        "pid": str(record["process"].id),
        "level": record["level"].character_name,
        "xRequestId": ReqCtxManager.current().x_request_id or "",
        "appName": config.get('app.name'),
        "threadName": str(record['thread'].id),
        "className": f"{record['name']}",
        "methodName": f"{record['function']}",
        "codeFile": f"{record['file']}",
        "line": f"{record['line']}",
        "message": record["message"],
        "stackTrace": "",
    }
    if record.get("exceptions", None) is not None:
        json_format["stackTrace"] = "".join(
            traceback.format_exception(
                record["exceptions"].type,
                record["exceptions"].value,
                record["exceptions"].traceback,
            )
        )
    record["extra"]["json_format"] = json_format


SHORT_FORMAT = ('<green>[{extra[cur_time]}]</green> '
                '<yellow>[TraceID:{extra[trace_id]}]</yellow> '
                '<level>[{level}]</level> '
                '<red>[{extra[name]}]</red> '
                '<magenta>[{name}]</magenta> '
                '{message}')

for logger_name in config.get('log.include') or []:
    log_obj = logging.getLogger(logger_name)
    log_obj.setLevel(logging.DEBUG)
    log_obj.handlers = [InterceptHandler()]


def init_log():
    logger.remove()
    if config.get('log.is_json_format', False):
        p = patcher_json
        log_format = '{extra[json_format]}'
    else:
        p = patcher
        log_format = SHORT_FORMAT

    logger.configure(handlers=[dict(sink=sys.stdout,
                                    enqueue=True,
                                    format=log_format,
                                    colorize=config.get('log.colorize'),
                                    level=config.get('log.level'))],
                     patcher=p)


def get_logger(name='default'):
    return logger.bind(name=name)
