"""Add service_order_id to tasks, create tenant_settings table for ERA-403.

Revision ID: 093
Revises: 092
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID


revision = "093"
down_revision = "092"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Link tasks to service orders
    op.add_column(
        "tasks",
        sa.Column("service_order_id", UUID(as_uuid=True), nullable=True),
    )
    op.create_index(
        "idx_tasks_service_order_id",
        "tasks",
        ["service_order_id"],
    )

    # Lightweight key-value settings for tenant-level config
    op.execute("""
        CREATE TABLE IF NOT EXISTS tenant_settings (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            key TEXT NOT NULL UNIQUE,
            value TEXT NOT NULL DEFAULT 'true',
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """)


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS tenant_settings")
    op.drop_index("idx_tasks_service_order_id", table_name="tasks")
    op.drop_column("tasks", "service_order_id")
