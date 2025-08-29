from enum import Enum
from typing import List


class EnumWithComment(Enum):

    @classmethod
    def comment(cls):
        return f"{cls.__doc__ or cls.__name__}：{"|".join(cls.__members__.values())}"


class Weather(str, EnumWithComment):
    SUNNY = 'sunny'
    RAINY = 'rainy'


class TimeOfDay(str, EnumWithComment):
    MORNING = 'morning'
    AFTERNOON = 'afternoon'
    EVENING = 'evening'
    MIDNIGHT = 'midnight'


class MapSource(str, EnumWithComment):
    """地图来源"""
    TILED = 'tiled'


class SpecVar(str, EnumWithComment):
    """地图特殊标记"""
    COLLISION = 'Collisions'
    OBSTACLE = 'ViewObstructions'


class SandboxRunStatus(str, EnumWithComment):
    """沙盒状态"""
    PENDING = 'pending'
    RUNNING = 'running'
    PAUSED = 'paused'
    RECOVERING = 'recovering'

    @classmethod
    def not_allow_change_status(cls) -> List['SandboxRunStatus']:
        return [cls.RUNNING, cls.RECOVERING]

    @classmethod
    def not_allow_add_character(cls) -> List['SandboxRunStatus']:
        return [cls.RUNNING, cls.PAUSED, cls.RECOVERING]

    @classmethod
    def not_allow_add_actitem(cls) -> List['SandboxRunStatus']:
        return [cls.RUNNING, cls.PAUSED, cls.RECOVERING]

    @classmethod
    def not_allow_update_actitem(cls) -> List['SandboxRunStatus']:
        return [cls.RUNNING, cls.PAUSED, cls.RECOVERING]

    @classmethod
    def not_allow_update_character(cls) -> List['SandboxRunStatus']:
        return [cls.RUNNING, cls.PAUSED, cls.RECOVERING]

    @classmethod
    def not_allow_create_report(cls) -> List['SandboxRunStatus']:
        return [cls.PENDING, cls.RUNNING, cls.RECOVERING]

    @classmethod
    def has_runtime(cls) -> List['SandboxRunStatus']:
        return [cls.RUNNING, cls.PAUSED, cls.RECOVERING]

    @classmethod
    def not_allow_delete_profile(cls) -> List['SandboxRunStatus']:
        return [cls.RUNNING, cls.RECOVERING]

    @classmethod
    def not_allow_chat(cls) -> List['SandboxRunStatus']:
        return [cls.PENDING, cls.PAUSED, cls.RECOVERING]


class CharacterType(str, EnumWithComment):
    """角色类型"""
    AGENT = 'agent'
    PLAYER = 'player'


class ItemRunType(str, EnumWithComment):
    Text = 'text'
    FUNCTION = 'function'


class ReportGenStatus(str, EnumWithComment):
    RUNNING = 'running'
    FINISHED = 'finished'
    FAILED = 'failed'

    @classmethod
    def not_allow_delete_status(cls) -> List['ReportGenStatus']:
        return [cls.RUNNING]
