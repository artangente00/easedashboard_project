from __future__ import annotations

import logging
import time
import uuid

from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response

logger = logging.getLogger("ease.request")


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Log every HTTP request with timing and correlation ID."""

    async def dispatch(
        self, request: Request, call_next: RequestResponseEndpoint
    ) -> Response:
        request_id = str(uuid.uuid4())
        request.state.request_id = request_id

        start = time.perf_counter()
        response: Response | None = None
        try:
            response = await call_next(request)
            return response
        finally:
            elapsed_ms = (time.perf_counter() - start) * 1000
            status_code = response.status_code if response else 500
            logger.info(
                "%s %s %s %.1fms [%s]",
                request.method,
                request.url.path,
                status_code,
                elapsed_ms,
                request_id,
            )
            if response:
                response.headers["X-Request-ID"] = request_id
