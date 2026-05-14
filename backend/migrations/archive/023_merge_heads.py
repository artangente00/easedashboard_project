"""023 — Merge heads: 018 (company profile) + 022 (NMLS seed)

Revision ID: 023
Revises: 018, 022
Create Date: 2026-03-01
"""

from alembic import op

revision = "023"
down_revision = ("018", "022")
branch_labels = None
depends_on = None


def upgrade() -> None:
    pass  # merge only


def downgrade() -> None:
    pass
