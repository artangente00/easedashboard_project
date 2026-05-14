"""Test fixtures. Engine swap order is load-bearing — see docs/handoffs/test-infrastructure-fix.md."""
import os

os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+asyncpg://ease:ease@localhost:5432/ease_dashboard_test",
)
os.environ.setdefault("INTERNAL_SERVICE_KEY", "test-service-key-12345")
os.environ.setdefault("REDIS_URL", "")

import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.pool import NullPool

# Rebind module globals so downstream `from app.core.database import
# async_session_factory` (lazy-imported via test_app) picks up NullPool.
import app.core.database as _db
from app.core.config import settings

_db.engine = create_async_engine(
    settings.DATABASE_URL,
    poolclass=NullPool,
    echo=False,
)
_db.async_session_factory = async_sessionmaker(
    _db.engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


@pytest_asyncio.fixture(scope="session")
async def test_app():
    from app.main import app
    yield app


@pytest_asyncio.fixture
async def client(test_app):
    async with AsyncClient(
        transport=ASGITransport(app=test_app),
        base_url="http://test",
    ) as ac:
        yield ac


SERVICE_KEY = os.environ["INTERNAL_SERVICE_KEY"]
AUTH_HEADERS = {"X-Service-Key": SERVICE_KEY}
