from typing import List

from pydantic import BaseModel, Field, field_validator

from app.database.mysql.repos.character import CharacterModel
from app.database.mysql.repos.chatconv import _ChatConvModel, ChatConvModel
from app.exceptions.exceptions import ParameterInvalidErr
from app.schemas.common import CharacterId, ChatConvId, ChatMessage, PageQuery, PageResult, SandboxId, SpriteId
from app.schemas.const import CharacterType
from app.schemas.response import BaseResponse
from app.schemas.state import Position
from app.simulator import Direction, LlmClient


class CharacterAddAgentBody(SandboxId, SpriteId):
    character_name: str = Field(description='智能体名称', max_length=128)
    description: str = Field(description='角色描述', min_length=1)
    memory: str = Field(default='', description='记忆描述', min_length=1)
    pos: Position = Field(description='初始位置', min_length=2, max_length=2)
    direction: Direction = Field(default_factory=Direction.random, description='对象朝向')
    llm: LlmClient | None = Field(default=None, description='模型配置')
    attrs: dict = Field(default_factory=dict, description='初始化属性')


class CharacterUpdateAgentBody(CharacterId):
    character_name: str | None = Field(default=None, description='智能体名称', max_length=128)
    description: str | None = Field(default=None, description='角色描述', max_length=8192)
    pos: Position | None = Field(default=None, description='初始位置', min_length=2, max_length=2)
    direction: Direction | None = Field(default=None, description='对象朝向')
    memory: str | None = Field(default=None, description='记忆描述', min_length=1)
    attrs: dict | None = Field(default=None, description='初始化属性')
    llm: LlmClient | None = Field(default=None, description='模型配置')


class CharacterAddPlayerBody(SandboxId, SpriteId):
    character_name: str = Field(description='玩家名称', max_length=128)
    pos: Position = Field(description='初始位置', min_length=2, max_length=2)
    direction: Direction | None = Field(default=None, description='对象朝向')


class CharacterListBody(PageQuery, SandboxId):
    character_type: CharacterType | None = Field(None, description='角色类型')


class CharacterAgentFovBody(CharacterId):
    render: bool = Field(default=False, description='是否渲染成图片')
    pixel: List[int] = Field(default=[256, 256], description='渲染图片像素大小', min_length=2, max_length=2)

    @field_validator('pixel', mode='after')
    def validate_pixel(cls, v):
        if v[0] <= 0 or v[1] <= 0:
            raise ParameterInvalidErr(detail='像素值不能小于等于0')
        return v


class CharacterChatCreateBody(CharacterId):
    chatconv_name: str = Field(description='对话名称', max_length=128)


class CharacterChatGetBody(ChatConvId):
    with_messages: bool = Field(default=True, description='是否返回消息列表')


class ChatConvWithMsgs(_ChatConvModel):
    messages: List[ChatMessage] = Field(description='消息列表')


class CharacterAgentPovResult(BaseModel):
    pos: List[Position] = Field(description='可视化区域点列表')
    image: str = Field(default='', description='PNG 图片 base64 数据')


class CharacterListResult(PageResult):
    data: List[CharacterModel] = Field(description='角色列表数据')


class CharacterChatListQuery(PageQuery, CharacterId):
    with_messages: bool = Field(default=False, description='是否返回消息列表')


class CharacterChatListResult(PageResult):
    data: List[ChatConvWithMsgs] = Field(description='列表信息')


class CharacterChatQueryBody(ChatConvId):
    query: str = Field(description='提问问题')
    stream: bool = Field(default=False, description='是否流式输出')


class CharacterChatQueryResponse(BaseResponse):
    data: ChatMessage = Field(description='回复消息')


class CharacterListResponse(BaseResponse):
    data: CharacterListResult = Field(description='列表查询结果')


class CharacterChatListResponse(BaseResponse):
    data: CharacterChatListResult = Field(description='对话列表')


class CharacterResponse(BaseResponse):
    data: CharacterModel = Field(description='角色信息')


class CharacterAgentPovResponse(BaseResponse):
    data: CharacterAgentPovResult = Field(description='视野范围数据')


class CharacterChatCreateResponse(BaseResponse):
    data: ChatConvModel = Field(description='对话信息')


class CharacterChatConvGetResponse(BaseResponse):
    data: ChatConvWithMsgs = Field(description='对话明细信息')
