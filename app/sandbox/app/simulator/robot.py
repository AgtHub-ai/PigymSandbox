import asyncio
import json
import random
import traceback
from asyncio import Event, Queue
from collections import defaultdict
from functools import cached_property
from functools import singledispatchmethod
from itertools import chain
from typing import Any, AsyncIterator, Dict, List, TYPE_CHECKING

import numpy as np
from langchain_community.callbacks import get_openai_callback
from langchain_core.messages import AIMessage, AIMessageChunk, BaseMessage, HumanMessage, SystemMessage
from langchain_core.output_parsers import PydanticToolsParser
from langchain_openai import ChatOpenAI
from loguru._logger import Logger
from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator, PrivateAttr

from app.config import config
from app.schemas.state import Index, Position
from app.simulator.component import GridVisualPerceptron, LangfuseTrace, LlmClient, PathFinder
from app.simulator.memory import Memory, MemoryAlteration, MemoryInfo, MemorySearchResult
from app.simulator.react import (
    ActionHandler, ActiveItemAction, ConvAction, ConvEvent, ErrorAction, FinishAction,
    MoveAction, NavigationAction, NavigationEvent, RobotAction, RobotResp, StartEvent, TextEvent, WaitEvent,
)
from app.simulator.react import RobotEvent
from app.simulator.schema import Direction
from app.simulator.schema import TokenUsage
from app.simulator.timer import Timer
from app.utils.logger import get_logger

if TYPE_CHECKING:
    from app.simulator.world import World
else:
    World = Any


class RobotBase(BaseModel):
    model_config = ConfigDict(arbitrary_types_allowed=True)


