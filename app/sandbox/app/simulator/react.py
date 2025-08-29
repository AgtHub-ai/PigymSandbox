import json
import time
from abc import ABC, abstractmethod
from datetime import datetime
from typing import Any, List, Tuple, TYPE_CHECKING, Union

from pydantic import BaseModel, Field, field_validator
from typing_extensions import Literal

from app.schemas.state import Position
from app.simulator.memory import MemoryInfo
from app.simulator.schema import Direction, DirectionCN
from app.utils.snowflake import get_uuid

if TYPE_CHECKING:
    from app.simulator import Direction, World, Robot
else:
    World, Robot = Any, Any


class BaseEvent(BaseModel):
    event_id: str = Field(default_factory=lambda x: str(get_uuid()), description='事件ID')
    type: str = Field(default='event', description='类型名称')
    content: str = Field(description='内容')

    def observation_desc(self) -> str:
        return f'收到 {self.type} 类型事件'

    @field_validator('event_id', mode='before')
    def str_event_id(cls, v):
        return str(v)


class TextEvent(BaseEvent):
    type: Literal['content'] = Field(default='content', description='类型名称')
    content: str = Field(description='内容')

    def observation_desc(self) -> str:
        return self.content


class WaitEvent(BaseEvent):
    type: Literal['wait'] = Field(default='wait', description='类型名称')
    seconds: int = Field(description='等待时长')
    content: str = Field(default='', description='内容')

    def observation_desc(self) -> str:
        return f'{self.content}，等待 {self.seconds} 秒'


class StartEvent(BaseEvent):
    type: Literal['start'] = Field(default='start', description='类型名称')
    content: str = Field(description='开始的描述')

    def observation_desc(self) -> str:
        return self.content


class ConvEvent(BaseEvent):
    type: Literal['conversation'] = Field(default='conversation', description='类型名称')
    from_robot_name: str = Field(description='机器人的名称')
    content: str = Field(description='会话内容')

    def observation_desc(self) -> str:
        return f'<{self.from_robot_name}> 说：{self.content}'


class NavigationEvent(BaseEvent):
    type: Literal['navigation'] = Field(default='navigation', description='类型名称')
    target_pos: Position = Field(description='目标位置')
    content: str = Field(description='内容')

    def observation_desc(self) -> str:
        return f'导航中，目标：{self.target_pos}'


EventContent = Union[*BaseEvent.__subclasses__()]


class ActionHandler(BaseModel, ABC):
    thought: str = Field(description='推理思考过程，需要分析你获取到的信息，已经发生的操作以及环境的的响应信息')

    @abstractmethod
    def action_desc(self) -> str:
        return self.model_dump_json()

    async def robot_update(self, robot: Robot):
        pass

    async def world_update(self, world: World, robot: Robot, robot_event: 'RobotEvent') -> EventContent:
        pass

    @staticmethod
    def is_use_for_llm_tool(robot: Robot) -> bool:
        return True

    def is_send_feedback_to_robot(self) -> bool:
        return True


class MoveAction(ActionHandler):
    """探索地图时候行动的方向，例如 {"direction": "up"} 指代向上移动"""

    type: Literal['move'] = Field(default='move', description='类型名称')
    direction: Direction = Field(description='移动的方向')

    @field_validator('type', mode='before')
    def validate_type(cls, _):
        return 'move'

    def to_pos(self, src: Position) -> Tuple[int, int]:
        if self.direction == 'up':
            return src[0], src[1] - 1
        elif self.direction == 'down':
            return src[0], src[1] + 1
        elif self.direction == 'left':
            return src[0] - 1, src[1]
        elif self.direction == 'right':
            return src[0] + 1, src[1]
        return src

    def direction_cn(self) -> str:
        return DirectionCN[self.direction]

    def action_desc(self) -> str:
        return f'向{self.direction_cn()}探索地图'

    async def robot_update(self, robot: Robot):
        robot.logger.info(f'chang position {robot.pos} -> {self.to_pos(src=robot.pos)}')

    async def world_update(self, world: World, robot: Robot, robot_event: 'RobotEvent') -> EventContent:
        pos = self.to_pos(src=robot.pos)

        # 是否有其他机器人在这个位置，并且位置在可视范围内
        if sum([1 for other_robot in world.robots if other_robot.pos == pos]) > 0:
            event = TextEvent(content=f'向{self.direction_cn()}移动失败，当前网格有其他物体')

        # 地图范围外
        elif pos[0] < 0 or pos[1] < 0 or pos[0] > world.map.height - 1 or pos[1] > world.map.width - 1:
            event = TextEvent(content=f'向{self.direction_cn()}移动位置失败，超出地图范围')

        # 碰撞位置
        elif world.map.is_collisions_pos(pos=pos):
            event = TextEvent(content=f'向{self.direction_cn()}移动位置失败，目标位置有障碍物')

        # 允许移动
        else:
            robot.pos = pos
            robot.direction = self.direction
            event = TextEvent(content=f'向{self.direction_cn()}移动成功')

        return event

    @staticmethod
    def is_use_for_llm_tool(robot: Robot) -> bool:
        return False
        # return robot.attrs.get('navigating', 0) == 0


