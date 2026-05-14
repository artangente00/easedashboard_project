"""Expand registered_agents table with spec columns.

Revision ID: 068
"""
from alembic import op

revision = "068"
down_revision = "067"
branch_labels = None
depends_on = None


def upgrade() -> None:
    cols = [
        ("agent_name", "TEXT"),
        ("agent_address", "TEXT"),
        ("agent_phone", "TEXT"),
        ("agent_email", "TEXT"),
        ("registration_number", "TEXT"),
        ("effective_date", "DATE"),
        ("status", "TEXT DEFAULT 'Good Standing'"),
        ("is_elite_ra", "BOOLEAN DEFAULT false"),
        ("annual_fee", "NUMERIC(10,2)"),
        ("renewal_date", "DATE"),
        ("renewal_status", "TEXT"),
        ("next_annual_report_due", "DATE"),
        ("next_annual_report_assignee_id", "UUID REFERENCES public_users(id) ON DELETE SET NULL"),
        ("filing_office", "TEXT"),
        ("sos_website", "TEXT"),
        ("entity_type", "TEXT"),
        ("entity_status", "TEXT"),
        ("domestic_or_foreign", "TEXT"),
        ("sos_entity_id", "TEXT"),
        ("formation_date", "DATE"),
        ("registration_date", "DATE"),
    ]
    for col_name, col_type in cols:
        op.execute(f"""
            DO $$ BEGIN
                ALTER TABLE registered_agents ADD COLUMN {col_name} {col_type};
            EXCEPTION WHEN duplicate_column THEN NULL;
            END $$;
        """)

    # Backfill agent_name from provider for existing rows
    op.execute("""
        UPDATE registered_agents
        SET agent_name = provider
        WHERE agent_name IS NULL AND provider IS NOT NULL AND provider != '';
    """)


def downgrade() -> None:
    for col in ["agent_name", "agent_address", "agent_phone", "agent_email",
                "registration_number", "effective_date", "status", "is_elite_ra",
                "annual_fee", "renewal_date", "renewal_status",
                "next_annual_report_due", "next_annual_report_assignee_id",
                "filing_office", "sos_website", "entity_type", "entity_status",
                "domestic_or_foreign", "sos_entity_id", "formation_date", "registration_date"]:
        op.execute(f"ALTER TABLE registered_agents DROP COLUMN IF EXISTS {col};")
