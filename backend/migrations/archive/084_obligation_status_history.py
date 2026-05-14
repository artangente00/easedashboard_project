"""084 — Create obligation_status_history table for status tracking.

Stores a timeline of compliance_status changes on obligations, enabling
the obligation completion workflow with full audit trail.

Revision ID: 084
Revises: 083
Create Date: 2026-03-20
"""
from alembic import op
from sqlalchemy import text

revision = '084'
down_revision = '083'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS obligation_status_history (
            id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            obligation_id    UUID NOT NULL REFERENCES obligations(id) ON DELETE CASCADE,
            client_id        UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            previous_status  TEXT,
            new_status       TEXT NOT NULL,
            changed_by_id    UUID,
            changed_by_name  TEXT,
            reason           TEXT,
            created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """))

    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_ob_status_history_obligation_id
        ON obligation_status_history(obligation_id)
    """))

    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_ob_status_history_client_id
        ON obligation_status_history(client_id)
    """))

    conn.execute(text("""
        ALTER TABLE obligation_status_history ENABLE ROW LEVEL SECURITY
    """))

    conn.execute(text("""
        DO $$ BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM pg_policies
                WHERE tablename = 'obligation_status_history' AND policyname = 'tenant_isolation_obligation_status_history'
            ) THEN
                CREATE POLICY tenant_isolation_obligation_status_history ON obligation_status_history
                    USING (
                        current_setting('app.is_ease_team', true) = 'true'
                        OR client_id IN (
                            SELECT client_id FROM client_team_assignments
                            WHERE user_id = current_setting('app.current_user_id', true)::uuid
                        )
                    );
            END IF;
        END $$
    """))


def downgrade():
    op.execute("DROP TABLE IF EXISTS obligation_status_history CASCADE")
