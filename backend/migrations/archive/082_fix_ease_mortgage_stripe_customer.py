"""Fix Ease Mortgage stripe_customer_id — link to existing Stripe customer
instead of auto-created duplicate.

Revision ID: 082
Revises: 081
"""

revision = "082"
down_revision = "081"

from alembic import op
from sqlalchemy import text


# Ease Mortgage's real Stripe customer (United Lending Team / cus_T4DAcJacORZ5wk)
CLIENT_ID = "83aa27fa-2cf2-44f3-93dc-81a6a0036503"
CORRECT_STRIPE_ID = "cus_T4DAcJacORZ5wk"


def upgrade() -> None:
    op.execute(
        text(
            "UPDATE clients SET stripe_customer_id = :sid WHERE id = :cid"
        ).bindparams(sid=CORRECT_STRIPE_ID, cid=CLIENT_ID)
    )


def downgrade() -> None:
    op.execute(
        text(
            "UPDATE clients SET stripe_customer_id = NULL WHERE id = :cid"
        ).bindparams(cid=CLIENT_ID)
    )
