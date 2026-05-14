"""Add service_order_activity_log and service_order_notes tables for ERA-401.

Revision ID: 094
Revises: 093
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID, JSONB


revision = "094"
down_revision = "093"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "service_order_activity_log",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("service_order_id", UUID(as_uuid=True), nullable=False, index=True),
        sa.Column("event_type", sa.String(50), nullable=False),
        sa.Column("description", sa.Text, nullable=False),
        sa.Column("performed_by", sa.String(255), nullable=True),
        sa.Column("metadata", JSONB, nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )
    op.create_index(
        "ix_so_activity_log_order_created",
        "service_order_activity_log",
        ["service_order_id", "created_at"],
    )

    op.create_table(
        "service_order_notes",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("service_order_id", UUID(as_uuid=True), nullable=False, index=True),
        sa.Column("content", sa.Text, nullable=False),
        sa.Column("is_internal", sa.Boolean, nullable=False, server_default="true"),
        sa.Column("created_by", sa.String(255), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )
    op.create_index(
        "ix_so_notes_order_created",
        "service_order_notes",
        ["service_order_id", "created_at"],
    )


def downgrade() -> None:
    op.drop_table("service_order_notes")
    op.drop_table("service_order_activity_log")
