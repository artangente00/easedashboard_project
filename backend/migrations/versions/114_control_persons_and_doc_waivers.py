"""114 — Document waivers table.

Replaces the documentsNotAvailable JSON map that's been living inside
clients.notes. Each row records ONE waived document type for ONE client,
with audit trail (who/when/why). Backfills from the existing JSON.

Note: control_persons (MU2) already exists from archived migration 006
(uses person_name column, capitalized role values). Don't recreate it
here — the onboarding step writes through the existing schema.

Revision ID: 114
Revises: 113
"""
from alembic import op


revision = "114"
down_revision = "113"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ── Document waivers ───────────────────────────────────────────────
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS client_document_waivers (
          id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          client_id       UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
          document_type   TEXT NOT NULL,
          reason          TEXT,
          waived_by       UUID,
          waived_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
          UNIQUE (client_id, document_type)
        );
        CREATE INDEX IF NOT EXISTS idx_doc_waivers_client
          ON client_document_waivers (client_id);
        """
    )
    op.execute(
        """
        ALTER TABLE client_document_waivers ENABLE ROW LEVEL SECURITY;
        ALTER TABLE client_document_waivers FORCE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS ease_team_all_doc_waivers ON client_document_waivers;
        CREATE POLICY ease_team_all_doc_waivers ON client_document_waivers
          USING (current_setting('app.is_ease_team', true) = 'true');
        DROP POLICY IF EXISTS tenant_doc_waivers ON client_document_waivers;
        CREATE POLICY tenant_doc_waivers ON client_document_waivers
          USING (
            client_id::text = current_setting('app.current_client_id', true)
          );
        """
    )

    # Backfill: notes JSON `documentsNotAvailable: { TYPE: true }` → one row per
    # waived type. Skips clients whose notes is free-form (non-JSON).
    op.execute(
        """
        INSERT INTO client_document_waivers (client_id, document_type)
        SELECT c.id, kv.key
          FROM clients c
          CROSS JOIN LATERAL jsonb_each(c.notes::jsonb -> 'documentsNotAvailable') AS kv(key, value)
         WHERE c.notes IS NOT NULL
           AND c.notes <> ''
           AND c.notes ~ '^\\s*\\{'
           AND (c.notes::jsonb ? 'documentsNotAvailable')
           AND kv.value::text = 'true'
        ON CONFLICT (client_id, document_type) DO NOTHING;
        """
    )


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS client_document_waivers CASCADE")
