"""TenantMiddleware — RETIRED 2026-02-28.

This middleware was dead code: it read request.state.organization_id which
was never set, opened a DB connection on every request, and did nothing.
Tenant context is set correctly by the set_tenant_context() FastAPI dependency
in each endpoint. The middleware class is kept as a no-op to avoid import errors
while the main.py reference is cleaned up.
"""
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response


class TenantMiddleware(BaseHTTPMiddleware):
    """No-op. Tenant context is handled by endpoint dependencies. Scheduled for removal."""

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        return await call_next(request)
