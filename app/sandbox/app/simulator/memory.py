from typing import Any, Counter, Dict, List, Literal, TYPE_CHECKING

from langchain_core.messages import AIMessage, BaseMessage, HumanMessage
from mem0 import AsyncMemoryClient
from pydantic import BaseModel, Field, model_validator, PrivateAttr
from loguru._logger import Logger

from app.schemas.common import ListAdapter

from app.utils.logger import get_logger

if TYPE_CHECKING:
    from app.simulator.react import RobotResp, RobotEvent, EventContent
else:
    RobotResp, RobotEvent, EventContent = Any, Any, Any


class MemoryAlteration(BaseModel, ListAdapter):
    memory_id: str = Field(description='memory ID', alias='id')
    event: Literal['ADD', 'UPDATE', 'DELETE'] = Field(description='修改类型')
    memory: str = Field(description='记忆内容')
    previous_memory: str = Field(default='', description='更新记忆的原来的记忆')

    @model_validator(mode='before')
    def memory_id_compatibility(cls, v):
        if isinstance(v, dict):
            if 'id' not in v:
                v['id'] = v.get('memory_id')
        return v


class MemorySearchResult(BaseModel, ListAdapter):
    memory_id: str = Field(description='memory ID', alias='id')
    memory: str = Field(description='记忆内容')
    agent_id: str = Field(description='agent ID')
    score: float = Field(description='匹配度')

    @model_validator(mode='before')
    def memory_id_compatibility(cls, v):
        if isinstance(v, dict):
            if 'id' not in v:
                v['id'] = v.get('memory_id')
        return v


class MemoryInfo(BaseModel):
    alter: List[MemoryAlteration] = Field(default_factory=list, description='变更情况')
    search: List[MemorySearchResult] = Field(default_factory=list, description='查询情况')

    def alter_to_string(self) -> str:
        string = ''
        if len(self.alter) > 0:
            for a in self.alter:
                string += f'{a.event}: {a.memory}\n'
        return string

    def search_to_string(self) -> str:
        string = ''
        if len(self.search) > 0:
            for s in self.search:
                string += f'{s.memory}\n'
        return string


class Memory(BaseModel):
    data: Dict[str, list] = Field(default_factory=dict, description='记忆数据')

    async def add_react(self, robot_event: RobotEvent, robot_resp: RobotResp):
        session_id = robot_event.session_id
        if session_id not in self.data:
            self.data[session_id] = []

        self.data[session_id].append(
            {
                'robot_event': robot_event,
                'robot_resp': robot_resp,
            }
        )

    async def get_react(self, session_id: int, n: int) -> List[dict]:
        return self.data.get(session_id, [])[-n:]


class Mem0Memory(Memory):
    agent_id: str = Field(description='智能体ID')
    api_key: str = Field(description='mem0 api_key')
    includes: str = Field(default='', description='记忆偏好')

    _client: AsyncMemoryClient = PrivateAttr(default=None)
    _logger: Logger | None = PrivateAttr(default=None)

    @property
    def client(self) -> AsyncMemoryClient:
        if self._client is None:
            self._client = AsyncMemoryClient(api_key=self.api_key)
        return self._client

    @property
    def logger(self) -> Logger:
        if self._logger is None:
            self._logger = get_logger(f'{self.agent_id}-memory')
        return self._logger

    async def add(self, messages: List[BaseMessage], create_at: float) -> List[MemoryAlteration]:
        msgs = []
        for msg in messages:
            if isinstance(msg, HumanMessage):
                msgs.append({'role': 'user', 'content': msg.content})
            if isinstance(msg, AIMessage):
                msgs.append({'role': 'assistant', 'content': msg.content})

        result = await self.client.add(
            messages=msgs,
            agent_id=self.agent_id,
            version="v2",
            includes=self.includes or None,
            output_format='v1.1',
            infer=True,
            timestamp=int(create_at)
        )

        alters = MemoryAlteration.validate_list(result['results'])
        self.logger.info(f'alter count: {dict(Counter([x.event for x in alters]))}')
        return alters

    async def search(self, query: str, threshold: float) -> List[MemorySearchResult]:
        filters = {'agent_id': self.agent_id}
        result = await self.client.search(
            query=query,
            filters=filters,
            version="v2",
            threshold=threshold
        )

        search_results = MemorySearchResult.validate_list(result)
        self.logger.info(f'search result count: {len(search_results)}')
        return search_results

    async def delete_all(self):
        await self.client.delete_all(agent_id=self.agent_id)
