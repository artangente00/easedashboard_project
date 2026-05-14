"""Fix Alembic multi-head state before running migrations.

If the alembic_version table has multiple entries (from a previous
multi-branch migration), keep only the highest version number.
This is safe because all migrations are already physically applied;
we're only correcting the Alembic tracking table.

Idempotent: does nothing if there's already a single head.
"""
import os
import sys

from sqlalchemy import create_engine, text


def main():
    url = os.environ.get("DATABASE_URL", "")
    if not url:
        print("No DATABASE_URL set, skipping alembic fix")
        return

    # Convert async URL to sync for this script
    url = url.replace("+asyncpg", "")

    engine = create_engine(url)
    with engine.begin() as conn:
        rows = conn.execute(
            text("SELECT version_num FROM alembic_version")
        ).fetchall()
        versions = [r[0] for r in rows]

        if len(versions) <= 1:
            print(f"Alembic state OK: {versions}")
            return

        # Keep only the highest version
        highest = max(versions, key=lambda v: int(v))
        conn.execute(text("DELETE FROM alembic_version"))
        conn.execute(
            text("INSERT INTO alembic_version VALUES (:v)"),
            {"v": highest},
        )
        print(f"Fixed alembic multi-head: {versions} -> [{highest}]")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"Alembic fix warning (non-fatal): {e}")
        sys.exit(0)  # Don't block deploy if fix fails
