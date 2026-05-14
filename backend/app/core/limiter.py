"""Shared rate-limiter instance.

Imported by both `app.main` (registers it on `app.state.limiter` and
attaches the RateLimitExceeded exception handler) and by endpoint files
that need to apply per-route rate limits via the decorator form
(`@limiter.limit("5/minute")`).

Lives in its own module to avoid a circular import between `app.main`
and the route modules it registers — `app.main` imports the api_router
before its own module body finishes, so endpoint files can't safely
`from app.main import limiter`.
"""
from slowapi import Limiter
from slowapi.util import get_remote_address

# Default 100/minute applies to every route that doesn't override.
# Behind ALB → ECS, get_remote_address returns the ALB IP unless we
# fingerprint via X-Forwarded-For — that's a follow-up (audit memo
# notes the per-IP limitation as future work).
limiter = Limiter(key_func=get_remote_address, default_limits=["100/minute"])
