"""Add conversion_reason and loss_reason columns to leads table
for win/loss tracking when leads convert or become not interested.
"""

from alembic import op
from sqlalchemy import text


revision = "078"
down_revision = "077"


def upgrade():
    conn = op.get_bind()
    conn.execute(text("""
        ALTER TABLE leads ADD COLUMN IF NOT EXISTS conversion_reason TEXT;
        ALTER TABLE leads ADD COLUMN IF NOT EXISTS loss_reason TEXT;
    """))


def downgrade():
    conn = op.get_bind()
    conn.execute(text("""
        ALTER TABLE leads DROP COLUMN IF EXISTS conversion_reason;
        ALTER TABLE leads DROP COLUMN IF EXISTS loss_reason;
    """))
