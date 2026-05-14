"""Add dedup constraints and cascade_source tracking for Phase 3 cascade logic.

Revision ID: 070
"""
from alembic import op

revision = "070"
down_revision = "069"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ── registered_agents doesn't have deleted_at (original schema in 001) ──
    op.execute("""
        ALTER TABLE registered_agents
        ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
    """)

    # ── Dedup: one bond per license per client ──
    op.execute("""
        CREATE UNIQUE INDEX IF NOT EXISTS uq_surety_bonds_client_license
        ON surety_bonds(client_id, license_id)
        WHERE deleted_at IS NULL;
    """)

    # ── Dedup: one RA per state per client ──
    op.execute("""
        CREATE UNIQUE INDEX IF NOT EXISTS uq_registered_agents_client_state
        ON registered_agents(client_id, state)
        WHERE deleted_at IS NULL;
    """)

    # ── Dedup: one open filing event per license + event_name ──
    op.execute("""
        CREATE UNIQUE INDEX IF NOT EXISTS uq_cle_client_license_event
        ON company_license_events(client_id, license_id, event_name)
        WHERE status != 'Completed';
    """)

    # ── Track cascade provenance ──
    op.execute("ALTER TABLE surety_bonds ADD COLUMN IF NOT EXISTS cascade_source TEXT;")
    op.execute("ALTER TABLE registered_agents ADD COLUMN IF NOT EXISTS cascade_source TEXT;")
    op.execute("ALTER TABLE company_license_events ADD COLUMN IF NOT EXISTS cascade_source TEXT;")


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS uq_surety_bonds_client_license;")
    op.execute("DROP INDEX IF EXISTS uq_registered_agents_client_state;")
    op.execute("DROP INDEX IF EXISTS uq_cle_client_license_event;")
    op.execute("ALTER TABLE surety_bonds DROP COLUMN IF EXISTS cascade_source;")
    op.execute("ALTER TABLE registered_agents DROP COLUMN IF EXISTS cascade_source;")
    op.execute("ALTER TABLE company_license_events DROP COLUMN IF EXISTS cascade_source;")
    op.execute("ALTER TABLE registered_agents DROP COLUMN IF EXISTS deleted_at;")
