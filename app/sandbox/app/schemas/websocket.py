from datetime import datetime
from zoneinfo import ZoneInfo

from pydantic import BaseModel, Field

from app.schemas.common import ActItemId, NullModel, SandboxId
from app.schemas.state import Agent, Player


class WsStateQuery(SandboxId):
    pass


class Inspect(BaseModel):
    alive: bool = Field(default=True, description='是否存活')
    observation: str = Field(default='', description='环境观察')
    memory: str = Field(default='', description='唤起记忆')
    thought: str = Field(default='', description='内部思考')
    action: str = Field(default='', description='角色行为')
    feedback: str = Field(default='', description='环境反馈')
    chang: str = Field(default='', description='智能体改变')
    display: str = Field(default='', description='画面气泡显示')

    def to_desc(self) -> str:
        string = ''
        if self.observation:
            string += f'observation: {self.observation}\n'
        if self.memory:
            string += f'memory: {self.memory}\n'
        if self.thought:
            string += f'thought: {self.thought}\n'
        if self.action:
            string += f'action: {self.action}\n'
        if self.feedback:
            string += f'feedback: {self.feedback}\n'
        if self.chang:
            string += f'chang: {self.chang}\n'
        return string


class PlayerWithInspect(Player):
    inspect: Inspect = Field(Inspect(), description='角色内部状态')


class AgentWithInspect(Agent):
    inspect: Inspect = Field(Inspect(), description='角色内部状态')


class ActItemInspect(ActItemId):
    state: dict = Field(description='物品属性状态')


class ConvInspect(BaseModel):
    agent_id: str = Field(description='智能体ID')
    content: str = Field(description='会话内容')


class StateFrameBody(BaseModel):
    player: Player | NullModel = Field(NullModel(), description='玩家状态变更')


class StateFrameUpdate(BaseModel):
    session_id: str = Field(description='上下文ID')
    event_id: str = Field(description='事件ID')
    simulator_time: float = Field(description='发生时间')
    player: PlayerWithInspect | NullModel = Field(default=NullModel(), description='玩家状态变更')
    agent: AgentWithInspect | NullModel = Field(default=NullModel(), description='智能体状态变更')
    actitem: ActItemInspect | NullModel = Field(default=NullModel(), description='物品状态变更')
    conv: ConvInspect | NullModel = Field(default=NullModel(), description='会话信息')

    @property
    def simulator_time_string(self) -> str:
        return datetime.fromtimestamp(self.simulator_time, tz=ZoneInfo("Asia/Shanghai")).strftime('%Y-%m-%d %H:%M:%S')


class StateFrameStop(BaseModel):
    status: str = Field(default='finished', description='停止标志')
