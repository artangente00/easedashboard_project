"""100 — Client-scoped CMS Index + policy document inventory.

Introduces per-client Compliance Management System (CMS) tracking:

  - `client_cms_documents` — inventory of Policies / Procedures / Charters /
    Job Aids with review cycles, approval dates, stakeholder, applicability.
    This is the "all policies & procedures + last updated" view that lives on
    Client Profile → Policies tab.

  - `client_cms_index` — cross-reference table (CMS Area ↔ Sub-Category ↔
    Requirement ↔ Responsible Team ↔ Procedure ↔ Regulatory Citation). Mirrors
    the CMS Index sheet in the master xlsx.

Both tables are tenant-scoped via `client_id` with standard RLS (`tenant_isolation`)
following the pattern in migration 006 et al.

Master templates (seed data from the EASE-provided CMS Index xlsx) are applied
per-client by the backend service on first visit; the seed lives in Python code
so it can be re-run idempotently without a schema migration.

Revision ID: 100
Revises: 099
"""
from alembic import op
from sqlalchemy import text


revision = "100"
down_revision = "099"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE IF NOT EXISTS client_cms_documents (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,

            name TEXT NOT NULL,
            document_type TEXT NOT NULL
                CHECK (document_type IN ('policy', 'procedure', 'charter', 'job_aid')),

            review_cycle TEXT NOT NULL DEFAULT 'Annually',
            initial_approval_date DATE,
            most_recent_approval_date DATE,
            next_review_due_date DATE,
            stakeholder TEXT,

            -- 'current' | 'due_soon' | 'overdue' | 'not_scheduled'
            -- Computed at write time by the backend (or the UI can re-derive).
            status TEXT NOT NULL DEFAULT 'not_scheduled'
                CHECK (status IN ('current', 'due_soon', 'overdue', 'not_scheduled')),

            applicability TEXT NOT NULL DEFAULT 'applicable'
                CHECK (applicability IN ('applicable', 'not_applicable', 'custom')),

            cms_area TEXT,
            regulatory_citation TEXT,
            notes TEXT,
            document_file_url TEXT,
            document_file_name TEXT,

            -- Slugified template key (e.g. 'policy.ability-to-repay-qm') used by the
            -- idempotent seeder to avoid duplicate rows. NULL for rows added manually.
            template_key TEXT,

            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at TIMESTAMPTZ
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_client_cms_documents_client_id ON client_cms_documents(client_id) WHERE deleted_at IS NULL")
    op.execute("CREATE INDEX IF NOT EXISTS ix_client_cms_documents_next_review ON client_cms_documents(next_review_due_date) WHERE deleted_at IS NULL")
    op.execute("CREATE UNIQUE INDEX IF NOT EXISTS uq_client_cms_documents_template ON client_cms_documents(client_id, template_key) WHERE template_key IS NOT NULL AND deleted_at IS NULL")

    op.execute("""
        CREATE TABLE IF NOT EXISTS client_cms_index (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,

            cms_area TEXT NOT NULL,
            sub_category TEXT,
            compliance_requirement TEXT NOT NULL,
            responsible_team TEXT,
            procedure_job_aid TEXT,
            testing_controls TEXT,
            regulatory_citation TEXT,
            notes TEXT,

            applicability TEXT NOT NULL DEFAULT 'applicable'
                CHECK (applicability IN ('applicable', 'not_applicable', 'custom')),

            template_key TEXT,

            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at TIMESTAMPTZ
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_client_cms_index_client_id ON client_cms_index(client_id) WHERE deleted_at IS NULL")
    op.execute("CREATE INDEX IF NOT EXISTS ix_client_cms_index_cms_area ON client_cms_index(cms_area) WHERE deleted_at IS NULL")
    op.execute("CREATE UNIQUE INDEX IF NOT EXISTS uq_client_cms_index_template ON client_cms_index(client_id, template_key) WHERE template_key IS NOT NULL AND deleted_at IS NULL")

    # Row-Level Security — standard tenant isolation pattern.
    for table in ("client_cms_documents", "client_cms_index"):
        op.execute(f"""
            ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;
            ALTER TABLE {table} FORCE ROW LEVEL SECURITY;
            DROP POLICY IF EXISTS tenant_isolation ON {table};
            CREATE POLICY tenant_isolation ON {table}
                USING (
                    current_setting('app.is_ease_team', true) = 'true'
                    OR client_id::text = current_setting('app.current_client_id', true)
                );
        """)


def downgrade() -> None:
    for table in ("client_cms_index", "client_cms_documents"):
        op.execute(f"DROP TABLE IF EXISTS {table} CASCADE")
