from __future__ import annotations

import os
from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, pool

# Alembic Config object
config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Import Base so autogenerate can detect models.
try:
    from app.models import Base  # noqa: F401

    target_metadata = Base.metadata
except ImportError:
    target_metadata = None


def get_url() -> str:
    """Return a sync database URL for Alembic.

    Priority:
    1. ALEMBIC_DATABASE_URL env var (always sync)
    2. DATABASE_URL env var (converted from asyncpg to psycopg2 if needed)
    3. alembic.ini sqlalchemy.url
    """
    url = os.environ.get("ALEMBIC_DATABASE_URL")
    if url:
        return url
    url = os.environ.get("DATABASE_URL", "")
    if url:
        # Convert async URL to sync for Alembic
        return url.replace("postgresql+asyncpg://", "postgresql://")
    return config.get_main_option("sqlalchemy.url", "")


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode."""
    url = get_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode with sync engine."""
    connectable = create_engine(
        get_url(),
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
