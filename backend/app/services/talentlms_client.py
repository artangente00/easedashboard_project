"""
TalentLMS API Client — dual V1/V2 strategy
- V2 API: branches list, users list (branch filter), courses list
- V1 API: user detail with embedded courses+progress (completion_status, completion_percentage)

Key discoveries from live API testing:
- V2 response: _data (not data), _links, _meta
- V2 branch users: GET /users?branch_id=14 (NOT /branches/14/users — 404)
- V2 branch courses: GET /courses?branch_id=14
- V2 user courses+progress: NOT available in V2
- V1 user+courses: GET /users/id:{id} returns user with courses[] array including full progress
"""
import asyncio
import base64
import logging
import time
from typing import Any, Optional
import httpx

logger = logging.getLogger(__name__)

V1_BASE = "https://easeca.talentlms.com/api/v1"
V2_BASE = "https://easeca.talentlms.com/api/v2"
PAGE_SIZE = 100


class TalentLMSError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.retryable = status in (429, 500, 502, 503)


class TalentLMSRateLimiter:
    def __init__(self):
        self._timestamps: list[float] = []
        self._hourly_remaining: int = 10000

    async def wait_for_slot(self):
        now = time.time()
        self._timestamps = [t for t in self._timestamps if now - t < 5.0]
        if len(self._timestamps) >= 190:
            wait = 5.0 - (now - self._timestamps[0])
            if wait > 0:
                await asyncio.sleep(wait)
        self._timestamps.append(time.time())
        if self._hourly_remaining < 100:
            logger.warning("TalentLMS hourly limit low, sleeping 60s")
            await asyncio.sleep(60)

    def update_from_headers(self, headers: dict):
        rem = headers.get("x-ratelimit-remaining")
        if rem:
            try:
                self._hourly_remaining = int(rem)
            except ValueError:
                pass


_rate_limiter = TalentLMSRateLimiter()


class TalentLMSClient:
    def __init__(self, api_key: str):
        self.api_key = api_key
        # V2: X-API-Key header
        self._v2_headers = {
            "X-API-Key": api_key,
            "X-API-Version": "2025-01-01",
            "Accept": "application/json",
        }
        # V1: HTTP Basic auth (key as username, empty password)
        cred = base64.b64encode(f"{api_key}:".encode()).decode()
        self._v1_headers = {
            "Authorization": f"Basic {cred}",
            "Accept": "application/json",
        }

    async def _get_v2(self, path: str, params: dict | None = None) -> Any:
        """Single V2 GET — returns parsed JSON."""
        max_retries = 3
        for attempt in range(max_retries + 1):
            await _rate_limiter.wait_for_slot()
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.get(f"{V2_BASE}{path}", headers=self._v2_headers, params=params or {})
                _rate_limiter.update_from_headers(dict(resp.headers))
                if resp.status_code == 200:
                    return resp.json()
                err = TalentLMSError(resp.status_code, f"HTTP {resp.status_code} on {path}")
                if not err.retryable or attempt == max_retries:
                    raise err
                await asyncio.sleep(min(5 * (2 ** attempt), 40))

    async def _get_v1(self, path: str) -> Any:
        """Single V1 GET — returns parsed JSON."""
        max_retries = 3
        for attempt in range(max_retries + 1):
            await _rate_limiter.wait_for_slot()
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.get(f"{V1_BASE}{path}", headers=self._v1_headers)
                _rate_limiter.update_from_headers(dict(resp.headers))
                if resp.status_code == 200:
                    return resp.json()
                err = TalentLMSError(resp.status_code, f"HTTP {resp.status_code} on V1 {path}")
                if not err.retryable or attempt == max_retries:
                    raise err
                await asyncio.sleep(min(5 * (2 ** attempt), 40))

    async def _fetch_all_v2(self, path: str, params: dict | None = None) -> list[Any]:
        """Paginate through all V2 pages, collecting _data items."""
        all_data: list[Any] = []
        page = 1
        MAX_PAGES = 100  # safety cap: 100 pages × 100 users = 10,000 max
        while page <= MAX_PAGES:
            p = {**(params or {}), "page[number]": page, "page[size]": PAGE_SIZE}
            body = await self._get_v2(path, p)
            data = body.get("_data", []) if isinstance(body, dict) else body
            if not data:
                break
            all_data.extend(data)
            links = body.get("_links", {}) if isinstance(body, dict) else {}
            if not links.get("next"):
                break
            page += 1
        if page > MAX_PAGES:
            logger.warning("Pagination hit MAX_PAGES cap (%d) at path %s — results may be incomplete", MAX_PAGES, path)
        return all_data

    # ── Branches (V2) ─────────────────────────────────────────────────────

    async def get_branches(self) -> list[dict]:
        return await self._fetch_all_v2("/branches")

    async def get_branch(self, branch_id: int) -> dict:
        body = await self._get_v2(f"/branches/{branch_id}")
        return body.get("_data", body) if isinstance(body, dict) else body

    # ── Users (V2 list + V1 detail with courses) ──────────────────────────

    async def get_branch_users(self, branch_id) -> list[dict]:
        """Get users in a branch using V1 /branches/id:{id}.
        
        V2 /users?branch_id=X returns ALL users regardless of filter.
        V1 branch detail returns only users explicitly assigned to that branch.
        Returns list of dicts with at minimum {'id': str, 'name': str}.
        """
        body = await self._get_v1(f"/branches/id:{int(branch_id)}")
        if isinstance(body, dict):
            return body.get("users", [])
        return []

    async def get_user_with_courses(self, user_id: int) -> dict:
        """
        V1: returns full user dict including courses[] array.
        Each course has: id, name, completion_status, completion_percentage,
        completed_on, enrolled_on, total_time_seconds, expired_on
        """
        return await self._get_v1(f"/users/id:{user_id}")

    # ── Courses (V2) ──────────────────────────────────────────────────────

    async def get_branch_courses(self, branch_id: int) -> list[dict]:
        """All courses assigned to a branch (V2). Fields: id, name, code, status."""
        return await self._fetch_all_v2("/courses", {"branch_id": branch_id})
