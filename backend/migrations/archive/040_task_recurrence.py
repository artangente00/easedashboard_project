"""040 — Task recurrence fields

Revision ID: 040
Revises: 039
Create Date: 2026-03-02
"""
from alembic import op

revision = "040"
down_revision = "039"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT FALSE")
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_pattern TEXT")
    # Values: DAILY, WEEKLY, BIWEEKLY, MONTHLY, QUARTERLY, ANNUALLY, CUSTOM
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_interval INTEGER DEFAULT 1")
    # e.g. every 2 weeks = interval=2, pattern=WEEKLY
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_days_of_week TEXT[]")
    # e.g. ['MON','WED','FRI'] for weekly on those days
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_day_of_month INTEGER")
    # e.g. 15 = 15th of each month
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_end_date DATE")
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_end_after_occurrences INTEGER")
    op.execute(
        "ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_parent_id UUID "
        "REFERENCES tasks(id) ON DELETE SET NULL"
    )
    # Links recurring instances back to their parent template
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_instance_date DATE")
    # The specific date this instance was generated for
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS next_occurrence_date DATE")
    # When to generate the next task in the series

    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_tasks_is_recurring ON tasks(is_recurring) "
        "WHERE is_recurring = TRUE"
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_tasks_recurrence_parent ON tasks(recurrence_parent_id)"
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_tasks_next_occurrence ON tasks(next_occurrence_date) "
        "WHERE next_occurrence_date IS NOT NULL"
    )


def downgrade() -> None:
    for col in [
        "is_recurring",
        "recurrence_pattern",
        "recurrence_interval",
        "recurrence_days_of_week",
        "recurrence_day_of_month",
        "recurrence_end_date",
        "recurrence_end_after_occurrences",
        "recurrence_parent_id",
        "recurrence_instance_date",
        "next_occurrence_date",
    ]:
        op.execute(f"ALTER TABLE tasks DROP COLUMN IF EXISTS {col}")
