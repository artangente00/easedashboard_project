"""One-time backfill: fire cascade creation actions for all existing active licenses.

This script is safe to run multiple times because:
  - All new cascade rules use run_once_per_entity = True
  - All INSERTs use ON CONFLICT DO NOTHING
  - The cascade_trigger_log tracks what has already fired

Run with:
    python3 -m scripts.backfill_license_cascades

Or as an ECS task overriding the command.
"""
from __future__ import annotations

import asyncio
import logging

from sqlalchemy import text

from app.core.database import async_session_factory
from app.services.cascade_engine import fire_triggers

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s: %(message)s")
log = logging.getLogger("backfill_license_cascades")


async def backfill():
    log.info("=== Backfill License Cascades Starting ===")

    async with async_session_factory() as db:
        # Bypass RLS
        await db.execute(text("SET app.is_ease_team = 'true'"))

        # Get all active/pending licenses
        rows = await db.execute(text("""
            SELECT id, client_id, state, license_name_type, status
            FROM company_licenses
            WHERE deleted_at IS NULL
              AND UPPER(status) IN ('ACTIVE', 'PENDING')
            ORDER BY client_id, state
        """))
        licenses = list(rows.mappings())
        log.info("Found %d active/pending licenses to backfill", len(licenses))

        success = 0
        errors = 0

        for i, lic in enumerate(licenses, 1):
            try:
                outcomes = await fire_triggers(
                    db=db,
                    entity_type="company_license",
                    entity_id=lic["id"],
                    client_id=lic["client_id"],
                    old_state=None,
                    new_state=lic["status"],
                    triggered_by="backfill:phase3",
                    extra_context={
                        "state_code": lic["state"],
                        "license_type": lic["license_name_type"] or "",
                    },
                )
                fired = len([o for o in outcomes if o["outcome"] == "success"])
                skipped = len([o for o in outcomes if o["outcome"] == "skipped"])
                log.info(
                    "[%d/%d] license=%s state=%s: %d fired, %d skipped",
                    i, len(licenses), lic["id"], lic["state"], fired, skipped,
                )
                success += 1
            except Exception as exc:
                log.error("[%d/%d] license=%s FAILED: %s", i, len(licenses), lic["id"], exc)
                errors += 1

        await db.commit()

    log.info("=== Backfill Complete: %d succeeded, %d errors ===", success, errors)


if __name__ == "__main__":
    asyncio.run(backfill())
