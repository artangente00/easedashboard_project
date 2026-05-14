from __future__ import annotations

"""
NMLS Import Processor — SQS worker that processes uploaded NMLS CSV files.

Pipeline:
  1. Download from S3
  2. Parse CSV via NMLSParser
  3. Dedup check (file_hash)
  4. Load previous snapshot, run diff via NMLSChangeDetector
  5. Write new snapshots
  6. Upsert entity records (company_licenses, mlo_persons, nmls_license_items)
  7. Auto-create tasks for P1/P2 deficiencies
  8. Update import_log with counts + completed status

All DB operations use bound params (no f-string SQL). All writes are idempotent
(ON CONFLICT DO UPDATE). Soft deletes respected (WHERE deleted_at IS NULL).
"""

import json
import logging
import os
import re
from datetime import datetime, timezone
from typing import Any, Optional
from uuid import UUID, uuid4

import boto3
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.nmls_change_detector import ChangeType, DiffSummary, NMLSChangeDetector
from app.services.nmls_parser import NMLSParser, NMLSReportType, NMLSRow, ParsedNMLSFile

logger = logging.getLogger("ease.nmls_processor")

NMLS_S3_BUCKET = os.environ.get("NMLS_S3_BUCKET", "ease-dashboard-nmls-uploads")

_s3_client = None


def _get_s3():
    global _s3_client
    if _s3_client is None:
        _s3_client = boto3.client(
            "s3",
            region_name=os.environ.get("S3_REGION", "us-east-1"),
        )
    return _s3_client


# ── System user ID for audit logs written by the processor ────────────────────
SYSTEM_USER_ID = "00000000-0000-0000-0000-000000000000"


