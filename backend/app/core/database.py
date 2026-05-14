"""Database engine, session factory, and declarative Base for PostgreSQL + asyncpg."""

from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings


class Base(DeclarativeBase):
    """Declarative base for all SQLAlchemy models."""
    pass


# Pool arguments only apply to real connection pools (asyncpg); SQLite's
# StaticPool — used by the test suite — rejects them. Select args at import
# time based on driver so `pytest` against the in-memory SQLite DB just works.
_engine_kwargs: dict = {"echo": False}
if settings.DATABASE_URL.startswith(("postgresql", "postgres")):
    _engine_kwargs.update(
        pool_pre_ping=True,
        # With PgBouncer active, set pool_size=1, max_overflow=0 for max efficiency.
        # Current pool_size=5/max_overflow=5 is a safe intermediate while validating.
        pool_size=5,       # PgBouncer handles real pooling; larger pool enables parallel health score computation
        max_overflow=5,    # Allow burst concurrency for batch endpoints
        pool_timeout=30,
        pool_recycle=1800, # Recycle connections every 30min to avoid stale
    )

engine = create_async_engine(settings.DATABASE_URL, **_engine_kwargs)

async_session_factory = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with async_session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
