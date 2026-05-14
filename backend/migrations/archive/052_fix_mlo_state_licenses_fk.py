"""052 — Fix mlo_state_licenses person_id FK — drop stale people reference

mlo_state_licenses.person_id has a FK pointing to the old 'people' table.
The NMLS worker inserts mlo_persons UUIDs into person_id, causing FK violations.
Drop the stale constraint. mlo_person_id → mlo_persons remains the valid FK.

Revision ID: 052
Revises: 051
Create Date: 2026-03-03
"""
from alembic import op
from sqlalchemy import text

revision = '052'
down_revision = '051'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # Drop stale FK: person_id → people
    conn.execute(text("""
        ALTER TABLE mlo_state_licenses
            DROP CONSTRAINT IF EXISTS mlo_state_licenses_person_id_fkey;
    """))

    # Add correct FK: person_id → mlo_persons (same column, correct target)
    conn.execute(text("""
        DO $$ BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM information_schema.table_constraints
                WHERE constraint_name = 'fk_mlo_state_licenses_person_id_mlo'
                  AND table_name = 'mlo_state_licenses'
            ) THEN
                ALTER TABLE mlo_state_licenses
                    ADD CONSTRAINT fk_mlo_state_licenses_person_id_mlo
                    FOREIGN KEY (person_id) REFERENCES mlo_persons(id)
                    ON DELETE CASCADE;
            END IF;
        END $$;
    """))


def downgrade():
    conn = op.get_bind()
    conn.execute(text("""
        ALTER TABLE mlo_state_licenses
            DROP CONSTRAINT IF EXISTS fk_mlo_state_licenses_person_id_mlo;
    """))