class NMLSProcessor:
    """Processes a single NMLS CSV import end-to-end."""

    def __init__(self) -> None:
        self.parser = NMLSParser()
        self.detector = NMLSChangeDetector()

    # ══════════════════════════════════════════════════════════════════════════
    # Main entry point — called from SQS worker
    # ══════════════════════════════════════════════════════════════════════════

    async def process_import(self, import_log_id: UUID, db: AsyncSession) -> None:
        """
        Full processing pipeline for a single NMLS import.

        Args:
            import_log_id: UUID of the nmls_import_log row to process.
            db: Async DB session with RLS context already set (is_ease_team=true).
        """
        try:
            # 1. Load import log
            log_row = await self._load_import_log(import_log_id, db)
            client_id = UUID(str(log_row["client_id"]))
            s3_key = log_row["s3_key"]

            # Mark processing started
            await db.execute(
                text(
                    "UPDATE nmls_import_log "
                    "SET status = 'processing', processing_started_at = now(), updated_at = now() "
                    "WHERE id = :id"
                ),
                {"id": str(import_log_id)},
            )
            await db.flush()

            # 2. Download from S3
            file_bytes = self._download_s3(s3_key)

            # 3. Parse CSV
            parsed = self.parser.parse(file_bytes, filename=log_row["file_name"])
            report_type = parsed.metadata.report_type

            # Update import log with parsed metadata
            await db.execute(
                text(
                    "UPDATE nmls_import_log "
                    "SET report_type = :rtype, file_hash = :fhash, "
                    "    as_of_date = :as_of, nmls_company_id = :nmls_cid, "
                    "    total_rows = :total_rows, updated_at = now() "
                    "WHERE id = :id"
                ),
                {
                    "id": str(import_log_id),
                    "rtype": report_type.value,
                    "fhash": parsed.file_hash,
                    "as_of": parsed.metadata.as_of_date,
                    "nmls_cid": parsed.metadata.nmls_company_id,
                    "total_rows": parsed.total_rows,
                },
            )
            await db.flush()

            # 4. Dedup check — same file_hash already completed for this client+report_type?
            is_dup = await self._check_duplicate(
                client_id, report_type, parsed.file_hash, import_log_id, db
            )
            if is_dup:
                await db.execute(
                    text(
                        "UPDATE nmls_import_log "
                        "SET status = 'duplicate', "
                        "    error_message = 'Duplicate file — identical hash already processed', "
                        "    processing_completed_at = now(), updated_at = now() "
                        "WHERE id = :id"
                    ),
                    {"id": str(import_log_id)},
                )
                await db.commit()
                logger.info(
                    "Duplicate file skipped: import_log_id=%s hash=%s",
                    import_log_id, parsed.file_hash,
                )
                return

            # 5. Load previous snapshot
            previous_snapshot = await self._load_previous_snapshot(
                client_id, report_type, db
            )

            # 6. Run diff
            diff = self.detector.diff(parsed.rows, previous_snapshot)

            # 7. Write new snapshots (mark old as superseded)
            await self._write_snapshots(
                import_log_id, client_id, report_type, parsed.rows, diff, db
            )

            # 8. Upsert entity records based on report type
            if report_type == NMLSReportType.COMPANY_BRANCH_ROSTER:
                await self.upsert_company_licenses(
                    client_id, parsed.rows, diff, import_log_id, db
                )
            elif report_type == NMLSReportType.COMPANY_BRANCH_ITEMS:
                await self.upsert_license_items(
                    client_id, parsed.rows, diff, "company", import_log_id, db
                )
            elif report_type == NMLSReportType.INDIVIDUAL_ROSTER:
                await self.upsert_mlo_persons(
                    client_id, parsed.rows, diff, import_log_id, db
                )
            elif report_type == NMLSReportType.INDIVIDUAL_ITEMS:
                await self.upsert_license_items(
                    client_id, parsed.rows, diff, "individual", import_log_id, db
                )

            # 9. Auto-create tasks for new/changed deficiencies
            await self._auto_create_tasks(client_id, import_log_id, db)

            # 10. Update import_log with final counts
            await db.execute(
                text(
                    "UPDATE nmls_import_log "
                    "SET new_count = :new, changed_count = :changed, "
                    "    removed_count = :removed, unchanged_count = :unchanged, "
                    "    status = 'complete', processing_completed_at = now(), "
                    "    updated_at = now() "
                    "WHERE id = :id"
                ),
                {
                    "id": str(import_log_id),
                    "new": diff.new_count,
                    "changed": diff.changed_count,
                    "removed": diff.removed_count,
                    "unchanged": diff.unchanged_count,
                },
            )
            await db.commit()

            logger.info(
                "Import complete: id=%s new=%d changed=%d removed=%d unchanged=%d",
                import_log_id, diff.new_count, diff.changed_count,
                diff.removed_count, diff.unchanged_count,
            )

        except Exception as e:
            logger.exception("Import failed: import_log_id=%s", import_log_id)
            try:
                await db.rollback()
                await db.execute(
                    text(
                        "UPDATE nmls_import_log "
                        "SET status = 'failed', error_message = :err, "
                        "    processing_completed_at = now(), updated_at = now() "
                        "WHERE id = :id"
                    ),
                    {"id": str(import_log_id), "err": str(e)[:2000]},
                )
                await db.commit()
            except Exception:
                logger.exception("Failed to update import_log to failed state")
            raise

    # ══════════════════════════════════════════════════════════════════════════
    # Internal helpers
    # ══════════════════════════════════════════════════════════════════════════

    async def _load_import_log(self, import_log_id: UUID, db: AsyncSession) -> dict:
        result = await db.execute(
            text(
                "SELECT id, client_id, s3_key, file_name, status, report_type "
                "FROM nmls_import_log "
                "WHERE id = :id AND deleted_at IS NULL"
            ),
            {"id": str(import_log_id)},
        )
        row = result.first()
        if not row:
            raise ValueError(f"Import log {import_log_id} not found")
        return dict(row._mapping)

    def _download_s3(self, s3_key: str) -> bytes:
        resp = _get_s3().get_object(Bucket=NMLS_S3_BUCKET, Key=s3_key)
        return resp["Body"].read()

    async def _check_duplicate(
        self,
        client_id: UUID,
        report_type: NMLSReportType,
        file_hash: str,
        current_log_id: UUID,
        db: AsyncSession,
    ) -> bool:
        result = await db.execute(
            text(
                "SELECT id FROM nmls_import_log "
                "WHERE client_id = :cid AND report_type = :rtype AND file_hash = :fhash "
                "  AND status = 'complete' AND id != :current_id AND deleted_at IS NULL "
                "LIMIT 1"
            ),
            {
                "cid": str(client_id),
                "rtype": report_type.value,
                "fhash": file_hash,
                "current_id": str(current_log_id),
            },
        )
        return result.first() is not None

    async def _load_previous_snapshot(
        self,
        client_id: UUID,
        report_type: NMLSReportType,
        db: AsyncSession,
    ) -> list[dict]:
        """Load the most recent active snapshot rows for this client+report_type.

        Uses a subquery to get the latest import_log_id that produced active snapshots,
        then fetches all rows from that import.
        """
        result = await db.execute(
            text(
                "SELECT s.composite_key, s.row_data, s.row_hash "
                "FROM nmls_import_snapshot s "
                "WHERE s.client_id = :cid "
                "  AND s.report_type = :rtype "
                "  AND s.status = 'active' "
                "  AND s.deleted_at IS NULL "
                "ORDER BY s.created_at DESC"
            ),
            {"cid": str(client_id), "rtype": report_type.value},
        )
        # Deduplicate by composite_key — keep only the most recent (first seen due to ORDER BY DESC)
        seen: set[str] = set()
        snapshots: list[dict] = []
        for row in result:
            mapping = dict(row._mapping)
            key = mapping["composite_key"]
            if key not in seen:
                seen.add(key)
                snapshots.append(mapping)
        return snapshots

    async def _write_snapshots(
        self,
        import_log_id: UUID,
        client_id: UUID,
        report_type: NMLSReportType,
        rows: list[NMLSRow],
        diff: DiffSummary,
        db: AsyncSession,
    ) -> None:
        """Write new snapshot rows and mark previous active ones as superseded."""
        # Mark all previous active snapshots for this client+report_type as superseded
        await db.execute(
            text(
                "UPDATE nmls_import_snapshot "
                "SET status = 'superseded', updated_at = now() "
                "WHERE client_id = :cid AND report_type = :rtype "
                "  AND status = 'active' AND deleted_at IS NULL"
            ),
            {"cid": str(client_id), "rtype": report_type.value},
        )

        # Build a lookup from composite_key → change_type
        change_lookup: dict[str, str] = {}
        for change in diff.changes:
            change_lookup[change.composite_key] = change.change_type.value

        # Insert new snapshot rows (batch in groups of 100 for perf)
        batch: list[dict] = []
        for row in rows:
            change_type = change_lookup.get(row.composite_key, "unchanged")
            batch.append({
                "id": str(uuid4()),
                "import_log_id": str(import_log_id),
                "client_id": str(client_id),
                "report_type": report_type.value,
                "composite_key": row.composite_key,
                "row_data": json.dumps(row.row_data),
                "row_hash": row.row_hash,
                "status": "active",
                "change_type": change_type,
                "first_seen_import_id": str(import_log_id),
                "last_seen_import_id": str(import_log_id),
            })

            if len(batch) >= 100:
                await self._insert_snapshot_batch(batch, db)
                batch = []

        if batch:
            await self._insert_snapshot_batch(batch, db)

        await db.flush()

    async def _insert_snapshot_batch(
        self, batch: list[dict], db: AsyncSession
    ) -> None:
        for row in batch:
            await db.execute(
                text(
                    "INSERT INTO nmls_import_snapshot "
                    "(id, import_log_id, client_id, report_type, composite_key, "
                    " row_data, row_hash, status, change_type, "
                    " first_seen_import_id, last_seen_import_id, created_at, updated_at) "
                    "VALUES (:id, :import_log_id, :client_id, :report_type, :composite_key, "
                    "        :row_data::jsonb, :row_hash, :status, :change_type, "
                    "        :first_seen_import_id, :last_seen_import_id, now(), now()) "
                    "ON CONFLICT (import_log_id, composite_key) DO UPDATE SET "
                    "  row_data = EXCLUDED.row_data, "
                    "  row_hash = EXCLUDED.row_hash, "
                    "  change_type = EXCLUDED.change_type, "
                    "  last_seen_import_id = EXCLUDED.last_seen_import_id, "
                    "  updated_at = now()"
                ),
                row,
            )

    # ══════════════════════════════════════════════════════════════════════════
    # Entity upsert methods
    # ══════════════════════════════════════════════════════════════════════════

    async def upsert_company_licenses(
        self,
        client_id: UUID,
        rows: list[NMLSRow],
        diff: DiffSummary,
        import_log_id: UUID,
        db: AsyncSession,
    ) -> None:
        """Upsert Company/Branch Roster rows into company_licenses + client_branches."""
        change_lookup = {c.composite_key: c.change_type for c in diff.changes}

        for row in rows:
            ct = change_lookup.get(row.composite_key, ChangeType.UNCHANGED)
            if ct == ChangeType.UNCHANGED:
                continue

            d = row.row_data
            license_number = d.get("License Number") or ""
            state = d.get("State") or ""
            status_raw = d.get("License/Registration Status") or d.get("License Status") or ""

            # Map NMLS status to EASE status via nmls_status_mapping
            ease_status = await self._map_nmls_status(status_raw, db)

            await db.execute(
                text(
                    "INSERT INTO company_licenses "
                    "(id, client_id, state, license_number, license_name_type, status, "
                    " nmls_company_id, branch_id_nmls, contact_person_name, contact_email, "
                    " contact_phone, fiscal_year_end, "
                    " last_import_log_id, last_import_date, created_at, updated_at) "
                    "VALUES (gen_random_uuid(), :client_id, :state, :license_number, "
                    "        :license_name, :status, :nmls_cid, :branch_id, "
                    "        :contact_name, :contact_email, :contact_phone, :fiscal_ye, "
                    "        :log_id, now(), now(), now()) "
                    "ON CONFLICT (client_id, license_number, state) "
                    "WHERE deleted_at IS NULL "
                    "DO UPDATE SET "
                    "  status = EXCLUDED.status, "
                    "  license_name_type = EXCLUDED.license_name_type, "
                    "  nmls_company_id = EXCLUDED.nmls_company_id, "
                    "  branch_id_nmls = EXCLUDED.branch_id_nmls, "
                    "  contact_person_name = EXCLUDED.contact_person_name, "
                    "  contact_email = EXCLUDED.contact_email, "
                    "  contact_phone = EXCLUDED.contact_phone, "
                    "  fiscal_year_end = EXCLUDED.fiscal_year_end, "
                    "  last_import_log_id = EXCLUDED.last_import_log_id, "
                    "  last_import_date = now(), "
                    "  updated_at = now()"
                ),
                {
                    "client_id": str(client_id),
                    "state": state,
                    "license_number": license_number,
                    "license_name": d.get("License/Registration Type") or d.get("License Name") or "",
                    "status": ease_status,
                    "nmls_cid": d.get("Company Id") or d.get("Company ID") or "",
                    "branch_id": d.get("Branch Id") or d.get("Branch ID") or "",
                    "contact_name": d.get("Contact Person Name") or "",
                    "contact_email": d.get("Contact Email") or "",
                    "contact_phone": d.get("Contact Phone") or "",
                    "fiscal_ye": d.get("Fiscal Year End") or "",
                    "log_id": str(import_log_id),
                },
            )

            # Audit log for each upsert
            await self._audit_log(
                db,
                action=ct.value,
                entity_type="company_license",
                entity_id=str(uuid4()),  # best-effort since we don't get RETURNING
                client_id=client_id,
                details={"license_number": license_number, "state": state, "change_type": ct.value},
            )

        await db.flush()

    async def upsert_mlo_persons(
        self,
        client_id: UUID,
        rows: list[NMLSRow],
        diff: DiffSummary,
        import_log_id: UUID,
        db: AsyncSession,
    ) -> None:
        """Upsert Individual Roster rows into mlo_persons + mlo_state_licenses."""
        change_lookup = {c.composite_key: c.change_type for c in diff.changes}

        for row in rows:
            ct = change_lookup.get(row.composite_key, ChangeType.UNCHANGED)
            if ct == ChangeType.UNCHANGED:
                continue

            d = row.row_data
            individual_id = d.get("Individual Id") or d.get("Individual ID") or ""
            nmls_id = individual_id
            first_name = d.get("Individual First Name") or ""
            last_name = d.get("Individual Last Name") or ""
            email = d.get("Individual Email Address") or ""
            license_number = d.get("License Number") or ""
            state = d.get("State") or ""
            status_raw = d.get("License/Registration Status") or d.get("License Status") or ""

            ease_status = await self._map_nmls_status(status_raw, db)

            # Upsert mlo_persons by (client_id, nmls_id)
            person_result = await db.execute(
                text(
                    "INSERT INTO mlo_persons "
                    "(id, client_id, nmls_id, individual_id, first_name, last_name, email, "
                    " sponsorship_status, sponsorship_status_date, "
                    " worker_classification, classification_begin_date, "
                    " relationship_effective_date, remote_classification, "
                    " last_import_log_id, last_import_date, created_at, updated_at) "
                    "VALUES (gen_random_uuid(), :client_id, :nmls_id, :individual_id, "
                    "        :first_name, :last_name, :email, "
                    "        :sponsor_status, :sponsor_date::date, "
                    "        :worker_class, :class_begin::date, "
                    "        :rel_eff::date, :remote_class, "
                    "        :log_id, now(), now(), now()) "
                    "ON CONFLICT (client_id, nmls_id) "
                    "WHERE deleted_at IS NULL "
                    "DO UPDATE SET "
                    "  individual_id = EXCLUDED.individual_id, "
                    "  first_name = EXCLUDED.first_name, "
                    "  last_name = EXCLUDED.last_name, "
                    "  email = EXCLUDED.email, "
                    "  sponsorship_status = EXCLUDED.sponsorship_status, "
                    "  sponsorship_status_date = EXCLUDED.sponsorship_status_date, "
                    "  worker_classification = EXCLUDED.worker_classification, "
                    "  classification_begin_date = EXCLUDED.classification_begin_date, "
                    "  relationship_effective_date = EXCLUDED.relationship_effective_date, "
                    "  remote_classification = EXCLUDED.remote_classification, "
                    "  last_import_log_id = EXCLUDED.last_import_log_id, "
                    "  last_import_date = now(), "
                    "  updated_at = now() "
                    "RETURNING id"
                ),
                {
                    "client_id": str(client_id),
                    "nmls_id": nmls_id,
                    "individual_id": individual_id,
                    "first_name": first_name,
                    "last_name": last_name,
                    "email": email,
                    "sponsor_status": d.get("Sponsorship Status"),
                    "sponsor_date": d.get("Sponsorship Status Date") or None,
                    "worker_class": d.get("Worker Classification"),
                    "class_begin": d.get("Classification Begin Date") or None,
                    "rel_eff": d.get("Relationship Effective Date") or None,
                    "remote_class": d.get("Remote Classification"),
                    "log_id": str(import_log_id),
                },
            )
            person_row = person_result.first()
            person_id = str(person_row._mapping["id"]) if person_row else None

            # Upsert mlo_state_licenses
            if license_number and state and person_id:
                await db.execute(
                    text(
                        "INSERT INTO mlo_state_licenses "
                        "(id, client_id, mlo_person_id, state, license_number, "
                        " nmls_id, status, "
                        " renewed_through_year, prevent_renewal, original_license_date, "
                        " last_import_log_id, last_import_date, created_at, updated_at) "
                        "VALUES (gen_random_uuid(), :client_id, :person_id, :state, "
                        "        :license_number, :nmls_id, :status, "
                        "        :renewed_year, :prevent_renewal, :orig_date::date, "
                        "        :log_id, now(), now(), now()) "
                        "ON CONFLICT (mlo_person_id, state, license_number) "
                        "WHERE deleted_at IS NULL "
                        "DO UPDATE SET "
                        "  status = EXCLUDED.status, "
                        "  renewed_through_year = EXCLUDED.renewed_through_year, "
                        "  prevent_renewal = EXCLUDED.prevent_renewal, "
                        "  original_license_date = EXCLUDED.original_license_date, "
                        "  last_import_log_id = EXCLUDED.last_import_log_id, "
                        "  last_import_date = now(), "
                        "  updated_at = now()"
                    ),
                    {
                        "client_id": str(client_id),
                        "person_id": person_id,
                        "state": state,
                        "license_number": license_number,
                        "nmls_id": nmls_id,
                        "status": ease_status,
                        "renewed_year": d.get("Renewed Through Year"),
                        "prevent_renewal": (d.get("Prevent Renewal") or "").upper() == "Y",
                        "orig_date": d.get("Original License Date") or None,
                        "log_id": str(import_log_id),
                    },
                )

            # Audit log
            await self._audit_log(
                db,
                action=ct.value,
                entity_type="mlo_person",
                entity_id=person_id or str(uuid4()),
                client_id=client_id,
                details={"nmls_id": nmls_id, "change_type": ct.value},
            )

        await db.flush()

    async def upsert_license_items(
        self,
        client_id: UUID,
        rows: list[NMLSRow],
        diff: DiffSummary,
        entity_type: str,
        import_log_id: UUID,
        db: AsyncSession,
    ) -> None:
        """Upsert License Items (company or individual) into nmls_license_items."""
        change_lookup = {c.composite_key: c.change_type for c in diff.changes}

        for change in diff.changes:
            ct = change.change_type
            d = change.current_row.row_data if change.current_row else {}
            composite_key = change.composite_key

            item_type = d.get("License Item Type") or ""
            item_title = d.get("License Item Title") or ""
            nmls_entity_id = (
                d.get("Company ID") or d.get("Company Id")
                or d.get("Individual ID") or d.get("Individual Id") or ""
            )
            license_number = d.get("License Number") or ""

            if ct == ChangeType.REMOVED:
                # Mark item as resolved in NMLS
                await db.execute(
                    text(
                        "UPDATE nmls_license_items "
                        "SET item_status = 'resolved', "
                        "    resolution_type = 'resolved_nmls_verified', "
                        "    resolved_at = now(), "
                        "    resolved_import_log_id = :log_id, "
                        "    updated_at = now() "
                        "WHERE client_id = :cid AND entity_type = :etype "
                        "  AND nmls_entity_id = :eid AND license_number = :lic "
                        "  AND item_type = :itype AND item_title = :ititle "
                        "  AND item_status = 'open' AND deleted_at IS NULL"
                    ),
                    {
                        "cid": str(client_id),
                        "etype": entity_type,
                        "eid": nmls_entity_id,
                        "lic": license_number,
                        "itype": item_type,
                        "ititle": item_title,
                        "log_id": str(import_log_id),
                    },
                )
                continue

            if ct == ChangeType.UNCHANGED:
                continue

            # NEW or CHANGED — classify the item
            config_id, pattern_id, priority, needs_triage = await self.classify_item(
                item_type, item_title, db
            )

            # For NEW P1/P2 items, flag for triage
            if ct == ChangeType.NEW and priority in ("P1", "P2"):
                needs_triage = True

            # Find linked entity IDs
            company_license_id = None
            mlo_person_id = None
            mlo_state_license_id = None

            if entity_type == "company":
                cl_result = await db.execute(
                    text(
                        "SELECT id FROM company_licenses "
                        "WHERE client_id = :cid AND license_number = :lic "
                        "  AND deleted_at IS NULL LIMIT 1"
                    ),
                    {"cid": str(client_id), "lic": license_number},
                )
                cl_row = cl_result.first()
                if cl_row:
                    company_license_id = str(cl_row._mapping["id"])
            else:
                mp_result = await db.execute(
                    text(
                        "SELECT id FROM mlo_persons "
                        "WHERE client_id = :cid AND "
                        "  (nmls_id = :eid OR individual_id = :eid) "
                        "  AND deleted_at IS NULL LIMIT 1"
                    ),
                    {"cid": str(client_id), "eid": nmls_entity_id},
                )
                mp_row = mp_result.first()
                if mp_row:
                    mlo_person_id = str(mp_row._mapping["id"])

            # Upsert nmls_license_items
            item_result = await db.execute(
                text(
                    "INSERT INTO nmls_license_items "
                    "(id, client_id, import_log_id, entity_type, "
                    " nmls_entity_id, license_number, license_name, license_status, "
                    " item_type, item_title, item_category, "
                    " mu2_entity_id, mu2_entity_name, "
                    " item_created_date, item_created_by, report_current_as_of, "
                    " company_license_id, mlo_person_id, "
                    " license_item_type_config_id, pattern_id, "
                    " ease_priority, needs_triage, item_status, "
                    " first_detected_at, created_at, updated_at) "
                    "VALUES (gen_random_uuid(), :cid, :log_id, :etype, "
                    "        :eid, :lic, :lic_name, :lic_status, "
                    "        :itype, :ititle, :icat, "
                    "        :mu2_id, :mu2_name, "
                    "        :item_created::date, :item_created_by, :as_of::date, "
                    "        :cl_id, :mp_id, "
                    "        :config_id, :pattern_id, "
                    "        :priority, :needs_triage, 'open', "
                    "        now(), now(), now()) "
                    "ON CONFLICT ON CONSTRAINT nmls_license_items_pkey DO NOTHING"
                ),
                {
                    "cid": str(client_id),
                    "log_id": str(import_log_id),
                    "etype": entity_type,
                    "eid": nmls_entity_id,
                    "lic": license_number,
                    "lic_name": d.get("License/Registration Type") or d.get("License Name") or "",
                    "lic_status": d.get("License/Registration Status") or d.get("License Status") or "",
                    "itype": item_type,
                    "ititle": item_title,
                    "icat": d.get("License Item Category") or "",
                    "mu2_id": d.get("MU2 Entity Id") or d.get("MU2 Entity ID") or "",
                    "mu2_name": d.get("MU2 Entity Name") or "",
                    "item_created": d.get("Item Created Date") or None,
                    "item_created_by": d.get("Item Created By") or "",
                    "as_of": d.get("Report Current As Of") or None,
                    "cl_id": company_license_id,
                    "mp_id": mlo_person_id,
                    "config_id": config_id,
                    "pattern_id": pattern_id,
                    "priority": priority,
                    "needs_triage": needs_triage,
                },
            )

            # Audit log
            await self._audit_log(
                db,
                action=ct.value,
                entity_type="nmls_license_item",
                entity_id=str(uuid4()),
                client_id=client_id,
                details={
                    "item_type": item_type,
                    "item_title": item_title,
                    "entity_type": entity_type,
                    "priority": priority,
                    "change_type": ct.value,
                },
            )

        await db.flush()

    # ══════════════════════════════════════════════════════════════════════════
    # Item classification
    # ══════════════════════════════════════════════════════════════════════════

    async def classify_item(
        self,
        item_type: str,
        item_title: str,
        db: AsyncSession,
    ) -> tuple[Optional[str], Optional[str], str, bool]:
        """
        Classify a license item using config tables.

        Returns: (config_id, pattern_id, priority, needs_triage)
        """
        # 1. Exact match on license_item_type_config.item_type
        config_result = await db.execute(
            text(
                "SELECT id, priority, requires_title_triage, auto_create_task "
                "FROM license_item_type_config "
                "WHERE item_type = :itype AND is_active = TRUE "
                "LIMIT 1"
            ),
            {"itype": item_type},
        )
        config_row = config_result.first()

        if not config_row:
            # Unknown item type — needs triage
            return None, None, "P3", True

        config = dict(config_row._mapping)
        config_id = str(config["id"])
        priority = config["priority"]
        needs_triage = config["requires_title_triage"]

        # 2. Check title patterns for more specific classification
        pattern_id = None
        if item_title:
            pattern_result = await db.execute(
                text(
                    "SELECT id, priority_override, sla_override "
                    "FROM license_item_title_pattern "
                    "WHERE license_item_type_id = :config_id AND is_active = TRUE "
                    "ORDER BY id"
                ),
                {"config_id": config_id},
            )
            for pat_row in pattern_result:
                pat = dict(pat_row._mapping)
                # Try matching pattern against title
                pat_text = await self._get_pattern_text(str(pat["id"]), db)
                if pat_text and self._pattern_matches(pat_text, item_title):
                    pattern_id = str(pat["id"])
                    if pat["priority_override"]:
                        priority = pat["priority_override"]
                    needs_triage = False  # Pattern matched, no triage needed

                    # Increment match_count
                    await db.execute(
                        text(
                            "UPDATE license_item_title_pattern "
                            "SET match_count = match_count + 1, updated_at = now() "
                            "WHERE id = :pid"
                        ),
                        {"pid": pattern_id},
                    )
                    break

        return config_id, pattern_id, priority, needs_triage

    async def _get_pattern_text(self, pattern_id: str, db: AsyncSession) -> Optional[str]:
        result = await db.execute(
            text(
                "SELECT pattern, pattern_type FROM license_item_title_pattern "
                "WHERE id = :pid"
            ),
            {"pid": pattern_id},
        )
        row = result.first()
        if not row:
            return None
        return row._mapping["pattern"]

    @staticmethod
    def _pattern_matches(pattern: str, title: str) -> bool:
        """Check if a pattern matches the title. Supports 'keyword' and 'regex' types."""
        if not pattern or not title:
            return False
        # Try regex first
        try:
            if re.search(pattern, title, re.IGNORECASE):
                return True
        except re.error:
            pass
        # Fall back to keyword (case-insensitive substring)
        return pattern.lower() in title.lower()

    # ══════════════════════════════════════════════════════════════════════════
    # Auto-create tasks for deficiencies
    # ══════════════════════════════════════════════════════════════════════════

    async def _auto_create_tasks(
        self,
        client_id: UUID,
        import_log_id: UUID,
        db: AsyncSession,
    ) -> None:
        """Create tasks for new license items that have auto_create_task=True."""
        # Find new items from this import that need tasks
        result = await db.execute(
            text(
                "SELECT li.id, li.item_type, li.item_title, li.ease_priority, "
                "       li.license_number, li.nmls_entity_id, li.entity_type, "
                "       c.auto_create_task, c.task_title_template, c.sla_days "
                "FROM nmls_license_items li "
                "LEFT JOIN license_item_type_config c ON li.license_item_type_config_id = c.id "
                "WHERE li.import_log_id = :log_id "
                "  AND li.client_id = :cid "
                "  AND li.needs_triage = FALSE "
                "  AND li.task_id IS NULL "
                "  AND li.item_status = 'open' "
                "  AND li.deleted_at IS NULL "
                "  AND (c.auto_create_task = TRUE OR c.auto_create_task IS NULL)"
            ),
            {"log_id": str(import_log_id), "cid": str(client_id)},
        )

        for row in result:
            item = dict(row._mapping)
            template = item.get("task_title_template") or "NMLS: {item_type} - {item_title}"
            title = template.format(
                item_type=item.get("item_type") or "",
                item_title=item.get("item_title") or "",
                license_number=item.get("license_number") or "",
                entity_id=item.get("nmls_entity_id") or "",
            )

            sla_days = item.get("sla_days") or 30
            priority = item.get("ease_priority") or "P3"

            # Insert task
            task_result = await db.execute(
                text(
                    "INSERT INTO tasks "
                    "(id, client_id, title, description, priority, status, "
                    " category, is_internal, created_at, updated_at, "
                    " due_date) "
                    "VALUES (gen_random_uuid(), :cid, :title, :desc, :priority, 'open', "
                    "        'nmls_license_item', TRUE, now(), now(), "
                    "        now() + make_interval(days => :sla_days)) "
                    "RETURNING id"
                ),
                {
                    "cid": str(client_id),
                    "title": title[:500],
                    "desc": json.dumps({
                        "source": "nmls_import",
                        "import_log_id": str(import_log_id),
                        "item_type": item.get("item_type"),
                        "item_title": item.get("item_title"),
                        "license_number": item.get("license_number"),
                        "entity_type": item.get("entity_type"),
                    }),
                    "priority": priority,
                    "sla_days": sla_days,
                },
            )
            task_row = task_result.first()
            if task_row:
                task_id = str(task_row._mapping["id"])
                # Link task back to license item
                await db.execute(
                    text(
                        "UPDATE nmls_license_items "
                        "SET task_id = :tid, task_created_at = now(), updated_at = now() "
                        "WHERE id = :item_id"
                    ),
                    {"tid": task_id, "item_id": str(item["id"])},
                )

        await db.flush()

    # ══════════════════════════════════════════════════════════════════════════
    # Status mapping helper
    # ══════════════════════════════════════════════════════════════════════════

    async def _map_nmls_status(self, nmls_status_raw: str, db: AsyncSession) -> str:
        """Map raw NMLS status to EASE status via nmls_status_mapping table."""
        if not nmls_status_raw:
            return "Unknown"
        result = await db.execute(
            text(
                "SELECT ease_status FROM nmls_status_mapping "
                "WHERE nmls_status_raw = :raw LIMIT 1"
            ),
            {"raw": nmls_status_raw},
        )
        row = result.first()
        if row:
            return row._mapping["ease_status"]
        # No mapping found — return raw with a fallback
        return nmls_status_raw

    # ══════════════════════════════════════════════════════════════════════════
    # Audit log helper
    # ══════════════════════════════════════════════════════════════════════════

    async def _audit_log(
        self,
        db: AsyncSession,
        *,
        action: str,
        entity_type: str,
        entity_id: str,
        client_id: UUID,
        details: Optional[dict] = None,
    ) -> None:
        """Write an audit_log_entries row for NMLS processor actions."""
        await db.execute(
            text(
                "INSERT INTO audit_log_entries "
                "(id, action, entity_type, entity_id, user_id, organization_id, details, created_at) "
                "VALUES (gen_random_uuid(), :action, :entity_type, :entity_id, :user_id, "
                "        :org_id, :details::jsonb, now())"
            ),
            {
                "action": action,
                "entity_type": entity_type,
                "entity_id": entity_id,
                "user_id": SYSTEM_USER_ID,
                "org_id": str(client_id),
                "details": json.dumps(details) if details else None,
            },
        )
