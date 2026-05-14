"""063 — Create obligation_evidence table for document uploads.

Stores evidence/attachment metadata for obligations. Files are stored
in S3 (via /storage/upload), this table tracks the references.

Revision ID: 063
Revises: 062
Create Date: 2026-03-04
"""
from alembic import op
from sqlalchemy import text

revision = '063'
down_revision = '062'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS obligation_evidence (
            id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            obligation_id    UUID NOT NULL REFERENCES obligations(id) ON DELETE CASCADE,
            client_id        UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            file_name        TEXT NOT NULL,
            file_url         TEXT NOT NULL,
            file_size        BIGINT,
            mime_type        TEXT,
            uploaded_by_id   UUID,
            uploaded_by_name TEXT,
            notes            TEXT,
            created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at       TIMESTAMPTZ
        )
    """))

    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_ob_evidence_obligation_id
        ON obligation_evidence(obligation_id)
    """))

    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_ob_evidence_client_id
        ON obligation_evidence(client_id)
    """))

    # RLS policy — same pattern as other tables
    conn.execute(text("""
        ALTER TABLE obligation_evidence ENABLE ROW LEVEL SECURITY
    """))

    conn.execute(text("""
        DO $$ BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM pg_policies
                WHERE tablename = 'obligation_evidence' AND policyname = 'tenant_isolation_obligation_evidence'
            ) THEN
                CREATE POLICY tenant_isolation_obligation_evidence ON obligation_evidence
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
    op.execute("DROP TABLE IF EXISTS obligation_evidence CASCADE")
