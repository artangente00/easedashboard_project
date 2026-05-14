"""118 — Add workflow + metadata columns to tasks.

Closes the schema gap flagged in #144. The AddEditTaskModal collects ~25
fields that the backend silently dropped because the columns didn't exist.
After this migration + schema update, those fields persist correctly and
appear on the task detail page.

All columns NULLable with no default — historical tasks just have NULL.
The dynamic INSERT in /clients/{id}/tasks already adapts to whatever fields
TaskCreate accepts, so once the Pydantic schemas declare these, writes
just work.

Revision ID: 118
Revises: 117
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "118"
down_revision = "117"
branch_labels = None
depends_on = None


COLUMNS = [
    ("task_type", sa.String()),
    ("reminder_at", sa.DateTime(timezone=True)),
    ("is_blocked", sa.Boolean()),
    ("blocked_reason", sa.Text()),
    ("is_internal", sa.Boolean()),
    ("internal_task_type", sa.String()),
    ("service_type", sa.String()),
    ("requested_by", sa.String()),
    ("category", sa.String()),
    ("tags", postgresql.ARRAY(sa.Text())),
    ("client_impact", sa.String()),
    ("estimated_effort", sa.String()),
    ("requires_review", sa.Boolean()),
    ("reviewer_id", postgresql.UUID(as_uuid=True)),
    ("reviewer_name", sa.String()),
    ("waiting_since", sa.Date()),
    ("next_step", sa.Text()),
    ("outcome", sa.Text()),
    ("resolution_link", sa.String()),
    ("created_by_id", postgresql.UUID(as_uuid=True)),
    ("created_by_name", sa.String()),
    ("modified_by_id", postgresql.UUID(as_uuid=True)),
    ("modified_by_name", sa.String()),
    ("completed_at", sa.DateTime(timezone=True)),
    ("assignee_name", sa.String()),
]


def upgrade() -> None:
    for name, type_ in COLUMNS:
        op.add_column("tasks", sa.Column(name, type_, nullable=True))


def downgrade() -> None:
    for name, _ in reversed(COLUMNS):
        op.drop_column("tasks", name)
