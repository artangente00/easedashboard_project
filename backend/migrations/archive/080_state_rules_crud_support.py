"""Add soft-delete and updated_by to state_rules for Requirements Admin CRUD support.

Revision ID: 080
"""
from alembic import op

revision = "080"
down_revision = "079"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TABLE state_rules ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;")
    op.execute("ALTER TABLE state_rules ADD COLUMN IF NOT EXISTS updated_by UUID;")


def downgrade() -> None:
    op.execute("ALTER TABLE state_rules DROP COLUMN IF EXISTS deleted_at;")
    op.execute("ALTER TABLE state_rules DROP COLUMN IF EXISTS updated_by;")