class NavigationAction(ActionHandler):
    """当你知道某个地方的具体坐标位置，可以导航过去, 例如 (2, 3)"""

    type: Literal['navigation'] = Field(default='navigation', description='类型名称')
    target_pos: List[int] = Field(description='坐标位置', min_length=2, max_length=2)

    @field_validator('type', mode='before')
    def validate_type(cls, _):
        return 'navigation'

    @property
    def tuple_pos(self) -> Tuple[int, int]:
        return tuple(self.target_pos)

    def action_desc(self) -> str:
        return f'导航到 {self.tuple_pos} 位置'

    async def robot_update(self, robot: Robot):
        robot.logger.info(f'navigate to {self.tuple_pos}')

        if 'navigating' not in robot.attrs:
            robot.attrs['navigating'] = 1

    async def world_update(self, world: World, robot: Robot, robot_event: 'RobotEvent') -> EventContent:

        if robot.pos == self.tuple_pos:
            event = TextEvent(content=f'已经导航到达 {self.tuple_pos}')
            robot.attrs['navigating'] = 0
            return event

        walkable = world.get_robot_walkable(robot=robot)
        if walkable[self.target_pos[1], self.target_pos[0]] == 0:
            event = TextEvent(content=f'位置 {self.tuple_pos} 不可到达或有人占据了此位置')
            robot.attrs['navigating'] = 0
            return event

        pos_path = robot.walk_to(walkable=walkable, src=robot.pos, tgt=self.tuple_pos)
        pos = pos_path[1]

        is_navigating = 0
        # 是否有其他机器人在这个位置
        if sum([1 for other_robot in world.robots if other_robot.pos == pos]) > 0:
            event = TextEvent(content=f'向 {self.tuple_pos} 移动失败，当前网格有其他物体')

        # 地图范围外
        elif pos[0] < 0 or pos[1] < 0 or pos[0] > world.map.height - 1 or pos[1] > world.map.width - 1:
            event = TextEvent(content=f'向 {self.tuple_pos} 移动位置失败，超出地图范围')

        # 碰撞位置
        elif world.map.is_collisions_pos(pos=pos):
            event = TextEvent(content=f'向 {self.tuple_pos} 移动位置失败，目标位置有障碍物')

        # 允许移动
        else:
            is_navigating = 1
            match pos[0] - robot.pos[0], pos[1] - robot.pos[1]:
                case 1, 0:
                    direction = Direction.RIGHT
                case -1, 0:
                    direction = Direction.LEFT
                case 0, 1:
                    direction = Direction.DOWN
                case 0, -1:
                    direction = Direction.UP
                case _:
                    direction = robot.direction
            robot.pos = pos
            robot.direction = direction
            event = NavigationEvent(content='跟随导航移动', target_pos=self.tuple_pos)

        robot.attrs['navigating'] = is_navigating
        return event

    @staticmethod
    def is_use_for_llm_tool(robot: Robot) -> bool:
        if not robot.attrs.get('navigating', False):
            return True
        else:
            return False


class ConvAction(ActionHandler):
    """与某个Robot进行对话，可以发起对话或者回复对话内容"""

    type: Literal['conversation'] = Field(default='conversation', description='类型名称')
    to_robot_name: str = Field(description='机器人的名称')
    content: str = Field(description='会话内容')

    @field_validator('type', mode='before')
    def validate_type(cls, _):
        return 'conversation'

    def action_desc(self) -> str:
        return f'对 <{self.to_robot_name}> 说：{self.content}'

    async def robot_update(self, robot: Robot):
        robot.logger.info(f'says to <{self.to_robot_name}>: {self.content}')

    async def world_update(self, world: World, robot: Robot, robot_event: 'RobotEvent') -> EventContent:
        say_to_robot = world.get_robot(robot_name=self.to_robot_name)
        if say_to_robot is not None:
            receive_sound = world.fuzzy_sound(robot=robot, other_robot=say_to_robot, content=self.content)
            # 发送对话消息
            if receive_sound is not None:
                await say_to_robot.push_event(
                    RobotEvent(
                        session_id=robot_event.session_id,
                        robot_id=say_to_robot.robot_id,
                        create_simulator_time=world.timer.current,
                        event=TextEvent(content=f'<{robot.name}> 说：{receive_sound}')
                    )
                )
                event = TextEvent(content=f'<{say_to_robot.name}> 已接收消息')

                # 身体朝向
                x_diff = say_to_robot.x - robot.x
                y_diff = say_to_robot.y - say_to_robot.y
                if abs(x_diff) >= abs(y_diff):
                    if x_diff > 0:
                        robot.direction = Direction.RIGHT
                    else:
                        robot.direction = Direction.LEFT
                else:
                    if y_diff > 0:
                        robot.direction = Direction.UP
                    else:
                        robot.direction = Direction.DOWN
            else:
                event = TextEvent(content=f'距离太远 <{say_to_robot.name}> 接收不到的消息')
        else:
            event = TextEvent(content=f'<{self.to_robot_name}> 不存在，无法与它对话，查看是否名字错误')

        return event

    def is_send_feedback_to_robot(self) -> bool:
        return False


