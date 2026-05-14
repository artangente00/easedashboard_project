"""Add spec columns to surety_bonds for full Bonds tab support.

Revision ID: 067
"""
from alembic import op

revision = "067"
down_revision = "066"
branch_labels = None
depends_on = None


def upgrade() -> None:
    cols = [
        ("license_id", "TEXT REFERENCES company_licenses(id) ON DELETE SET NULL"),
        ("license_name", "TEXT"),
        ("renewal_status", "TEXT"),
        ("esb_status", "TEXT"),
        ("provider_contact_name", "TEXT"),
        ("provider_contact_phone", "TEXT"),
        ("provider_contact_email", "TEXT"),
    ]
    for col_name, col_type in cols:
        op.execute(f"""
            DO $$ BEGIN
                ALTER TABLE surety_bonds ADD COLUMN {col_name} {col_type};
            EXCEPTION WHEN duplicate_column THEN NULL;
            END $$;
        """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_surety_bonds_license_id ON surety_bonds(license_id)")


def downgrade() -> None:
    for col in ["license_id", "license_name", "renewal_status", "esb_status",
                "provider_contact_name", "provider_contact_phone", "provider_contact_email"]:
        op.execute(f"ALTER TABLE surety_bonds DROP COLUMN IF EXISTS {col};")
    op.execute("DROP INDEX IF EXISTS idx_surety_bonds_license_id;")
