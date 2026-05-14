"""085 backfill contracts.num_states and num_los from clients + live data

Revision ID: 085
Revises: 084
Create Date: 2026-03-21

The revenue dashboard reads num_states/num_los from the contracts table,
but the actual data was seeded into clients table columns (migration 020b).
This migration syncs contracts from clients and live company_licenses/people data.
"""
from alembic import op
import sqlalchemy as sa

revision = '085'
down_revision = '084'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # Sync contracts.num_states from company_licenses count, fallback to clients.num_states_licensed
    conn.execute(sa.text("""
        UPDATE contracts co SET
            num_states = COALESCE(
                NULLIF((
                    SELECT COUNT(DISTINCT cl.state)
                    FROM company_licenses cl
                    WHERE cl.client_id = co.client_id AND cl.deleted_at IS NULL
                ), 0),
                (SELECT c.num_states_licensed FROM clients c WHERE c.id = co.client_id),
                0
            ),
            num_los = COALESCE(
                NULLIF((
                    SELECT COUNT(DISTINCT p.id)
                    FROM people p
                    WHERE p.client_id = co.client_id AND p.nmls_id IS NOT NULL
                ), 0),
                (SELECT c.num_los FROM clients c WHERE c.id = co.client_id),
                0
            ),
            updated_at = NOW()
        WHERE co.deleted_at IS NULL
    """))

    # Copy nmls_number → nmls_id where nmls_id is missing
    conn.execute(sa.text("""
        UPDATE clients SET nmls_id = nmls_number
        WHERE nmls_number IS NOT NULL
          AND (nmls_id IS NULL OR nmls_id = '')
          AND deleted_at IS NULL
    """))


def downgrade():
    pass
