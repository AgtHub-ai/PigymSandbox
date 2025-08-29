from itertools import chain
from typing import Any, List, TYPE_CHECKING

from sqlalchemy.ext.asyncio import AsyncSession

from app.config import config
from app.database.mysql.repos.actitem import ActItemModel, ActItemRepo
from app.exceptions.exceptions import ActitemErr
from app.schemas.actitem import ActItemCreateBody, ActItemListBody, ActItemListResult, ActItemUpdateBody
from app.schemas.common import NullModel
from app.schemas.const import ItemRunType, SandboxRunStatus
from app.simulator import LlmClient
from app.utils.logger import get_logger

logger = get_logger('actitem')

if TYPE_CHECKING:
    from app.services.sandbox import SandboxService
    from app.services.character import CharacterService
else:
    SandboxService = Any
    CharacterService = Any


class ActItemService:

    def __init__(
            self,
            asess: AsyncSession = None,
            sandbox_service: SandboxService = None,
            character_service: CharacterService = None,
    ):
        self.asess = asess
        self.actitem_repo = ActItemRepo(asess)
        self.sandbox_service = sandbox_service
        self.character_service = character_service

    async def create_actitem(self, body: ActItemCreateBody) -> ActItemModel:
        sandbox = await self.sandbox_service.fetch_one_sandbox(body.sandbox_id)

        # sandbox已经运行后不能再添加
        if sandbox.running_status in SandboxRunStatus.not_allow_add_actitem():
            raise ActitemErr(detail='沙盒已运行过不能添加物品')

        if await self.actitem_repo.is_exist_item_name(item_name=body.item_name, sandbox_id=body.sandbox_id):
            raise ActitemErr(detail='沙盒已存在相同的物品名称')

        # 判断属性
        exist_attrs = await self.list_optional_attrs(sandbox_id=body.sandbox_id)
        if not set(body.permitted).issubset(set(exist_attrs)):
            raise ActitemErr(detail='不存在智能体属性')

        if body.irtype == ItemRunType.Text:
            if body.llm is not None:
                is_success, err = await body.llm.test('hi')
                if not is_success:
                    raise ActitemErr(detail=f'模型配置错误，{err}')
                else:
                    llm = body.llm
            else:
                if config.get('llm', None) is None:
                    raise ActitemErr(detail='需要配置模型信息')
                else:
                    llm = LlmClient(**config.get('llm'))
        else:
            llm = NullModel()

        actitem = ActItemModel(
            sandbox_id=body.sandbox_id,
            region=body.region,
            enable=True,
            item_name=body.item_name,
            description=body.description,
            llm=llm,
            rules=body.rules,
            init_state=body.init_state,
            permitted=body.permitted,
            irtype=body.irtype,
        )
        await self.actitem_repo.create_by_obj(actitem)
        return actitem

    async def fetch_one_actitem(self, actitem_id: int) -> ActItemModel:
        return await self.actitem_repo.fetch_one(actitem_id)

    async def delete_actitem(self, actitem_id: int):
        actitem = await self.fetch_one_actitem(actitem_id)
        sandbox = await self.sandbox_service.fetch_one_sandbox(actitem.sandbox_id)

        # sandbox已经运行后不能再删除
        if sandbox.running_status in SandboxRunStatus.not_allow_update_actitem():
            raise ActitemErr(detail='当前沙盒状态不允删除物品信息')

        await self.actitem_repo.delete_by_obj(actitem)

    async def update_actitem(self, body: ActItemUpdateBody) -> ActItemModel:
        actitem = await self.fetch_one_actitem(body.actitem_id)
        sandbox = await self.sandbox_service.fetch_one_sandbox(actitem.sandbox_id)

        # sandbox已经运行后不能再删除
        if sandbox.running_status in SandboxRunStatus.not_allow_update_actitem():
            raise ActitemErr(detail='当前沙盒状态不允修改物品信息')

        if body.item_name is not None and body.item_name != actitem.item_name:
            if await self.actitem_repo.is_exist_item_name(item_name=body.item_name, sandbox_id=actitem.sandbox_id):
                raise ActitemErr(detail='沙盒已存在相同的物品名称')
            else:
                actitem.item_name = body.item_name

        irtype = body.irtype or actitem.irtype
        if irtype == ItemRunType.Text:
            if isinstance(body.llm, LlmClient):
                is_success, err = await body.llm.test('hi')
                if not is_success:
                    raise ActitemErr(detail=f'模型配置错误，{err}')

        # 判断属性
        exist_attrs = await self.list_optional_attrs(sandbox_id=body.sandbox_id)
        if not set(body.permitted).issubset(set(exist_attrs)):
            raise ActitemErr(detail='不存在智能体属性')

        actitem.region = body.region or actitem.region
        actitem.item_name = body.item_name or actitem.item_name
        actitem.description = body.description or actitem.description
        actitem.enable = actitem.enable if body.enable is None else body.enable
        actitem.init_state = body.init_state or actitem.init_state
        actitem.permitted = body.permitted or actitem.permitted
        actitem.rules = body.rules or actitem.rules
        actitem.llm = actitem.llm
        actitem.irtype = irtype

        await self.actitem_repo.update_by_obj(actitem)
        return actitem

    async def list_actitems(self, body: ActItemListBody) -> ActItemListResult:
        criterion = [ActItemModel.sandbox_id == body.sandbox_id]

        if body.key:
            criterion.append(ActItemModel.item_name.like(f'%{body.key}%'))

        actitem_ls, total_items, total_pages = await self.actitem_repo.paginate(
            criterion=criterion,
            page=body.page_num,
            limit=body.page_size,
            order=body.order_by,
            order_desc=body.desc
        )

        return ActItemListResult(data=actitem_ls, total_items=total_items, total_pages=total_pages)

    async def fetch_all_by_sandbox_id(self, sandbox_id: int) -> List[ActItemModel]:
        criterion = [ActItemModel.sandbox_id == sandbox_id]
        result = await self.actitem_repo.fetch_all(criterion=criterion)
        return result

    async def list_optional_attrs(self, sandbox_id: int) -> List[str]:
        characters = await self.character_service.fetch_all_by_sandbox_id(sandbox_id)
        return list(set(chain(*[x.init_attrs.keys() for x in characters])))
