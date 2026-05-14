"""051 — Fix nmls_import_log file_hash unique constraint to be per-client

The global uq_nmls_import_log_file_hash prevents uploading the same CSV
to multiple clients. Replace with a (client_id, file_hash) composite unique.

Revision ID: 051
Revises: 050
Create Date: 2026-03-03
"""
from alembic import op
from sqlalchemy import text

revision = '051'
down_revision = '050'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # Drop the global unique constraint
    conn.execute(text("""
        ALTER TABLE nmls_import_log
            DROP CONSTRAINT IF EXISTS uq_nmls_import_log_file_hash;
    """))

    # Add composite unique per client (allow NULLs — pending-{id} placeholder rows excluded)
    conn.execute(text("""
        CREATE UNIQUE INDEX IF NOT EXISTS uq_nmls_import_log_client_file_hash
            ON nmls_import_log (client_id, file_hash)
            WHERE file_hash IS NOT NULL AND file_hash NOT LIKE 'pending-%';
    """))


def downgrade():
    conn = op.get_bind()
    conn.execute(text("DROP INDEX IF EXISTS uq_nmls_import_log_client_file_hash;"))
    conn.execute(text("""
        ALTER TABLE nmls_import_log
            ADD CONSTRAINT uq_nmls_import_log_file_hash UNIQUE (file_hash);
    """))
