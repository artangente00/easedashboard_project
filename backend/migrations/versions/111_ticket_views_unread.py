"""111 — Per-user ticket read state (ticket_views).

Unread badge logic used to count total tickets; it should count tickets
the current user hasn't read yet (Outlook-style). This migration adds a
tiny per-user-per-ticket table stamped whenever a staff member opens a
ticket; the list endpoint left-joins on it to derive is_unread.

A row is "unread for user U" when:
  - no (ticket_id, U) row exists, OR
  - view.last_viewed_at < ticket.updated_at (a new message arrived
    since they last opened it).

Revision ID: 111
Revises: 110
"""
from alembic import op


revision = "111"
down_revision = "110"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE IF NOT EXISTS ticket_views (
            ticket_id      UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
            user_id        UUID NOT NULL,
            last_viewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            PRIMARY KEY (ticket_id, user_id)
        )
    """)
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_ticket_views_user "
        "ON ticket_views(user_id, last_viewed_at DESC)"
    )


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS idx_ticket_views_user")
    op.execute("DROP TABLE IF EXISTS ticket_views")
