from typing import List

from pydantic import Field

from app.database.mysql.repos.actitem import ActItemModel
from app.schemas.common import ActItemId, NullModel, PageQuery, PageResult, SandboxId
from app.schemas.const import ItemRunType
from app.schemas.response import BaseResponse
from app.schemas.state import Position
from app.simulator import LlmClient


class ActItemCreateBody(SandboxId):
    region: List[Position] = Field(description='可用区域')
    item_name: str = Field(description='名称', max_length=128)
    description: str = Field(description='物品交互作用描述')
    init_state: dict = Field(default_factory=dict, description='物品初始属性状态')
    permitted: List[str] = Field(default_factory=list, description='仅修改交互对象的属性')
    irtype: ItemRunType = Field(description='物品运行逻辑类型')
    rules: str = Field(description='物品处理逻辑描述或 python 代码')
    llm: LlmClient | None = Field(default=None, description='模型配置')


class ActItemUpdateBody(SandboxId, ActItemId):
    region: List[Position] | None = Field(default=None, description='可用区域')
    item_name: str | None = Field(default=None, description='名称', max_length=128)
    enable: bool | None = Field(default=None, description='是否启用')
    description: str | None = Field(default=None, description='功能描述')
    init_state: dict | None = Field(default=None, description='物品初始属性状态')
    irtype: ItemRunType | None = Field(default=None, description='物品运行逻辑类型')
    permitted: List[str] | None = Field(default=None, description='仅修改交互对象的属性')
    rules: str | None = Field(default=None, description='物品处理逻辑描述')
    llm: LlmClient | NullModel = Field(default=NullModel(), description='模型配置')


class ActItemListBody(PageQuery, SandboxId):
    pass


class ActItemListResult(PageResult):
    data: List[ActItemModel] = Field(description='物品列表数据')


class ActItemListResponse(BaseResponse):
    data: ActItemListResult = Field(description='列表查询结果')


class ActItemResponse(BaseResponse):
    data: ActItemModel = Field(description='创建信息')


class ActItemOptionalAttrsResponse(BaseResponse):
    data: List[str] = Field(description='属性名称列表')