class Robot(RobotBase, GridVisualPerceptron, PathFinder):
    # 持久化属性
    robot_id: str = Field(description='智能体ID')
    name: str = Field(description='智能体名称')
    description: str = Field(description='智能体描述')
    enable: bool = Field(default=True, description='是否启用')
    queue: Queue[RobotEvent] | List[RobotEvent] = Field(default_factory=Queue, description='处理事件队列')
    handling: RobotEvent | None = Field(default=None, description='当前处理中的事件')
    pos: Position = Field(description='当前所xy在位置')
    attrs: Dict[str, Any] = Field(default_factory=dict, description='机器人属性')
    direction: Direction = Field(description='对象朝向')
    v_breadth: int = Field(default=50, description='视野广度', gt=1)
    v_depth: int = Field(default=17, description='视野深度', gt=1)
    s_distance: int = Field(default=10, description='声音传播范围')
    event_his_len: int = Field(default=10, description='最近多少连续事件')
    mem_threshold: float = Field(default=0.3, description='记忆查询阈值', ge=0, le=1)
    mem_includes: str = Field(default='', description='记忆偏好')
    visited_pos: List[List[Position]] = Field(default_factory=list, description='保留视野记录')
    visited_len: int = Field(default=5, description='保留 n 步视野')
    llm_client: LlmClient = Field(description='大模型客户端配置')
    langfuse: LangfuseTrace = Field(default_factory=LangfuseTrace, description='langfuse配置')

    # 运行时属性
    _world: World | None = PrivateAttr(default=None)
    _timer: Timer | None = PrivateAttr(default=None)
    _pause_flag: bool = PrivateAttr(default=False)
    _exit_event: Event | None = PrivateAttr(default=None)
    _visible_pos_ls: List[Position] | None = PrivateAttr(default=None)
    _mem_alters: List[MemoryAlteration] = PrivateAttr(default_factory=list)
    _mem_search_result: List[MemorySearchResult] = PrivateAttr(default_factory=list)

    def __eq__(self, other: Any) -> bool:
        if isinstance(other, Robot):
            return self.robot_id == other.robot_id
        return False

    @field_validator('queue', mode='before')
    def validate_queue(cls, v):
        if isinstance(v, list):
            q = Queue()
            for i in v:
                q.put_nowait(RobotEvent.model_validate(i))
            return q
        return v

    @field_serializer('queue')
    def serialize_queue(self, v: Queue):
        return list(v._queue)

    @field_validator('robot_id', mode='before')
    def robot_id_str(cls, v):
        return str(v)

    @cached_property
    def logger(self) -> Logger:
        return get_logger(f'{self.robot_id}-{self.name}')

    @cached_property
    def mem(self) -> Memory:
        return Memory(
            agent_id=self.robot_id,
            api_key=config.get('mem0.api_key'),
            score=self.mem_threshold,
            includes=self.mem_includes,
        )

    @cached_property
    def llm(self) -> ChatOpenAI:
        return self.llm_client.llm

    @property
    def x(self) -> int:
        return self.pos[0]

    @property
    def y(self) -> int:
        return self.pos[1]

    @property
    def timer(self) -> Timer:
        return self._timer

    @property
    def index(self) -> Index:
        return self.pos[1], self.pos[0]

    @property
    def pos_with_area_desc(self) -> str:
        area = self.world.map.sub_area_desc(center=self.index, scope=1, with_collisions=True)
        return f'{self.pos}: {area[self.index]}'

    @property
    def world(self) -> 'World':
        return self._world

    @property
    def is_running(self) -> bool:
        return self._exit_event is not None

    @property
    def is_alive(self) -> bool:
        if self.handling is not None:
            return True

        if not self.queue.empty():
            return True

        return False

    @property
    def visible_pos_ls(self) -> List[Position]:
        if self._visible_pos_ls is None:
            result = self.get_visual_grid(
                width=self.world.map.width,
                heigh=self.world.map.height,
                pos=self.pos,
                visited=[],
                obstacles=self.world.map.obstacle.sparse_pos_ls(),
                breadth=self.v_breadth,
                depth=self.v_depth,
                direction=self.direction,
            )
            indices = np.where(result.T == 1)
            pos_ls = [(int(x), int(y)) for x, y in zip(indices[0], indices[1])]
            self._visible_pos_ls = pos_ls
        return self._visible_pos_ls

    def bind_world(self, world: 'World'):
        self._world = world
        self._timer = world.timer
        world.add_robot(self)

    def clear_cache(self):
        self._visible_pos_ls = None
        self.handling = None
        self._mem_alters = []
        self._mem_search_result = []

    async def push_event(self, event: RobotEvent):
        self.logger.info(f'received at simulator time {self.timer.current_datetime}\n{event.pretty_json()}')
        await self.queue.put(event)

    async def trigger(self, content: str = None):
        await self.push_event(
            RobotEvent(
                robot_id=self.robot_id,
                create_simulator_time=self.timer.current,
                event=StartEvent(content=content or '开始你的任务')
            )
        )

    async def pause(self):
        if self.is_running is False:
            self.logger.info('robot not running')
            return

        self._pause_flag = True
        self.logger.info('receive pause flag')
        self.logger.info(f'waiting for handling event finished\n{self.handling}')

        await self._exit_event.wait()
        self.logger.info('paused and exit')
        self._exit_event = None

    async def run(self):
        if self.enable is False:
            self.logger.info('disabled status')
            return

        if self.is_running is True:
            self.logger.warning('already running')
            return

        self.logger.info('start running')
        self._pause_flag = False
        self._exit_event = Event()

        while True:
            try:
                robot_event = await asyncio.wait_for(self.queue.get(), timeout=1)
                await self.handle(robot_event)
                self.queue.task_done()
            except asyncio.TimeoutError:
                pass
            except Exception as e:
                self.logger.error(e)
                self.logger.error('\n' + ''.join(traceback.format_tb(e.__traceback__)))
                self._pause_flag = True
            finally:
                self.handling = None

            if self._pause_flag is True:
                self._exit_event.set()
                break

    async def handle(self, robot_event: RobotEvent):
        self.clear_cache()

        self.logger.info(f'process at simulator time {self.timer.current_datetime}\n{robot_event.pretty_json()}')
        action = await self.process(robot_event)
        await action.robot_update(robot=self)
        self.logger.info(f'finished process event_id: {robot_event.event.event_id}\n{action.model_dump_json(indent=2)}')

        robot_resp = RobotResp(
            robot_id=self.robot_id,
            session_id=robot_event.session_id,
            action=action,
            create_simulator_time=self.timer.current,
        )

        memory_info = MemoryInfo(
            alter=self._mem_alters,
            search=self._mem_search_result,
        )

        # 获取环境响应
        event = await self.world.receive(robot_event, robot_resp, memory_info)

        # 如果连续两次是 finish action 则新开 session
        if isinstance(event, FinishAction) and isinstance(robot_event.event, FinishAction):
            session_id = RobotEvent.new_session_id()
        else:
            session_id = robot_event.session_id

        # 推送新事件，并保证一定有事件在队列
        if action.is_send_feedback_to_robot():
            new_robot_event = RobotEvent(
                robot_id=self.robot_id,
                session_id=session_id,
                create_simulator_time=self.timer.current,
                event=event
            )
            await self.push_event(new_robot_event)

        if self.queue.empty():
            new_robot_event = RobotEvent(
                session_id=session_id,
                robot_id=self.robot_id,
                create_simulator_time=self.timer.current,
                event=TextEvent(content=event.content)
            )
            await self.push_event(new_robot_event)

        # 保存事件记忆
        if isinstance(event, NavigationEvent) and isinstance(robot_event.event, NavigationEvent):
            self.logger.info('ignore memory save')
        else:
            await self.mem.add_react(robot_event=robot_event, robot_resp=robot_resp)

        self.clear_cache()

    async def process(self, robot_event: RobotEvent) -> RobotAction:
        self.handling = robot_event

        try:
            action = await self.process_event(robot_event.event)

        except Exception as e:
            self.logger.error(e)
            self.logger.info(traceback.format_exc())
            action = ErrorAction(content=str(e), thought='')

        self.visited_pos.append(self.visible_pos_ls)
        self.visited_pos = self.visited_pos[-self.visited_len:]
        return action

    @singledispatchmethod
    async def process_event(self, event_data: Any) -> RobotAction:
        self.logger.info(f'not match event: {event_data}')
        await asyncio.sleep(random.randint(1, 3))
        direction = random.choice(['up', 'down', 'left', 'right'])
        return MoveAction(thought='随机选择移动', direction=direction)

    @process_event.register
    async def _(self, e: StartEvent) -> RobotAction:
        msgs = await self.get_prompt_message(content=e.content)
        action = await self.step(tls=await self.get_tools(), msgs=msgs)
        return action

    @process_event.register
    async def _(self, event_data: WaitEvent) -> RobotAction:
        await asyncio.sleep(event_data.seconds)
        return FinishAction(content=f'已经等待{event_data.seconds}秒', thought='等待唤起')

    @process_event.register
    async def _(self, e: TextEvent) -> RobotAction:
        msgs = await self.get_prompt_message(content=e.content)
        action = await self.step(tls=await self.get_tools(), msgs=msgs)
        return action

    @process_event.register
    async def _(self, e: ConvEvent) -> RobotAction:
        msgs = await self.get_prompt_message(content=e.content)
        action = await self.step(tls=[ConvAction, FinishAction], msgs=msgs)
        return action

    @process_event.register
    async def _(self, event_data: NavigationEvent) -> RobotAction:
        await asyncio.sleep(random.random() * random.randint(1, 1))
        return NavigationAction(target_pos=event_data.target_pos, thought='')

    async def step(self, tls: List[BaseModel], msgs: List[BaseMessage]) -> RobotAction:
        with get_openai_callback() as cb:
            llm = self.llm.bind_tools(tools=tls, tool_choice='required')
            result = await llm.ainvoke(msgs, config={"callbacks": [self.langfuse.langfuse_callback_handler()]})
            usage = TokenUsage.from_langchain_callback(model_name=self.llm.model_name, cb=cb)

        try:
            all_tools = [x for x in ActionHandler.__subclasses__() if x not in [ActiveItemAction]]
            action = PydanticToolsParser(tools=all_tools, first_tool_only=True).invoke(result)
        except Exception as _:
            if len(tool_calls := result.additional_kwargs['tool_calls']) > 0:
                function = tool_calls[0]['function']
                action = ActiveItemAction(
                    name=function['name'],
                    thought=json.loads(function['arguments']).get('thought', f'调用 {function["name"]} 物品'),
                    arguments=json.loads(function['arguments']),
                )
            else:
                action = ErrorAction(content='工具调用失败', thought='')

        self.logger.info(f'Token Usage:\n{usage.model_dump_json(indent=2)}')
        self.logger.info(f'Action: \n{action.model_dump_json(indent=2)}')
        return action

    async def get_tools(self, filters: List[RobotAction] = None) -> List[BaseModel]:
        filters = filters or []
        robot_tools = [x for x in ActionHandler.__subclasses__() if x.is_use_for_llm_tool(self) and x not in filters]
        actitem_tools = self.world.get_available_actitem_tools(robot=self)
        return robot_tools + actitem_tools

    def get_visible_info(self) -> Dict[str, List[Position]]:
        pos2desc = self.world.map.fill_pos_with_area_desc(pos_ls=self.visible_pos_ls)
        desc2posls = defaultdict(list)
        for k, v in pos2desc.items():
            desc2posls[v].append(k)
        return dict(desc2posls)

    def get_visible_bitmap(self, show: bool = False, pixel: List[int] = None) -> str:
        image_base64 = self.get_bitmap(
            arr=self.world.map.compress_area_desc,
            pos=self.pos,
            visited=list(set(chain(*self.visited_pos))),
            obstacles=self.world.map.obstacle.sparse_pos_ls(),
            breadth=self.v_breadth,
            depth=self.v_depth,
            direction=self.direction,
            robots=self.get_nearby_robots(),
            show=show,
            pixel=pixel,
        )
        return image_base64

    def get_nearby_robots(self) -> List['Robot']:
        return self.world.get_nearby_robot(robot=self)

    def get_nearby_items(self) -> List[str]:
        return self.world.get_nearby_actitems(robot=self)

    async def get_event_history(self) -> List[str]:
        session_id = self.handling.session_id
        react_ls = await self.mem.get_react(session_id=session_id, n=self.event_his_len)
        his = []
        for data in react_ls:
            robot_resp: RobotResp = data['robot_resp']
            robot_event: RobotEvent = data['robot_event']
            his.append(f'time: {robot_event.create_simulator_datetime.strftime('%Y-%m-%d %H:%M:%S')}')
            if robot_event.event.content:
                his.append(f'observation: {robot_event.event.content}')
            if robot_resp.action.thought:
                his.append(f'thought: {robot_resp.action.thought}')
            if robot_resp.action.action_desc():
                his.append(f'action: {robot_resp.action.action_desc()}')
            his.append('\n')
        return his

    async def get_prompt_message(self, content: str = '') -> List[BaseMessage]:
        #         human_prompt = f"""
        # # Position
        # 你当前的位置在：{self.pos_with_area_desc}，视野方向：{self.direction}
        #
        # # Nearby Area
        # {'\n'.join([f'{x}: {y}' for x, y in self.get_visible_info().items()]) or '暂无'}
        #
        # # Nearby Robots
        # {'\n'.join([f'{x.pos}: Robot(name={x.name})' for x in self.get_nearby_robots()]) or '暂无'}
        #
        # # Event
        # {content}
        #
        # # Event History
        # {'\n'.join(self.get_event_history())}
        # """

        # self._mem_alters = await self.mem.add(
        #     messages=[HumanMessage(human_prompt)],
        #     create_at=self.timer.current
        # )
        #
        # self._mem_search_result = await self.mem.search(
        #     query=self.handling.event.model_dump_json(exclude=['type']),
        #     threshold=self.mem_threshold
        # )

        # search_strings = '\n'.join([x.memory for x in self._mem_search_result])
        # human_prompt += f'\n# Memory Search Result\n{search_strings}'
        # human_msg = HumanMessage(human_prompt)

        nearby_items = '\n'.join(self.get_nearby_items())
        his = await self.get_event_history()

        event_strings = (
            f'# Status\n'
            f'{json.dumps(self.attrs, ensure_ascii=False, indent=2)}\n\n'
            f'# Nearby Items\n'
            f'{nearby_items}\n\n'
            f'# History\n'
            f'{'\n'.join(his)}\n\n'
            f'# Event\n'
            f'{content}\n'
        )

        human_msg = HumanMessage(
            content=[
                {
                    'type': 'text',
                    'text': f'你当前的看到的环境地图信息，当前的位置在：{self.pos_with_area_desc}'
                },
                {
                    'type': 'image_url',
                    'image_url': {'url': f'data:image/png;base64,{self.get_visible_bitmap()}'}
                },
                {
                    'type': 'text',
                    'text': event_strings
                }
            ]
        )

        sys_msg = SystemMessage(f'# Name\n你的名字叫：{self.name}\n\n' + self.description)

        msgs = [sys_msg, human_msg]

        self.pretty_log(msgs)
        return msgs

    def pretty_log(self, msgs: List[BaseMessage]):
        strings = []
        for msg in msgs:
            strings.append(f'<{msg.__class__.__name__}>')
            if isinstance(msg.content, str):
                strings.append(msg.content)
            elif isinstance(msg.content, list):
                for c in msg.content:
                    strings.append(c.get('text', '(非 text 内容忽略...)'))
        self.logger.info('\n' + '\n\n'.join(strings))

    async def chat(
            self,
            messages: List[BaseMessage],
            stream: bool = False
    ) -> AIMessage | AsyncIterator[AIMessageChunk]:
        self.logger.info(messages)
        cfg = {"callbacks": [self.langfuse.langfuse_callback_handler()]}
        if not stream:
            return await self.llm.ainvoke(input=(await self.get_prompt_message()) + messages, config=cfg)
        else:
            return self.llm.astream(input=(await self.get_prompt_message()) + messages, config=cfg)
