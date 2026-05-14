"""086 Add relationship_owner_id FK to clients table

Revision ID: 086
Revises: 085
Create Date: 2026-03-21

Adds a nullable UUID foreign key column `relationship_owner_id` on clients
pointing to public_users.id. This tracks which EASE team member is the
relationship owner for each client, used by the revenue dashboard.
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID

revision = '086'
down_revision = '085'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        'clients',
        sa.Column('relationship_owner_id', UUID(as_uuid=True), nullable=True),
    )
    op.create_foreign_key(
        'fk_clients_relationship_owner_id',
        'clients',
        'public_users',
        ['relationship_owner_id'],
        ['id'],
        ondelete='SET NULL',
        onupdate='NO ACTION',
    )
    op.create_index(
        'idx_clients_relationship_owner_id',
        'clients',
        ['relationship_owner_id'],
        postgresql_where=sa.text('deleted_at IS NULL'),
    )


def downgrade():
    op.drop_index('idx_clients_relationship_owner_id', table_name='clients')
    op.drop_constraint('fk_clients_relationship_owner_id', 'clients', type_='foreignkey')
    op.drop_column('clients', 'relationship_owner_id')
