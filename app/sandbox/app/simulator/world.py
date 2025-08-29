import random
from asyncio import Event
from functools import cached_property
from typing import Any, Awaitable, Callable, Dict, List, TYPE_CHECKING

import numpy as np
from loguru._logger import Logger
from numpy.typing import NDArray
from pydantic import BaseModel, Field, PrivateAttr

from app.schemas.state import MapGrid
from app.simulator.actitem import ActiveItem
from app.simulator.memory import MemoryInfo
from app.simulator.react import (
    ActItemUpdate,
    ActiveItemAction,
    EventContent,
    ReactLoop,
    RobotEvent,
    RobotResp,
    TextEvent,
)
from app.simulator.timer import Timer
from app.utils.logger import get_logger

if TYPE_CHECKING:
    from app.simulator.robot import Robot


class World(BaseModel):
    # 持久化属性
    env_id: str = Field(description='环境实例ID')
    map: MapGrid = Field(description='地图网格')

    # 运行时属性
    _logger: Logger | None = PrivateAttr(default=None)
    _timer: Timer | None = PrivateAttr(default=None)
    _id2robot: Dict[str, 'Robot'] = PrivateAttr(default_factory=dict)
    _id2actitem: Dict[str, ActiveItem] = PrivateAttr(default_factory=dict)
    _key2robot: Dict[str, Dict[str, 'Robot']] = PrivateAttr(default=None)
    _name2actitem: Dict[str, ActiveItem] | None = PrivateAttr(default=None)
    _exit_event: Event | None = PrivateAttr(default=None)
    _cb: Callable[[ReactLoop], Awaitable[Any]] | None = PrivateAttr(default=None)
    _robots: List['Robot'] = PrivateAttr(default_factory=list)
    _fov: Callable[[str, bool, bool, List[int]], None] | None = PrivateAttr(default=None)

    @cached_property
    def logger(self) -> Logger:
        return get_logger(f'World-{self.env_id}')

    @property
    def timer(self) -> Timer:
        return self._timer

    @property
    def robots(self) -> List['Robot']:
        return list(self._id2robot.values())

    @property
    def is_running(self) -> bool:
        return self._exit_event is not None

    @property
    def actitems(self) -> List[ActiveItem]:
        return list(self._id2actitem.values())

    @property
    def key2robot(self) -> Dict[str, 'Robot']:
        if self._key2robot is None:
            self._key2robot = {'robot_name': {}, 'robot_id': {}}
            for robot in self.robots:
                self._key2robot['robot_id'][robot.robot_id] = robot
                self._key2robot['robot_name'][robot.name] = robot
        return self._key2robot

    @property
    def id2actitem(self) -> Dict[str, ActiveItem]:
        return self._id2actitem

    @property
    def name2actitem(self) -> Dict[str, ActiveItem]:
        if self._name2actitem is None:
            self._name2actitem = {}
            for item in self.actitems:
                self._name2actitem[item.name] = item
        return self._name2actitem

    def is_exist_robot(self, robot: 'Robot') -> bool:
        return robot.name in self.key2robot['robot_name']

    def is_exist_actitem(self, actitem: ActiveItem) -> bool:
        return actitem.name in self.name2actitem

    def add_robot(self, robot: 'Robot') -> None:
        if robot.robot_id in self._id2robot:
            self.logger.info(f'Robot {robot.name} already exists in world, skip adding.')
        else:
            self.logger.info(f'Add robot: {robot.name}')
            self._id2robot[robot.robot_id] = robot
            self._key2robot = None
            robot._world = self
            robot._timer = self._timer
            self._robots.append(robot)

    async def remove_robots(self, robots: List['Robot']) -> None:
        for robot in robots:
            if robot.robot_id in self._id2robot:
                self.logger.info(f'Robot remove: {robot.name}')
                self._id2robot.pop(robot.robot_id)
        self._key2robot = None

    def upsert_actitems(self, actitems: List[ActiveItem]) -> None:
        for actitem in actitems:
            if actitem.actitem_id in self._id2actitem:
                self.logger.info(f'Actitem {actitem.name} already exists in world, update it.')
            else:
                self.logger.info(f'Actitem add: {actitem.name}')
            self._id2actitem[actitem.actitem_id] = actitem
        self._name2actitem = None

    def remove_actitems(self, actitems: List[ActiveItem]) -> None:
        for actitem in actitems:
            if actitem in self.actitems:
                self.logger.info(f'Actitem remove: {actitem.name}')
                self._id2actitem.pop(actitem.actitem_id)
        self._name2actitem = None

    async def run(self):

        if not self.is_running:
            self._exit_event = Event()
        else:
            self.logger.info('env already running')
            return

        await self._exit_event.wait()
        self._exit_event = None

    async def pause(self):
        if self.is_running:
            self._exit_event.set()
        self.logger.info('env paused')

    async def receive(self, robot_event: RobotEvent, robot_resp: RobotResp, memory_info: MemoryInfo) -> EventContent:
        self.logger.info(f'receive action:\n{robot_resp.model_dump_json(indent=2, exclude=['event'])}')

        robot = self.get_robot(robot_id=robot_event.robot_id)
        if robot is None:
            return TextEvent(content='出错了')

        # 画缩略图
        if self._fov:
            self._fov(None, True, True)

        # 不同 action 的不同环境响应处理
        event: EventContent = await robot_resp.action.world_update(world=self, robot=robot, robot_event=robot_event)

        actitem_update = None
        if isinstance(robot_resp.action, ActiveItemAction):
            if (item := self.get_actitem(name=robot_resp.action.name)) is not None:
                actitem_update = ActItemUpdate(**item.model_dump())

        react_loop = ReactLoop(
            robot_id=robot_event.robot_id,
            robot_event=robot_event,
            robot_resp=robot_resp,
            feedback=event.content,
            memory_info=memory_info,
            actitem_update=actitem_update
        )

        await self.callback(react_loop)
        return event

    def get_robot(self, robot_id: str = None, robot_name: str = None) -> 'Robot':
        if robot_id is not None:
            return self.key2robot['robot_id'].get(robot_id, None)
        if robot_name is not None:
            return self.key2robot['robot_name'].get(robot_name, None)
        return None

    def get_nearby_robot(self, robot: 'Robot') -> List['Robot']:
        rs = []
        for other_robot in self.robots:
            if other_robot.robot_id == robot.robot_id:
                continue
            if other_robot.pos in robot.visible_pos_ls:
                rs.append(other_robot)
        return rs

    def get_nearby_actitems(self, robot: 'Robot') -> List[str]:
        pos_set = set(robot.visible_pos_ls)
        items = []
        for item in self.actitems:
            if len(pos_ls := pos_set & set(item.region)) > 0:
                desc = f'{item.name}: {item.description}；位置：{list(pos_ls)}'
                items.append(desc)
        return items

    async def callback(self, react_loop: ReactLoop):
        if self._cb:
            await self._cb(react_loop)

    def get_robot_walkable(self, robot: 'Robot') -> NDArray[np.int64]:
        """道路可行走"""
        walkable = self.map.walkable
        for other_robot in self.robots:
            if other_robot.robot_id != robot.robot_id:
                walkable[other_robot.index] = 0
        return walkable

    def get_robot_transmissible(self) -> NDArray[np.int64]:
        """声音可传播"""
        transmissible = np.ones_like(self.map.walkable)
        return transmissible

    def fuzzy_sound(self, robot: 'Robot', other_robot: 'Robot', content: str) -> str | None:
        transmissible = self.get_robot_transmissible()
        paths = robot.sound_to(transmissible=transmissible, src=robot.pos, tgt=other_robot.pos)
        if robot.s_distance < len(paths):
            return None
        elif len(paths) <= 5:
            return content
        else:
            receive_sound = ''
            for char in content:
                if random.random() > 0.2:
                    receive_sound += char
                else:
                    if not receive_sound.endswith('...'):
                        receive_sound += '...'
            return receive_sound

    def get_available_actitem_tools(self, robot: 'Robot') -> List[dict]:
        items = []
        for item in self.actitems:
            if robot.pos in item.region:
                items.append(item.as_llm_tool())
        return items

    def get_actitem(self, name: str) -> ActiveItem | None:
        return self.name2actitem.get(name, None)
