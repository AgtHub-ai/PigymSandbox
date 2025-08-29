from fastapi import APIRouter, Body, Depends
from fastapi import Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.mysql.conn import get_async_session
from app.database.obs import ObsClient
from app.schemas.admin import ObsUploadQuery, ObsUploadResponse, RuntimeListResponse
from app.schemas.response import StatusResponse
from app.services.actitem import ActItemService
from app.services.character import CharacterService
from app.services.install import InstallService
from app.services.material import MaterialService
from app.services.profile import ProfileService
from app.services.sandbox import SandboxService
from app.simulator import LlmClient
from app.utils.logger import get_logger
from app.utils.runtime import Runtime

logger = get_logger()
router = APIRouter(tags=['Admin'])


@router.post('/admin/cos/upload', summary='获取COS临时上传url')
async def get_common_cos_upload(
        body: ObsUploadQuery = Body(description='获取参数'),
        obs: ObsClient = Depends(ObsClient.from_depend),
) -> ObsUploadResponse:
    """获取临时上传签名连接"""
    data = await obs.get_upload_presigned_url(path=body.path)
    return ObsUploadResponse(data=data)


@router.get('/admin/runtime/list', summary='查看当前所有 runtime 信息')
async def get_runtime_list(
) -> RuntimeListResponse:
    """查看当前正在运行的 runtime """
    return RuntimeListResponse(data=await Runtime.all_running())


@router.post('/admin/llm/test', summary='模型配置测试')
async def llm_test(
        body: LlmClient = Body(deprecated='模型配置')
) -> StatusResponse:
    is_success, _ = await body.test('你好')
    if is_success:
        return StatusResponse.from_success()
    else:
        return StatusResponse.from_fail(error='模型配置错误')


@router.post('/admin/install_demo', summary='安装官方demo')
async def install_demo(
        obs: ObsClient = Depends(ObsClient.from_depend),
        asess: AsyncSession = Depends(get_async_session),
):
    profile_service = ProfileService(obs=obs, asess=asess)
    sandbox_service = SandboxService(asess=asess, profile_service=profile_service)
    material_service = MaterialService(asess=asess, obs=obs)
    character_service = CharacterService(asess=asess, sandbox_service=sandbox_service,
                                         material_service=material_service)
    actitem_service = ActItemService(asess=asess, sandbox_service=sandbox_service, character_service=character_service)

    result = await InstallService(
        obs=obs,
        asess=asess,
        profile_service=profile_service,
        sandbox_service=sandbox_service,
        actitem_service=actitem_service,
        character_service=character_service,
        material_service=material_service
    ).install_demo()
    return Response(result)
