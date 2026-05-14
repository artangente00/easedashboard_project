"""101 — ProjectActivity.mentions column.

Adds a `mentions` TEXT[] column to ProjectActivity so project comments
can carry the list of @-mentioned user IDs (mirrors the existing
`task_comments.mentions` column).

Revision ID: 101
Revises: 100
"""
from alembic import op


revision = "101"
down_revision = "100"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        ALTER TABLE "ProjectActivity"
        ADD COLUMN IF NOT EXISTS mentions TEXT[] NOT NULL DEFAULT '{}'::text[]
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE "ProjectActivity" DROP COLUMN IF EXISTS mentions
        """
    )
