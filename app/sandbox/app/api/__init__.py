from .actitem import router as actitem_router
from .admin import router as admin_router
from .character import router as character_router
from .helper import router as helper_router
from .material import router as material_router
from .report import router as report_router
from .sandbox import router as sandbox_router
from .websocket import router as websocket_router
from .profile import router as profile_router

http_routers = [
    profile_router,
    sandbox_router,
    report_router,
    material_router,
    character_router,
    actitem_router,
    admin_router,
    helper_router,
]
ws_routers = [websocket_router]
