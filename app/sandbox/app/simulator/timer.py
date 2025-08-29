import time
from datetime import datetime
from typing import List

from pydantic import BaseModel, Field, model_validator
from typing_extensions import Self

from app.utils.logger import get_logger

logger = get_logger('timer')


class TimingInterval(BaseModel):
    start_at: float = Field(default_factory=time.time, description='开始计时时间')
    stop_at: float | None = Field(default=None, description='停止计时时间')

    @model_validator(mode='after')
    def validate_stop_at(self) -> Self:
        if self.stop_at is not None and self.stop_at < self.start_at:
            raise ValueError('结束时间错误')
        return self

    @property
    def duration(self) -> float:
        stop_at = self.stop_at or time.time()
        return stop_at - self.start_at

    def end(self):
        if self.stop_at is None:
            self.stop_at = time.time()


class Timer(BaseModel):
    begin_at: float = Field(default_factory=time.time, description='从该时间作为开始时间')
    speed: float = Field(default=1.0, description='时间流逝速度', gt=0)
    intervals: List[TimingInterval] = Field(default_factory=list, description='计时区间')

    def start(self):
        if not self.is_running:
            logger.info('timer start')
            self.intervals.append(TimingInterval())

    def pause(self):
        if self.is_running:
            logger.info('timer pause')
            self.intervals[-1].end()

    @property
    def elapsed(self) -> float:
        return sum([x.duration for x in self.intervals]) * self.speed

    @property
    def current(self) -> float:
        return self.begin_at + self.elapsed

    @property
    def current_datetime(self) -> str:
        return datetime.fromtimestamp(self.current)

    @property
    def is_running(self) -> bool:
        if len(self.intervals) == 0:
            return False

        if self.intervals[-1].stop_at is None:
            return True
        else:
            return False

    @property
    def is_first_running(self) -> bool:
        if self.is_running and len(self.intervals) == 1:
            return True
        else:
            return False
