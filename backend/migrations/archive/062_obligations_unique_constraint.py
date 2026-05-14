"""062 — Deduplicate obligations and add unique constraint.

Soft-deletes duplicate obligations (keeps oldest per client_id + license_id +
obligation_name group), then adds a partial unique index so duplicates can
never be re-created.

Revision ID: 062
Revises: 061
Create Date: 2026-03-04
"""
from alembic import op
from sqlalchemy import text

revision = '062'
down_revision = '061'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # Bypass RLS
    conn.execute(text("SET app.is_ease_team = 'true'"))

    # 1. Soft-delete duplicate obligations, keeping the oldest (min created_at)
    conn.execute(text("""
        WITH ranked AS (
            SELECT id,
                   ROW_NUMBER() OVER (
                       PARTITION BY client_id, license_id, obligation_name
                       ORDER BY created_at ASC
                   ) AS rn
            FROM obligations
            WHERE deleted_at IS NULL
        )
        UPDATE obligations SET deleted_at = now()
        WHERE id IN (SELECT id FROM ranked WHERE rn > 1)
    """))

    # 2. Add partial unique index (excludes soft-deleted rows)
    conn.execute(text("""
        CREATE UNIQUE INDEX IF NOT EXISTS uq_obligations_client_license_name
        ON obligations (client_id, license_id, obligation_name)
        WHERE deleted_at IS NULL
    """))


def downgrade():
    op.drop_index('uq_obligations_client_license_name', table_name='obligations')
