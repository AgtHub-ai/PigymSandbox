from app.utils.logger import get_logger

logger = get_logger()


class CommonErr(Exception):
    status_code: int = 200
    errcode: int = 0
    errmsg: str = ''
    detail: str = ''

    def __init__(self, status_code: int = None, errcode: int = None, errmsg: str = None, detail: str = None):
        self.errcode = errcode or self.errcode
        self.errmsg = errmsg or self.errmsg
        self.detail = detail or self.detail
        self.status_code = status_code or self.status_code
        self.notify()

    def __str__(self):
        return f'status_code: {self.status_code} errcode: {self.errcode} errmsg: {self.errmsg} detail: {self.detail}'

    def notify(self):
        ...


class SystemErr(CommonErr):
    status_code = 500
    errcode = 1000
    errmsg = 'System error'


class RuntimeErr(CommonErr):
    errcode = 1001
    errmsg = 'Runtime error'


class ValidationErr(CommonErr):
    errcode = 1002
    errmsg = 'Validation error'


class ValueErr(CommonErr):
    errcode = 1003
    errmsg = 'Value error'


class UnknownErr(CommonErr):
    errcode = 1004
    errmsg = 'Unknown error'


class ObjectNotExistErr(CommonErr):
    errcode = 1005
    errmsg = 'Object not exist'


class ParameterInvalidErr(CommonErr):
    errcode = 1006
    errmsg = 'Parameter invalid'


class FileParseErr(CommonErr):
    errcode = 1007
    errmsg = 'File parse error'


class SandboxErr(CommonErr):
    errcode = 1008
    errmsg = 'sandbox error'


class CharacterErr(CommonErr):
    errcode = 1009
    errmsg = 'character error'


class SimulatorRuntimeErr(CommonErr):
    errcode = 1010
    errmsg = 'Simulator runtime error'


class ActitemErr(CommonErr):
    errcode = 1011
    errmsg = 'actitem error'


class ReportErr(CommonErr):
    errcode = 1012
    errmsg = 'report error'


class ProfileErr(CommonErr):
    errcode = 1013
    errmsg = 'profile error'
