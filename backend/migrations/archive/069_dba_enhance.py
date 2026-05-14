"""Add spec columns to dba_registrations for DBA List tab.

Revision ID: 069
"""
from alembic import op

revision = "069"
down_revision = "068"
branch_labels = None
depends_on = None


def upgrade() -> None:
    cols = [
        ("entity_name", "TEXT"),
        ("registration_name", "TEXT"),
        ("assigned_to_id", "UUID REFERENCES public_users(id) ON DELETE SET NULL"),
        ("filing_office_name", "TEXT"),
        ("filing_office_url", "TEXT"),
        ("nmls_mu1_reference", "TEXT"),
        ("renewal_requirements", "TEXT"),
    ]
    for col_name, col_type in cols:
        op.execute(f"""
            DO $$ BEGIN
                ALTER TABLE dba_registrations ADD COLUMN {col_name} {col_type};
            EXCEPTION WHEN duplicate_column THEN NULL;
            END $$;
        """)
    # Also add a proper effective_date if not already present
    op.execute("""
        DO $$ BEGIN
            ALTER TABLE dba_registrations ADD COLUMN effective_date DATE;
        EXCEPTION WHEN duplicate_column THEN NULL;
        END $$;
    """)


def downgrade() -> None:
    for col in ["entity_name", "registration_name", "assigned_to_id",
                "filing_office_name", "filing_office_url", "nmls_mu1_reference",
                "renewal_requirements", "effective_date"]:
        op.execute(f"ALTER TABLE dba_registrations DROP COLUMN IF EXISTS {col};")
