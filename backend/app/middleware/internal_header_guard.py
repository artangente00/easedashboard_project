"""InternalHeaderGuard — prevent forged x-client-ids headers from untrusted callers.

The x-client-ids header is used by set_tenant_context() to scope RLS context
when an EASE team member acts on behalf of a specific client. It is set by the
Next.js layer (which is trusted) before passing requests to FastAPI.

Risk: if FastAPI's ALB is reachable directly from the internet, an attacker
could forge x-client-ids to shift the RLS scope to any client they choose.

Mitigation: require that any request bearing x-client-ids also presents the
INTERNAL_SERVICE_KEY header (set by the Next.js ECS task). Requests without
the service key that include x-client-ids are rejected with 403.

If INTERNAL_SERVICE_KEY is not configured (local dev, CI), the guard is bypassed
so development workflows are unaffected.
"""
from __future__ import annotations

import logging
import os

from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

logger = logging.getLogger("ease.security")

_SERVICE_KEY_ENV = "INTERNAL_SERVICE_KEY"


class InternalHeaderGuard(BaseHTTPMiddleware):
    """Reject requests that present x-client-ids without a valid service key."""

    async def dispatch(
        self, request: Request, call_next: RequestResponseEndpoint
    ) -> Response:
        service_key = os.environ.get(_SERVICE_KEY_ENV, "")
        app_env = os.environ.get("APP_ENV", "production")
        is_dev = app_env in ("development", "test")

        x_client_ids = request.headers.get("x-client-ids", "")

        if x_client_ids:
            if not is_dev and not service_key:
                # Fail-closed: production without a service key configured rejects
                # x-client-ids to prevent tenant impersonation.
                logger.error(
                    "INTERNAL_SERVICE_KEY not configured — rejecting x-client-ids: "
                    "path=%s client_ip=%s",
                    request.url.path,
                    request.client.host if request.client else "unknown",
                )
                return JSONResponse(
                    status_code=403,
                    content={
                        "error": "Forbidden",
                        "detail": "Service key not configured",
                    },
                )

            if service_key:
                req_service_key = request.headers.get("x-service-key", "")
                if req_service_key != service_key:
                    logger.warning(
                        "Blocked request with forged x-client-ids header: "
                        "path=%s client_ip=%s",
                        request.url.path,
                        request.client.host if request.client else "unknown",
                    )
                    return JSONResponse(
                        status_code=403,
                        content={
                            "error": "Forbidden",
                            "detail": "x-client-ids header requires internal service key",
                        },
                    )

        return await call_next(request)
