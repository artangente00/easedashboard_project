from fastapi import APIRouter
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.core.database import async_session_factory

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check():
    """Basic health check — verifies DB connectivity.

    Returns 503 on DB failure so the ALB liveness probe correctly marks
    the task unhealthy and stops routing traffic to it. Pre-fix this
    returned 200 with ``status: "degraded"``, which kept dead tasks in
    service rotation (audit F-208 / 2026-05-06 #23).
    """
    try:
        async with async_session_factory() as session:
            await session.execute(text("SELECT 1"))
        return {"status": "healthy", "database": "connected"}
    except Exception:
        return JSONResponse(
            status_code=503,
            content={"status": "degraded", "database": "unreachable"},
        )
