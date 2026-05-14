"""018 — Company profile fields: EIN, DBA, watchlist, control_persons table

Revision ID: 018
Revises: 019
Create Date: 2026-03-01
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID as PG_UUID

revision = "018"
down_revision = "019"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add new columns to clients table (IF NOT EXISTS for idempotency)
    conn = op.get_bind()
    conn.execute(sa.text("ALTER TABLE clients ADD COLUMN IF NOT EXISTS ein VARCHAR(20)"))
    conn.execute(sa.text("ALTER TABLE clients ADD COLUMN IF NOT EXISTS dba_name VARCHAR(255)"))
    conn.execute(sa.text("ALTER TABLE clients ADD COLUMN IF NOT EXISTS watchlist BOOLEAN NOT NULL DEFAULT false"))
    conn.execute(sa.text("ALTER TABLE clients ADD COLUMN IF NOT EXISTS last_nmls_check TIMESTAMPTZ"))

    # Create control_persons table (IF NOT EXISTS for idempotency)
    conn = op.get_bind()
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS control_persons (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id               UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            person_name             VARCHAR(255) NOT NULL,
            nmls_id                 VARCHAR(50),
            title                   VARCHAR(100),
            ownership_pct           NUMERIC(5,2),
            role_type               VARCHAR(50) NOT NULL DEFAULT 'officer',
            background_check_status VARCHAR(50) NOT NULL DEFAULT 'pending',
            credit_report_date      DATE,
            status                  VARCHAR(50) NOT NULL DEFAULT 'active',
            created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            deleted_at              TIMESTAMPTZ
        )
    """))
    conn.execute(sa.text(
        "CREATE INDEX IF NOT EXISTS idx_control_persons_client_id ON control_persons(client_id)"
    ))


def downgrade() -> None:
    op.drop_index("idx_control_persons_client_id", table_name="control_persons")
    op.drop_table("control_persons")
    op.drop_column("clients", "last_nmls_check")
    op.drop_column("clients", "watchlist")
    op.drop_column("clients", "dba_name")
    op.drop_column("clients", "ein")
