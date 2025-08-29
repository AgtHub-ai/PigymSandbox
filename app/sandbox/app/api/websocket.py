import asyncio
import uuid

from fastapi import APIRouter, Body, Depends, Header, Query
from redis.asyncio import Redis
from starlette.websockets import WebSocket, WebSocketDisconnect, WebSocketState

from app.database.mysql.conn import get_async_context_session
from app.database.redis.base import get_async_redis
from app.database.redis.channel import StateRedisChannel
from app.schemas.websocket import WsStateQuery, StateFrameStop, StateFrameUpdate, StateFrameBody
from app.services.sandbox import SandboxService
from app.utils.context import ReqCtxManager
from app.utils.logger import get_logger

logger = get_logger()
router = APIRouter(tags=['ws'])


@router.get("/ws/state", summary='实时状态更新')
async def ws_state(
        query: WsStateQuery = Query(description='连接请求参数'),
        body: StateFrameBody = Body(description='状态数据上传数据')
) -> StateFrameUpdate | StateFrameStop:
    """
    * 这里仅展示相关参数说明，实际以 websocket 协议调用。
    * 例如：`ws://localhost:8000/ws/state`
    * Query 是建立 websocket 连接时候需要的
    * Body 是数据上行的传递到服务器的
    * Response 是数据下行传递到客户端的
    * 当 Response 接收到 `{"status": "finished"}` 时候则代表沙盒运行自动停止
    """
    logger.info(query)
    logger.info(body)
    return StateFrameUpdate(session_id='', event_id='', simulator_time=0)


@router.websocket("/ws/state")
async def ws_state_endpoint(
        ws: WebSocket,
        sandbox_id: int | str = Query(description='沙盒ID'),
        x_request_id: str = Header(uuid.uuid4().hex, description='x-request-id', alias='x-request-id'),
        redis: Redis = Depends(get_async_redis)
):
    await ws.accept()
    sandbox_id = int(sandbox_id)

    with ReqCtxManager(x_request_id=f'{x_request_id}-{sandbox_id}'):
        channel = StateRedisChannel(redis=redis, sandbox_id=sandbox_id)

        async def receive_from_websocket():
            while ws.client_state == WebSocketState.CONNECTED:
                message = await ws.receive_text()
                update = StateFrameBody.model_validate_json(message)

                async with get_async_context_session() as asess:
                    await SandboxService(asess=asess).ws_update_state(sandbox_id=sandbox_id, update=update)

                await channel.publish(message)
            logger.info(f'exit wb receiver')

        async def send_to_websocket():
            async for message in channel.listen():
                if ws.client_state != WebSocketState.CONNECTED:
                    break

                response = StateFrameUpdate.model_validate_json(message)
                await ws.send_text(response.model_dump_json())
            await ws.send_text(StateFrameStop().model_dump_json())
            logger.info(f'exit wb sender')

        try:
            await asyncio.gather(receive_from_websocket(), send_to_websocket())

        except WebSocketDisconnect:
            logger.info("disconnect wb")
