"""043 — add deleted_at to client_documents

Revision ID: 043
Revises: 042
Create Date: 2026-03-02
"""
from alembic import op

revision = '043'
down_revision = '042'
branch_labels = None
depends_on = None

def upgrade():
    op.execute("""
        ALTER TABLE client_documents
        ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL
    """)

def downgrade():
    pass  # intentionally non-destructive
