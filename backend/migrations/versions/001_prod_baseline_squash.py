"""001 — Prod baseline squash.

Replaces migrations 001-098 (archived to backend/migrations/archive/) with a
single idempotent bootstrap that loads the current prod schema from
`backend/migrations/baseline.sql` (pg_dump --schema-only snapshot).

Why this exists:
  Pre-alembic, the schema was stood up via raw SQL (`001_initial_schema.sql`,
  `002_full_schema.sql`, `003_final.sql`) + SQLAlchemy `Base.metadata.create_all`.
  Alembic was stamped in AFTER the fact starting at migration 004. That means
  `alembic upgrade head` from an empty DB NEVER worked — migrations 005+
  reference tables that no migration creates (e.g. `clients`, `tasks`, ~5 more
  per T-migrate-fix findings).

  This migration captures prod's schema as of 2026-04-20 (post-099) and replays
  it onto an empty DB. On prod/staging/any DB that already has a `clients`
  table, it's a no-op so re-running is safe.

Keeps the chain working for both entry points:
  - Fresh DB (CI migration-validate, new dev envs): base -> 001 -> 099 -> head
    001 runs baseline.sql (creates all objects including those added by 099);
    099 runs next with `IF NOT EXISTS`/`DO $$ EXISTS` guards so it's a no-op.
  - Existing prod: alembic_version is at "099". After this merges, prod's
    chain becomes [001, 099]. alembic_version "099" still exists in versions/,
    so alembic accepts the state and `upgrade head` is a no-op.

Revision ID: 001
Revises: None
"""
from __future__ import annotations

import os

from alembic import op
from sqlalchemy import text


revision = "001"
down_revision = None
branch_labels = None
depends_on = None


BASELINE_SQL = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "..",
    "baseline.sql",
)


def _schema_already_bootstrapped(conn) -> bool:
    """Return True if this DB already has our schema (non-empty prod/staging)."""
    # Using to_regclass is cheap and returns NULL when the table doesn't exist.
    result = conn.execute(text("SELECT to_regclass('public.clients')")).scalar()
    return result is not None


def _strip_psql_pragmas(sql: str) -> str:
    """Remove psql meta-commands that Postgres proper can't execute.

    pg_dump v17 emits `\\restrict <token>` / `\\unrestrict <token>` pragmas.
    They are meta-commands for psql (not SQL), and sqlalchemy/psycopg2 will
    reject them. Strip them — they control restore-time privilege handling
    which we don't use here.
    """
    keep = []
    for line in sql.splitlines():
        stripped = line.lstrip()
        if stripped.startswith(("\\restrict", "\\unrestrict")):
            continue
        keep.append(line)
    return "\n".join(keep)


def upgrade() -> None:
    conn = op.get_bind()

    if _schema_already_bootstrapped(conn):
        # Prod / staging / any env that already has schema — do nothing.
        return

    if not os.path.exists(BASELINE_SQL):
        raise RuntimeError(
            f"Baseline SQL missing at {BASELINE_SQL}. "
            "Regenerate with backend/scripts/dump-prod-schema.sh."
        )

    with open(BASELINE_SQL, "r", encoding="utf-8") as f:
        raw = f.read()

    sql = _strip_psql_pragmas(raw)

    # Execute as one big statement using exec_driver_sql, which does NOT split
    # on semicolons or try to parameter-bind. Required because the baseline
    # contains PL/pgSQL functions with embedded semicolons.
    conn.exec_driver_sql(sql)

    # pg_dump sets `search_path = ''` at the top of the dump; that sticks on
    # the connection and breaks alembic's subsequent INSERT INTO alembic_version
    # (alembic expects `public` on the search path). Restore the default here.
    conn.exec_driver_sql("SET search_path TO public")


def downgrade() -> None:
    # A baseline squash represents the cumulative state of many prior
    # migrations. Reversing it safely would mean restoring the full
    # pre-baseline history of DROP statements, which we don't maintain.
    # On disposable CI DBs, teardown happens by dropping the database entirely.
    raise NotImplementedError(
        "Baseline squash (001) is not reversible by design. "
        "Drop and recreate the database to reset."
    )
