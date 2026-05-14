"""038 — Add proposed_mrr to leads

Revision ID: 038
Revises: 037
Create Date: 2026-03-02
"""
from alembic import op

revision = "038"
down_revision = "037"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TABLE leads ADD COLUMN IF NOT EXISTS proposed_mrr NUMERIC(10,2)")


def downgrade() -> None:
    op.execute("ALTER TABLE leads DROP COLUMN IF EXISTS proposed_mrr")
