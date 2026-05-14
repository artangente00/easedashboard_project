"""117 — Add primary_favicon_url column to client_branding.

Onboarding wizard + Company Profile Branding section now support uploading
a favicon alongside the logo. Captured here so client-portal renderers can
swap in client-specific favicons without storing the file path elsewhere.

Revision ID: 117
Revises: 116
"""
from alembic import op
import sqlalchemy as sa


revision = "117"
down_revision = "116"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "client_branding",
        sa.Column("primary_favicon_url", sa.String(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("client_branding", "primary_favicon_url")
