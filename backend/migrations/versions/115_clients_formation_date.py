"""115 — Add formation_date column to clients with backfill from registered_agents.

Three production code paths SELECT clients.formation_date but the column
never existed on clients (it lives on registered_agents per archived
migration 068). This migration adds the column and backfills it with the
earliest formation_date found across the client's registered_agents rows
— since formation_date is logically a property of the entity (the legal
filing date when the company was formed) and should be the same regardless
of which state's RA row we look at.

Revision ID: 115
Revises: 111
"""
from alembic import op
import sqlalchemy as sa


revision = "115"
down_revision = "111"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "clients",
        sa.Column("formation_date", sa.Date(), nullable=True),
    )

    op.execute(
        """
        UPDATE clients c
        SET formation_date = (
            SELECT MIN(ra.formation_date)
            FROM registered_agents ra
            WHERE ra.client_id = c.id
              AND ra.formation_date IS NOT NULL
        )
        WHERE c.formation_date IS NULL
        """
    )


def downgrade() -> None:
    op.drop_column("clients", "formation_date")
