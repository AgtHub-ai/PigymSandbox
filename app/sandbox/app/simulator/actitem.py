import copy
import json
from abc import ABC, abstractmethod
from functools import cached_property
from typing import Any, ClassVar, List, Literal, TYPE_CHECKING

from langchain_core.prompts import PromptTemplate
from langchain_core.utils.function_calling import convert_to_openai_function
from langchain_experimental.utilities import PythonREPL
from loguru._logger import Logger
from pydantic import BaseModel, Field

from app.schemas.state import Position
from app.simulator.component import LangfuseTrace, LlmClient
from app.simulator.schema import ItemResponse
from app.utils.logger import get_logger
from app.utils.snowflake import get_uuid

if TYPE_CHECKING:
    from app.simulator import Robot
else:
    Robot = Any


class BaseActiveItem(BaseModel, ABC):
    actitem_id: str = Field(default_factory=lambda x: str(get_uuid()), description='item ID')
    irtype: str = Field(description='逻辑运行类型')
    region: List[Position] = Field(description='允许范围')
    name: str = Field(description='物品名称')
    description: str = Field(description='物品交互作用描述')
    state: dict = Field(default_factory=dict, description='物品属性状态')
    permitted: List[str] = Field(default_factory=list, description='仅允许修改的属性')
    rules: str = Field(description='物品处理逻辑')

    def __eq__(self, other: Any) -> bool:
        if isinstance(other, BaseActiveItem):
            return self.actitem_id == other.actitem_id
        return False

    @abstractmethod
    def as_llm_tool(self) -> dict:
        ...

    @abstractmethod
    async def update(self, robot: Robot, arguments: dict) -> str:
        ...

    @cached_property
    def logger(self) -> Logger:
        return get_logger(f'Item-{self.irtype}-{self.name}')

    def state_copy(self) -> dict:
        return copy.deepcopy(self.state)

    def get_edite_attrs(self, robot: Robot) -> dict:
        return {k: v for k, v in robot.attrs.items() if len(self.permitted) == 0 or k in self.permitted}


class TextActiveItem(BaseActiveItem):
    irtype: Literal['text'] = Field(default='text', description='逻辑运行类型')
    llm_client: LlmClient = Field(description='大模型客户端配置')
    langfuse: LangfuseTrace = Field(default_factory=LangfuseTrace, description='langfuse配置')

    PROMPT: ClassVar[str] = """
    # Role
    你在一个游戏中扮演一个 {name} 的物品，当有其他实体使用你的时候你要负责对实体的属性进行修改，并返回相关的描述
    这个物品作用：{description}
    
    # Rules
    {rules}

    # Item State
    物品当前自身的状态
    {state}
    
    # Entity Attrs
    当前实体 attrs 属性
    {attrs}
    
    # Entity Query
    {query}
    """

    @cached_property
    def prompt_template(self) -> PromptTemplate:
        lines = self.PROMPT.splitlines()
        stripped_lines = [line.lstrip() for line in lines]
        format_string = '\n'.join(stripped_lines)
        return PromptTemplate.from_template(format_string)

    def as_llm_tool(self) -> dict:
        return {
            "type": "function",
            "function": {
                "name": self.name,
                "description": self.description,
                "parameters": {
                    "properties": {
                        "thought": {
                            "title": "Thought",
                            "description": "推理思考过程",
                            "type": "string"
                        }
                    },
                    "required": [
                        "thought"
                    ],
                    "type": "object"
                }
            }
        }

    async def update(self, robot: Robot, arguments: dict) -> str:
        edit_attrs = self.get_edite_attrs(robot)
        try:
            c = self.prompt_template | self.llm_client.llm.with_structured_output(ItemResponse, method='json_schema')
            result: ItemResponse = await c.ainvoke(
                input={
                    'name': self.name,
                    'state': json.dumps(self.state, ensure_ascii=False, indent=2),
                    'attrs': json.dumps(edit_attrs, ensure_ascii=False, indent=2),
                    'rules': self.rules,
                    'description': self.description,
                    'query': arguments['thought'],
                },
                config={"callbacks": [self.langfuse.langfuse_callback_handler()]}
            )
        except Exception as e:
            self.logger.error(str(e))
            result = ItemResponse.from_error()

        data = result.model_dump()
        self.state |= data['item_state']

        if len(self.permitted) > 0:
            robot.attrs |= data['entity_attrs']
        return result.response


class FunctionActiveItem(BaseActiveItem):
    irtype: Literal['function'] = Field(default='function', description='逻辑运行类型')

    CODE: ClassVar[str] = "{code}\n\nresult = {{'ctx': ctx, 'resp': list(locals().values())[-1]({params})}}"

    def get_raw_tool_call(self) -> dict:
        local_vars = {}
        exec(self.rules, {}, local_vars)
        original_function = list(local_vars.values())[0]
        tool = convert_to_openai_function(original_function)
        del original_function
        return tool

    def as_llm_tool(self) -> dict:
        tool = self.get_raw_tool_call()
        tool['name'] = self.name
        tool['description'] = f'{self.description}\n' + tool['description']

        if 'ctx' in tool['parameters']['properties']:
            del tool['parameters']['properties']['ctx']
            tool['parameters']['required'].remove('ctx')
        return tool

    async def update(self, robot: Robot, arguments: dict) -> str:
        ctx_vars = {'ctx': {'state': self.state_copy(), 'attrs': self.get_edite_attrs(robot)}}
        repl = PythonREPL(_locals=ctx_vars | arguments)

        keys = list(arguments.keys())
        if 'ctx' in self.get_raw_tool_call()['parameters']['properties']:
            keys.append('ctx')

        code = self.CODE.format(code=self.rules, params=', '.join([f'{x}={x}' for x in keys]))
        self.logger.info(code)
        r = repl.run(code)
        result: dict = repl.locals.get('result', None)

        if result is None:
            response = f'物品调用出错：{r}'
        else:
            ctx_state = result['ctx']['state']
            self.state |= ctx_state
            ctx_attrs = result['ctx']['attrs']
            robot.attrs |= {k: v for k, v in ctx_attrs.items() if len(self.permitted) == 0 or k in self.permitted}
            response = result['resp']

        return response


ActiveItem = TextActiveItem | FunctionActiveItem
