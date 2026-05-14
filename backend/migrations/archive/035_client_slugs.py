"""035 — Client slugs for human-readable URLs

Revision ID: 035
Revises: 034
Create Date: 2026-03-02
"""
from alembic import op
import sqlalchemy as sa

revision = "035"
down_revision = "034"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add slug column
    op.execute("ALTER TABLE clients ADD COLUMN IF NOT EXISTS slug TEXT")

    # Generate slugs from existing client names
    # Convert "ABC Mortgage Corp" -> "abc-mortgage-corp"
    op.execute("""
        UPDATE clients
        SET slug = LOWER(REGEXP_REPLACE(REGEXP_REPLACE(name, '[^a-zA-Z0-9\\s-]', '', 'g'), '\\s+', '-', 'g'))
        WHERE slug IS NULL AND name IS NOT NULL
    """)

    # Handle slug collisions by appending short id suffix
    op.execute("""
        UPDATE clients c1
        SET slug = c1.slug || '-' || LOWER(SUBSTRING(CAST(c1.id AS TEXT), 1, 6))
        WHERE EXISTS (
            SELECT 1 FROM clients c2
            WHERE c2.slug = c1.slug AND c2.id != c1.id
        )
    """)

    # Add unique index (not constraint — allows NULL for edge cases)
    op.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_clients_slug ON clients(slug) WHERE slug IS NOT NULL")
    op.execute("CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(name)")


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS idx_clients_slug")
    op.execute("ALTER TABLE clients DROP COLUMN IF EXISTS slug")
