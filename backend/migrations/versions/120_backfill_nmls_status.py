"""120 — backfill clients.nmls_status (F-020).

Every existing client row has `nmls_status = NULL`, which renders as the
default "Select status…" placeholder in the Company Profile dropdown.
Backfill based on whether the row has an NMLS ID:

  - has nmls_id    → 'active'  (most clients with an ID are licensed)
  - no nmls_id     → 'not_filed'

This satisfies the existing CHECK constraint
(clients_nmls_status_check) which allows NULL, 'active', 'pending',
or 'not_filed'.

Idempotent: only updates rows where nmls_status IS NULL, so re-running
the migration (or running it on a tenant that already has manual
assignments) is a no-op for already-classified rows.

Pending clients (NMLS application in progress but not yet licensed)
will be misclassified as 'active' by this backfill — they need manual
correction via the Company Profile tab on a per-client basis. Tim's
call: ship the bulk default, fix the few outliers by hand.

Revision ID: 120
Revises: 119
"""
from alembic import op


revision = "120"
down_revision = "119"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        UPDATE clients
        SET nmls_status = CASE
            WHEN nmls_id IS NOT NULL AND nmls_id <> '' THEN 'active'
            ELSE 'not_filed'
        END
        WHERE nmls_status IS NULL;
        """
    )


def downgrade() -> None:
    # No-op. We can't reliably distinguish rows backfilled by this
    # migration from rows set manually post-migration, and resetting
    # both to NULL would destroy legitimate manual edits. Backfills
    # are one-way data fixes; accept that and don't try to undo them.
    pass
