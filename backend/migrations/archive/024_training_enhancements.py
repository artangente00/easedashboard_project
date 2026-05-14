"""024 — Training enhancements: last_login, never_logged_in, user_type, is_overdue, days_overdue

Revision ID: 024
Revises: 023
Create Date: 2026-03-01
"""

import sqlalchemy as sa
from alembic import op

revision = "024"
down_revision = "023"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(sa.text("""
        ALTER TABLE training_records ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ;
    """))
    op.execute(sa.text("""
        ALTER TABLE training_records ADD COLUMN IF NOT EXISTS never_logged_in BOOLEAN NOT NULL DEFAULT FALSE;
    """))
    op.execute(sa.text("""
        ALTER TABLE training_records ADD COLUMN IF NOT EXISTS user_type VARCHAR(50);
    """))
    op.execute(sa.text("""
        ALTER TABLE training_records ADD COLUMN IF NOT EXISTS is_overdue BOOLEAN NOT NULL DEFAULT FALSE;
    """))
    op.execute(sa.text("""
        ALTER TABLE training_records ADD COLUMN IF NOT EXISTS days_overdue INTEGER;
    """))
    op.execute(sa.text("""
        CREATE INDEX IF NOT EXISTS idx_training_records_never_logged_in
        ON training_records(client_id, never_logged_in)
        WHERE never_logged_in = TRUE;
    """))
    op.execute(sa.text("""
        CREATE INDEX IF NOT EXISTS idx_training_records_overdue
        ON training_records(client_id, is_overdue)
        WHERE is_overdue = TRUE;
    """))


def downgrade() -> None:
    op.execute(sa.text("DROP INDEX IF EXISTS idx_training_records_overdue;"))
    op.execute(sa.text("DROP INDEX IF EXISTS idx_training_records_never_logged_in;"))
    op.execute(sa.text("ALTER TABLE training_records DROP COLUMN IF EXISTS days_overdue;"))
    op.execute(sa.text("ALTER TABLE training_records DROP COLUMN IF EXISTS is_overdue;"))
    op.execute(sa.text("ALTER TABLE training_records DROP COLUMN IF EXISTS user_type;"))
    op.execute(sa.text("ALTER TABLE training_records DROP COLUMN IF EXISTS never_logged_in;"))
    op.execute(sa.text("ALTER TABLE training_records DROP COLUMN IF EXISTS last_login;"))
