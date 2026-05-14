"""104 — Add deleted_at to examinations for soft-delete.

The examinations endpoint referenced `deleted_at IS NULL` on every SELECT
and UPDATE, but the column was never added to the schema. Those queries
were dormant (the clients.py stub shadowed the real router, so production
traffic never hit them). With the stub removed, the real queries run and
the missing column would 500 the endpoint.

This migration adds the column nullable, defaults existing rows to NULL
(active), and creates a partial index on active rows to keep list-view
queries fast.

Revision ID: 104
Revises: 103
"""
from alembic import op


revision = "104"
down_revision = "103"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE examinations "
        "ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ"
    )
    # Partial index — every list query filters WHERE deleted_at IS NULL,
    # so indexing only active rows is smaller and faster than a full index.
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_examinations_client_id_active "
        "ON examinations(client_id) WHERE deleted_at IS NULL"
    )


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS idx_examinations_client_id_active")
    op.execute("ALTER TABLE examinations DROP COLUMN IF EXISTS deleted_at")