class ActiveItemAction(ActionHandler):
    """需要与附近环境中的物品进行操作或者交互"""

    type: Literal['item'] = Field(default='item', description='类型名称')
    arguments: dict = Field(default_factory=dict, description='函数参数')
    name: str = Field(description='物品名称')

    @field_validator('type', mode='before')
    def validate_type(cls, _):
        return 'item'

    def action_desc(self) -> str:
        return f'与 {self.name} 进行交互'

    async def world_update(self, world: World, robot: Robot, robot_event: 'RobotEvent') -> EventContent:
        actitem = world.get_actitem(name=self.name)
        if actitem is not None:
            resp = await actitem.update(robot=robot, arguments=self.arguments)
            event = TextEvent(content=resp)
        else:
            event = TextEvent(content=f'{self.name} 不存在')
        return event

    @staticmethod
    def is_use_for_llm_tool(robot: Robot) -> bool:
        return False


class FinishAction(ActionHandler):
    """当完成任务时候的结论总结，或者不需要回应本次事件的时候"""

    type: Literal['finish'] = Field(default='finish', description='类型名称')
    content: str = Field(description='任务完成信息')

    @field_validator('type', mode='before')
    def validate_type(cls, _):
        return 'finish'

    def action_desc(self) -> str:
        return ''

    async def robot_update(self, robot: Robot):
        robot.logger.info(f'finish action: {self.content}')

    async def world_update(self, world: World, robot: Robot, robot_event: 'RobotEvent') -> EventContent:
        event = TextEvent(content='回想还有什么任务需要完成')
        return event

    def is_send_feedback_to_robot(self) -> bool:
        return False


class ErrorAction(ActionHandler):
    type: Literal['error'] = Field(default='error', description='类型名称')
    content: str = Field(description='失败退出内容')

    def action_desc(self) -> str:
        return f'出错了：{self.content}'

    async def robot_update(self, robot: Robot):
        robot.logger.info(f'error: {self.content}')

    async def world_update(self, world: World, robot: Robot, robot_event: 'RobotEvent') -> EventContent:
        event = WaitEvent(seconds=5, content='出错了')
        return event

    @staticmethod
    def is_use_for_llm_tool(robot: Robot) -> bool:
        return False


RobotAction = Union[*ActionHandler.__subclasses__()]


class RobotEvent(BaseModel):
    session_id: str = Field(default_factory=lambda x: str(get_uuid()), description='会话上下文ID')
    robot_id: str = Field(description='智能体ID')
    create_real_time: float = Field(default_factory=time.time, description='事件创建实际时间')
    create_simulator_time: float = Field(description='事件在模拟器中创建的时间')
    event: EventContent = Field(description='事件内容')

    @field_validator('session_id', mode='before')
    def str_session_id(cls, v):
        return str(v)

    @classmethod
    def new_session_id(cls) -> str:
        return str(get_uuid())

    def pretty_json(self) -> dict:
        data = {
            'session_id': self.session_id,
            'create_real_datetime': self.create_real_datetime.strftime('%Y-%m-%d %H:%M:%S'),
            'create_simulator_datetime': self.create_simulator_datetime.strftime('%Y-%m-%d %H:%M:%S'),
            'event': self.event.model_dump(),
        }
        return json.dumps(data, indent=2, ensure_ascii=False)

    @property
    def create_real_datetime(self) -> datetime:
        return datetime.fromtimestamp(self.create_real_time)

    @property
    def create_simulator_datetime(self) -> datetime:
        return datetime.fromtimestamp(self.create_simulator_time)


class RobotResp(BaseModel):
    robot_id: str = Field(description='智能体ID')
    session_id: int = Field(description='会话上下文ID')
    create_real_time: float = Field(default_factory=time.time, description='事件创建实际时间')
    create_simulator_time: float = Field(description='行为在模拟器中创建的时间')
    action: RobotAction = Field(description='行为内容信息')


class ActItemUpdate(BaseModel):
    actitem_id: str = Field(description='item ID')
    state: dict = Field(description='物品属性状态')


class ReactLoop(BaseModel):
    robot_id: str = Field(description='智能体ID')
    robot_event: RobotEvent = Field(description='触发事件')
    robot_resp: RobotResp = Field(description='智能体行为')
    memory_info: MemoryInfo = Field(description='记忆情况')
    actitem_update: ActItemUpdate | None = Field(default=None, description='涉及的物品')
    feedback: str = Field(default='', description='环境反馈')
