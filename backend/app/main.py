from __future__ import annotations

import asyncio
import logging
import os
from contextlib import asynccontextmanager
from concurrent.futures import ThreadPoolExecutor

import structlog
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from starlette.middleware.gzip import GZipMiddleware

# Limiter lives in its own module so endpoint files can import it without
# a circular import on app.main. Re-exported here for back-compat with
# anyone that still does `from app.main import limiter`.
from app.core.limiter import limiter
from app.api.v1.router import api_router
from app.core.config import settings
from app.middleware.internal_header_guard import InternalHeaderGuard
from app.middleware.logging import RequestLoggingMiddleware
from app.middleware.security import SecurityHeadersMiddleware
from app.middleware.tenant import TenantMiddleware

# Structured logging — JSON output for CloudWatch Logs Insights
structlog.configure(
    processors=[
        structlog.contextvars.merge_contextvars,
        structlog.processors.add_log_level,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        structlog.processors.JSONRenderer(),
    ],
    wrapper_class=structlog.stdlib.BoundLogger,
    logger_factory=structlog.stdlib.LoggerFactory(),
    cache_logger_on_first_use=True,
)
# Also configure stdlib logging to route through structlog
logging.basicConfig(format="%(message)s", level=logging.INFO)
logger = structlog.get_logger("ease")


# ── Sentry init (gated on SENTRY_DSN env var — no-op if unset) ─────────
# Runs at import time so exception instrumentation is installed before any
# request middleware fires. Doesn't fail startup if sentry-sdk isn't
# installed or the DSN is absent — we want this to be a pure add-on.
_sentry_dsn = os.environ.get("SENTRY_DSN")
if _sentry_dsn:
    try:
        import sentry_sdk
        from sentry_sdk.integrations.fastapi import FastApiIntegration
        from sentry_sdk.integrations.starlette import StarletteIntegration
        from sentry_sdk.integrations.sqlalchemy import SqlalchemyIntegration

        sentry_sdk.init(
            dsn=_sentry_dsn,
            environment=os.environ.get("SENTRY_ENV", os.environ.get("APP_ENV", "production")),
            traces_sample_rate=0.1,
            send_default_pii=False,  # never auto-capture request bodies/headers that may hold PII
            integrations=[
                FastApiIntegration(),
                StarletteIntegration(),
                SqlalchemyIntegration(),
            ],
        )
        logger.info("Sentry initialized")
    except Exception as exc:
        logger.error("Sentry init failed (non-fatal): %s", exc)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup/shutdown."""
    logger.info("EASE Dashboard API starting up...")
    # Migrations are run separately via ECS migrate task — not on every deploy
    logger.info("Application startup complete.")
    yield
    logger.info("Application shutting down.")


app = FastAPI(
    title=settings.APP_NAME,
    version="2.0.0",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


# ── Global unhandled exception handler — sanitize error responses ─────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Catch unhandled exceptions and return safe error responses.

    In production, never expose internal error details (SQL errors, stack traces).
    """
    logger.exception("Unhandled exception on %s %s", request.method, request.url.path)
    is_dev = os.environ.get("APP_ENV", "production") != "production"
    detail = str(exc) if is_dev else "Internal server error"
    return JSONResponse(status_code=500, content={"detail": detail})

# ── Middleware (order matters — outermost runs first) ───────────────────

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Service-Key", "X-Client-Ids", "X-Request-ID"],
)
app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(InternalHeaderGuard)
# TenantMiddleware removed — was dead code (see middleware/tenant.py)

# ── Routers ─────────────────────────────────────────────────────────────

app.include_router(api_router, prefix=settings.API_PREFIX)

# Fireflies webhook at /api/webhooks/fireflies (no /v1 prefix — public endpoint)
from app.api.v1.endpoints.compliance_huddle import webhook_router as _fireflies_webhook_router
app.include_router(_fireflies_webhook_router, prefix="/api/webhooks")


# Top-level health check (outside /api/v1 prefix)
@app.get("/health")
@limiter.limit("1000/minute")
async def root_health(request: Request):
    return {"status": "ok"}
