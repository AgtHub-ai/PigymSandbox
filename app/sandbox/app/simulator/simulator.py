import asyncio
import time
import uuid
from functools import cached_property
from typing import List

from loguru._logger import Logger
from pydantic import BaseModel, Field, field_validator, PrivateAttr

from app.simulator.actitem import ActiveItem, TextActiveItem
from app.simulator.robot import Robot
from app.simulator.schema import RobotFovResult
from app.simulator.timer import Timer
from app.simulator.world import World
from app.utils.logger import get_logger


class Simulator(BaseModel):
    # 持久化属性
    run_id: str = Field(description='运行ID')
    timeout: int = Field(description='最长累计运行时间')
    timer: Timer = Field(description='计时器')
    world: World = Field(description='环境模拟器')
    robots: List[Robot] = Field(default_factory=list, description='智能体列表')
    actitems: List[ActiveItem] = Field(default_factory=list, description='可交互对象物品')
    debug: bool = Field(False, description='调试模式')
    langfuse_config: dict = Field(default_factory=dict, description='langfuse配置')

    # 运行时属性
    _logger: Logger | None = PrivateAttr(default=None)

    @field_validator('run_id', mode='before')
    def unify_to_id_str(cls, v):
        return str(v)

    @cached_property
    def logger(self) -> Logger:
        return get_logger(f'{self.run_id}-Sim')

    @property
    def is_running(self) -> bool:
        return self.timer.is_running

    @property
    def is_timeout(self) -> bool:
        return self.remaining_time <= 0

    @property
    def remaining_time(self) -> float:
        return self.timeout - self.timer.elapsed

    @property
    def elapsed(self) -> float:
        return self.timer.elapsed

    @classmethod
    def create(
            cls,
            world: World,
            robots: List[Robot] = None,
            actitems: List[ActiveItem] = None,
            run_id: str = None,
            begin_at: float = None,
            speed: float = 1.0,
            timeout: int = 600,
            debug: bool = False,
            langfuse_config: dict = None,
    ) -> 'Simulator':
        sim = cls(
            timer=Timer(begin_at=begin_at or time.time(), speed=speed),
            run_id=run_id or uuid.uuid4().hex,
            world=world,
            robots=robots or [],
            actitems=actitems or [],
            timeout=timeout,
            debug=debug,
            langfuse_config=langfuse_config or {}
        )
        return sim

    async def refresh(self):

        if self.debug:
            self.world._fov = self.get_robots_fov
        else:
            self.world._fov = None

        # 设置 timer
        if self.world._timer is None:
            self.world._timer = self.timer

        # 新增 robot
        for robot in self.robots:
            robot.langfuse.set_langfuse_config(data=self.langfuse_config)
            robot.bind_world(world=self.world)

        # 删除 robot
        remove_robots = [r for r in self.world.robots if r not in self.robots]
        await asyncio.gather(*[r.pause() for r in remove_robots])
        await self.world.remove_robots(robots=remove_robots)

        # 物品新增更新
        for actitem in self.actitems:
            if isinstance(actitem, TextActiveItem):
                actitem.langfuse.set_langfuse_config(data=self.langfuse_config)
            self.world.upsert_actitems(actitems=self.actitems)

        # 物品删除
        remove_actitems = [i for i in self.world.actitems if i not in self.actitems]
        self.world.remove_actitems(actitems=remove_actitems)

        # 运行逻辑
        if self.is_running:
            asyncio.create_task(self.world.run())
            for robot in self.robots:
                if not robot.is_alive:
                    await robot.trigger()
                asyncio.create_task(robot.run())

    async def get_robot(self, robot_id: str) -> Robot | None:
        for robot in self.robots:
            if robot.robot_id == robot_id:
                return robot
        return None

    async def add_robot(self, robot: Robot):
        self.robots.append(robot)
        await self.refresh()

    async def add_actitem(self, actitem: ActiveItem):
        self.actitems.append(actitem)
        await self.refresh()

    async def remove_robot(self, robot: Robot):
        self.robots = [r for r in self.robots if r != robot]
        await self.refresh()

    async def remove_actitem(self, actitem: ActiveItem):
        self.actitems = [i for i in self.actitems if i != actitem]
        await self.refresh()

    async def run(self):
        self.logger.info(
            f'run_id: {self.run_id}'
            f'已运行 {int(self.timer.elapsed)} 秒，共 {self.timeout} 秒 '
            f'是否在运行 {self.is_running}'
        )

        if self.is_running:
            self.logger.info(f'run_id: {self.run_id} 正在运行中')
            return

        if self.is_timeout:
            self.logger.info(f'run_id: {self.run_id} 已经运行超时')
            return

        self.timer.start()
        await self.refresh()

        while True:
            if self.is_timeout:
                self.logger.info(f'run_id: {self.run_id} run time out')
                await self.pause()
                break

            if not self.is_running:
                self.logger.info(f'run_id: {self.run_id} already stopped')
                break

            await asyncio.sleep(1)

        self.logger.info(f'run_id: {self.run_id} exit')

    async def pause(self):
        if self.is_running:

            self.logger.info('wait for all robots paused...')
            await asyncio.gather(*[robot.pause() for robot in self.robots])
            self.logger.info('finish all robots paused...')

            self.logger.info('wait for env paused...')
            await self.world.pause()
            self.logger.info('finish env paused')

            self.timer.pause()
            self.logger.info('simulator paused...')
        else:
            self.logger.info(f'run_id: {self.run_id} not running')

    def save(self) -> dict | None:
        if self.is_running:
            self.logger.error('运行中不能保存，请先停止')
            return None
        return self.model_dump()

    @classmethod
    def load(cls, data: dict) -> 'Simulator':
        return cls.model_validate(data)

    def get_robots_fov(
            self,
            robot_id: str = None,
            render: bool = False,
            show: bool = False,
            pixel: List[int] = None
    ) -> RobotFovResult:
        robot_id = str(robot_id) if robot_id else None

        robots = []
        if robot_id:
            for robot in self.robots:
                if robot.robot_id == robot_id:
                    robots.append(robot)
                    break
        else:
            robots = self.robots

        for robot in robots:
            if robot.world is None:
                self.world.add_robot(robot)

        # 可视区域
        robot2pos = {robot.robot_id: robot.visible_pos_ls for robot in robots}

        if render:
            robot2image = {robot.robot_id: robot.get_visible_bitmap(show=show, pixel=pixel) for robot in robots}
        else:
            robot2image = {}

        return RobotFovResult(pos=robot2pos, image=robot2image)
