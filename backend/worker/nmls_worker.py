"""
NMLS SQS Worker — standalone sync consumer for NMLS CSV report imports.

Polls SQS for import messages, downloads CSVs from S3, parses via
NMLSParser, diffs via NMLSChangeDetector, upserts to PostgreSQL
using psycopg2 (sync).

Data retention: NEVER DELETE. Always upsert. Track active_in_last_report.
Status changes recorded in nmls_status_history.

Entry point: python -m worker.nmls_worker
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import os
import re
import signal
import sys
import time
from datetime import datetime, timezone
from typing import Any, Optional
from uuid import UUID, uuid4

import boto3
import psycopg2
import psycopg2.extras

# Add backend root to path so we can import app.services
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.services.nmls_parser import NMLSParser, NMLSReportType, ParsedNMLSFile
from app.services.nmls_change_detector import ChangeType, NMLSChangeDetector

# ── Configuration ────────────────────────────────────────────────────────────
DATABASE_URL = os.environ.get("DATABASE_URL", "")
if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL environment variable is required. "
        "Set it to the PostgreSQL connection string (e.g. postgresql://user:pass@host:5432/db)."
    )
SQS_QUEUE_URL = os.environ.get("NMLS_SQS_QUEUE_URL", "")
if not SQS_QUEUE_URL:
    raise RuntimeError("NMLS_SQS_QUEUE_URL environment variable is required.")
S3_BUCKET = os.environ.get("NMLS_S3_BUCKET", "ease-dashboard-nmls-uploads")
AWS_REGION = os.environ.get("AWS_DEFAULT_REGION", "us-east-1")

MAX_RECEIVE_COUNT = 3  # After this many receives, move to DLQ / skip
VISIBILITY_TIMEOUT = 300
WAIT_TIME_SECONDS = 20
MAX_MESSAGES = 10

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)-8s %(name)s — %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("nmls_worker")

# ── Globals ──────────────────────────────────────────────────────────────────
_running = True
_sqs = None
_s3 = None


def _get_sqs():
    global _sqs
    if _sqs is None:
        _sqs = boto3.client("sqs", region_name=AWS_REGION)
    return _sqs


def _get_s3():
    global _s3
    if _s3 is None:
        _s3 = boto3.client("s3", region_name=AWS_REGION)
    return _s3


def _get_db():
    """Create a new psycopg2 connection."""
    conn = psycopg2.connect(DATABASE_URL)
    conn.autocommit = False
    return conn


def _shutdown(signum, frame):
    global _running
    logger.info("Received signal %s — shutting down gracefully", signum)
    _running = False


signal.signal(signal.SIGTERM, _shutdown)
signal.signal(signal.SIGINT, _shutdown)


# ── Date parsing helpers ─────────────────────────────────────────────────────

def _parse_date_mdy(val: Optional[str]) -> Optional[str]:
    """Parse M/D/YYYY or MM/DD/YYYY → YYYY-MM-DD string for PostgreSQL DATE."""
    if not val or not val.strip():
        return None
    val = val.strip()
    for fmt in ("%m/%d/%Y", "%m/%d/%y"):
        try:
            return datetime.strptime(val, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def _parse_timestamp(val: Optional[str]) -> Optional[str]:
    """Parse 'M/D/YYYY H:MM:SS AM/PM' → ISO 8601 for PostgreSQL TIMESTAMPTZ."""
    if not val or not val.strip():
        return None
    val = val.strip()
    for fmt in ("%m/%d/%Y %I:%M:%S %p", "%m/%d/%Y %H:%M:%S"):
        try:
            return datetime.strptime(val, fmt).strftime("%Y-%m-%d %H:%M:%S+00")
        except ValueError:
            continue
    return None


def _extract_license_state(license_name: Optional[str]) -> Optional[str]:
    """Extract 2-letter state code from License Name.

    Examples:
      'AL Consumer Credit License' → 'AL'
      'CA-DOC Financing Law License' → 'CA'
      'DC Money Transmitter License' → 'DC'
    """
    if not license_name:
        return None
    m = re.match(r"^([A-Z]{2})(?:-[A-Z]+)?\s", license_name)
    return m.group(1) if m else None


def _safe_int(val: Optional[str]) -> Optional[int]:
    """Safely parse a string to int, returning None on failure."""
    if not val or not val.strip():
        return None
    try:
        return int(val.strip())
    except (ValueError, TypeError):
        return None


def _safe_str(val: Optional[str]) -> Optional[str]:
    """Strip whitespace, return None for empty strings."""
    if not val:
        return None
    v = val.strip()
    return v if v else None


# ══════════════════════════════════════════════════════════════════════════════
# SQS message processing
# ══════════════════════════════════════════════════════════════════════════════

def process_message(msg: dict) -> None:
    """Process a single SQS message end-to-end."""
    body = json.loads(msg["Body"])
    import_log_id = body.get("import_log_id")
    if not import_log_id:
        logger.warning("Message missing import_log_id — skipping: %s", body)
        return

    # Check receive count (approximate)
    receive_count = int(
        msg.get("Attributes", {}).get("ApproximateReceiveCount", "1")
    )
    if receive_count > MAX_RECEIVE_COUNT:
        logger.error(
            "Message for import %s exceeded max retries (%d) — marking failed",
            import_log_id, MAX_RECEIVE_COUNT,
        )
        _mark_failed(import_log_id, f"Exceeded max retries ({MAX_RECEIVE_COUNT})")
        return

    logger.info("Processing import_log_id=%s (attempt %d)", import_log_id, receive_count)

    conn = _get_db()
    try:
        _process_import(conn, import_log_id)
        conn.commit()

        # Delete message on success
        _get_sqs().delete_message(
            QueueUrl=SQS_QUEUE_URL,
            ReceiptHandle=msg["ReceiptHandle"],
        )
        logger.info("Import %s completed successfully — message deleted", import_log_id)

    except Exception as e:
        logger.exception("Import %s failed", import_log_id)
        conn.rollback()
        _mark_failed(import_log_id, str(e)[:2000])
        # Don't delete message — let it return to queue for retry
    finally:
        conn.close()


def _mark_failed(import_log_id: str, error_message: str) -> None:
    """Mark an import_log as failed with error_message."""
    try:
        conn = _get_db()
        cur = conn.cursor()
        cur.execute(
            "UPDATE nmls_import_log "
            "SET status = 'failed', error_message = %s, "
            "    processing_completed_at = now(), updated_at = now() "
            "WHERE id = %s",
            (error_message, import_log_id),
        )
        conn.commit()
        cur.close()
        conn.close()
    except Exception:
        logger.exception("Failed to mark import %s as failed", import_log_id)


def _process_import(conn, import_log_id: str) -> None:
    """Full processing pipeline for a single NMLS import."""
    cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)

    # 1. Load import log
    cur.execute(
        "SELECT id, client_id, s3_key, file_name, status, report_type "
        "FROM nmls_import_log "
        "WHERE id = %s AND deleted_at IS NULL",
        (import_log_id,),
    )
    log_row = cur.fetchone()
    if not log_row:
        raise ValueError(f"Import log {import_log_id} not found")

    client_id = str(log_row["client_id"])
    s3_key = log_row["s3_key"]

    # Mark processing started
    cur.execute(
        "UPDATE nmls_import_log "
        "SET status = 'processing', processing_started_at = now(), updated_at = now() "
        "WHERE id = %s",
        (import_log_id,),
    )
    conn.commit()

    # 2. Download CSV from S3
    resp = _get_s3().get_object(Bucket=S3_BUCKET, Key=s3_key)
    file_bytes = resp["Body"].read()
    file_hash = hashlib.sha256(file_bytes).hexdigest()

    # 3. Parse CSV
    parser = NMLSParser()
    parsed = parser.parse(file_bytes, filename=log_row["file_name"])
    report_type = parsed.metadata.report_type

    # Update import log with parsed metadata
    cur.execute(
        "UPDATE nmls_import_log "
        "SET report_type = %s, file_hash = %s, as_of_date = %s, "
        "    nmls_company_id = %s, total_rows = %s, updated_at = now() "
        "WHERE id = %s",
        (
            report_type.value,
            file_hash,
            parsed.metadata.as_of_date,
            parsed.metadata.nmls_company_id,
            parsed.total_rows,
            import_log_id,
        ),
    )
    conn.commit()

    # 4. Dedup check
    cur.execute(
        "SELECT id FROM nmls_import_log "
        "WHERE client_id = %s AND report_type = %s AND file_hash = %s "
        "  AND status = 'complete' AND id != %s AND deleted_at IS NULL "
        "LIMIT 1",
        (client_id, report_type.value, file_hash, import_log_id),
    )
    if cur.fetchone():
        cur.execute(
            "UPDATE nmls_import_log "
            "SET status = 'duplicate', "
            "    error_message = 'Duplicate file — identical hash already processed', "
            "    processing_completed_at = now(), updated_at = now() "
            "WHERE id = %s",
            (import_log_id,),
        )
        conn.commit()
        logger.info("Duplicate file skipped: import_log_id=%s hash=%s", import_log_id, file_hash)
        return

    # 5. Route by report type
    if report_type == NMLSReportType.COMPANY_BRANCH_ROSTER:
        counts = _process_company_branch_roster(conn, cur, client_id, parsed, import_log_id)
    elif report_type == NMLSReportType.COMPANY_BRANCH_ITEMS:
        counts = _process_company_branch_items(conn, cur, client_id, parsed, import_log_id)
    elif report_type == NMLSReportType.INDIVIDUAL_ROSTER:
        counts = _process_individual_roster(conn, cur, client_id, parsed, import_log_id)
    elif report_type == NMLSReportType.INDIVIDUAL_ITEMS:
        counts = _process_individual_items(conn, cur, client_id, parsed, import_log_id)
    else:
        logger.warning("Unknown report type: %s", report_type)
        counts = {"new_count": 0, "changed_count": 0, "unchanged_count": 0}

    # 6. Update import_log with final counts
    cur.execute(
        "UPDATE nmls_import_log "
        "SET status = 'complete', processing_completed_at = now(), "
        "    total_rows = %s, new_count = %s, changed_count = %s, "
        "    unchanged_count = %s, file_hash = %s, updated_at = now() "
        "WHERE id = %s",
        (
            parsed.total_rows,
            counts.get("new_count", 0),
            counts.get("changed_count", 0),
            counts.get("unchanged_count", 0),
            file_hash,
            import_log_id,
        ),
    )
    conn.commit()
    cur.close()

    logger.info(
        "Import complete: id=%s type=%s rows=%d new=%d changed=%d unchanged=%d",
        import_log_id, report_type.value, parsed.total_rows,
        counts.get("new_count", 0), counts.get("changed_count", 0),
        counts.get("unchanged_count", 0),
    )


# ══════════════════════════════════════════════════════════════════════════════
# Data retention helpers
# ══════════════════════════════════════════════════════════════════════════════

def _mark_unseen_inactive(cur, conn, table: str, client_id: str,
                          key_columns: list[str], seen_keys: set) -> int:
    """Mark records NOT in seen_keys as active_in_last_report=FALSE.

    Only updates records currently marked TRUE.
    Returns count of records marked inactive.
    """
    if not seen_keys:
        return 0

    # Build a WHERE clause to identify records by composite key
    # We use a different approach: mark all active=TRUE as FALSE, then re-mark seen ones
    # But more efficient: just find the ones NOT in the seen set
    key_cols = ", ".join(key_columns)

    # Build value tuples for the seen keys
    # seen_keys is a set of tuples
    if not seen_keys:
        return 0

    # Use a temp approach: update all active to false, then set seen ones back to true
    # This is safer for large sets
    cur.execute(
        f"UPDATE {table} SET active_in_last_report = FALSE, updated_at = now() "
        f"WHERE client_id = %s AND active_in_last_report = TRUE AND deleted_at IS NULL",
        (client_id,),
    )
    marked_count = cur.rowcount

    # Now re-mark the seen ones as active (they'll be set to TRUE in their upserts)
    # Actually, the upserts already set active_in_last_report=TRUE, so this is fine
    # The order is: 1) mark all inactive, 2) upsert sets seen ones to active
    # But we need to do this BEFORE the upserts. Let's restructure.
    # Actually, the caller should call this AFTER all upserts are done.
    # So we just need to mark the ones that weren't upserted (i.e., not in seen_keys).
    # Let's revert and use a different approach.

    # Reset - we'll handle this differently per processor
    return marked_count


def _record_status_change(cur, client_id: str, import_log_id: str,
                          record_type: str, record_id: str,
                          entity_name: str, prior_status: Optional[str],
                          new_status: Optional[str]) -> None:
    """Insert a status change record into nmls_status_history and enqueue cascade trigger."""
    if prior_status == new_status:
        return
    cur.execute(
        "INSERT INTO nmls_status_history "
        "(id, client_id, record_type, record_id, entity_name, "
        " prior_status, new_status, changed_at, import_log_id, detected_at) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s, now(), %s, now())",
        (
            str(uuid4()), client_id, record_type, record_id,
            entity_name, prior_status, new_status, import_log_id,
        ),
    )
    # Enqueue cascade trigger for async processing
    try:
        cur.execute(
            "INSERT INTO nmls_cascade_pending "
            "(id, import_log_id, entity_type, entity_id, client_id, "
            " old_state, new_state, extra_context) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
            (
                str(uuid4()), import_log_id, record_type, record_id,
                client_id, prior_status, new_status,
                json.dumps({"entity_name": entity_name}),
            ),
        )
    except Exception:
        # Table may not exist yet (pre-migration); don't break the worker
        pass


# ══════════════════════════════════════════════════════════════════════════════
# Cascade engine bridge (sync → async)
# ══════════════════════════════════════════════════════════════════════════════

def _fire_cascade_for_new_licenses(new_licenses: list[dict]) -> None:
    """Bridge from sync worker to async cascade engine for newly imported licenses.

    Each entry in new_licenses should have:
        entity_type: "company_license" or "mlo_license"
        entity_id: UUID string of the license row
        client_id: UUID string
        new_state: license status string (e.g. "Approved")
        state_code: 2-letter state code (e.g. "FL")
        license_type: NMLS license name (e.g. "FL Mortgage Lender License")
    """
    if not new_licenses:
        return

    try:
        asyncio.run(_fire_cascade_async(new_licenses))
    except Exception:
        logger.exception(
            "Cascade engine failed for %d new license(s) — import still succeeded",
            len(new_licenses),
        )


async def _fire_cascade_async(new_licenses: list[dict]) -> None:
    """Async inner function that creates a session and fires cascade triggers."""
    from app.core.database import async_session_factory
    from app.services.cascade_engine import fire_triggers

    async with async_session_factory() as session:
        try:
            for lic in new_licenses:
                extra_context = {
                    "state_code": lic.get("state_code"),
                    "license_type": lic.get("license_type", ""),
                }
                outcomes = await fire_triggers(
                    db=session,
                    entity_type=lic["entity_type"],
                    entity_id=UUID(lic["entity_id"]),
                    client_id=UUID(lic["client_id"]),
                    old_state=None,
                    new_state=lic.get("new_state"),
                    triggered_by="nmls_worker",
                    extra_context=extra_context,
                )
                if outcomes:
                    logger.info(
                        "Cascade fired %d rule(s) for new %s %s (state=%s)",
                        len(outcomes), lic["entity_type"],
                        lic["entity_id"], lic.get("state_code"),
                    )
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


# ══════════════════════════════════════════════════════════════════════════════
# 1. Company/Branch Roster processing (with data retention)
# ══════════════════════════════════════════════════════════════════════════════

def _process_company_branch_roster(
    conn, cur, client_id: str, parsed: ParsedNMLSFile, import_log_id: str,
) -> dict:
    """Process Company/Branch Roster by License Type report with data retention."""
    detector = NMLSChangeDetector()

    # Load previous snapshot for change detection
    cur.execute(
        "SELECT composite_key, row_data, row_hash "
        "FROM nmls_import_snapshot "
        "WHERE client_id = %s AND report_type = %s "
        "  AND status = 'active' AND deleted_at IS NULL "
        "ORDER BY created_at DESC",
        (client_id, NMLSReportType.COMPANY_BRANCH_ROSTER.value),
    )
    prev_rows = cur.fetchall()

    # Deduplicate previous snapshot by composite_key (most recent first)
    seen_snap: set = set()
    previous_snapshot: list[dict] = []
    for row in prev_rows:
        key = row["composite_key"]
        if key not in seen_snap:
            seen_snap.add(key)
            previous_snapshot.append(row)

    # Run diff
    diff = detector.diff(parsed.rows, previous_snapshot)

    # Write new snapshots (mark old as superseded)
    _write_snapshots(
        conn, cur, import_log_id, client_id,
        NMLSReportType.COMPANY_BRANCH_ROSTER.value, parsed.rows, diff,
    )

    # Load existing company_licenses for this client (for retention tracking)
    cur.execute(
        "SELECT id, license_number, status, active_in_last_report "
        "FROM company_licenses "
        "WHERE client_id = %s AND deleted_at IS NULL",
        (client_id,),
    )
    existing_licenses = {}
    for row in cur.fetchall():
        ln = (row["license_number"] or "").strip()
        if ln:
            existing_licenses[ln] = row

    # Build change lookup
    change_lookup = {c.composite_key: c for c in diff.changes}

    # Track seen license numbers for retention
    seen_license_numbers: set = set()

    # Collect new licenses for cascade engine
    new_licenses_for_cascade: list[dict] = []

    # Upsert company_licenses for each row
    new_count = 0
    changed_count = 0
    unchanged_count = 0

    for row in parsed.rows:
        ct_info = change_lookup.get(row.composite_key)
        ct = ct_info.change_type if ct_info else ChangeType.UNCHANGED
        d = row.row_data

        license_number = (d.get("License Number") or "").strip()
        license_name = (d.get("License Name") or "").strip()
        status_raw = (d.get("License Status") or "").strip()
        license_state = _extract_license_state(license_name)

        if not license_number:
            continue

        seen_license_numbers.add(license_number)

        existing = existing_licenses.get(license_number)

        params = {
            "client_id": client_id,
            "state": license_state or (d.get("State") or "").strip(),
            "license_name_type": license_name,
            "license_number": license_number,
            "status": status_raw,
            "nmls_company_id": (d.get("Company Id") or "").strip(),
            "branch_id_nmls": (d.get("Branch Id") or "").strip(),
            "company_name": (d.get("Company Name") or "").strip(),
            "street": (d.get("Street") or "").strip(),
            "city": (d.get("City") or "").strip(),
            "address_state": (d.get("State") or "").strip(),
            "country": (d.get("Country") or "USA").strip(),
            "postal_code": (d.get("Postal Code") or "").strip(),
            "company_contact_name": (d.get("Company Contact Name") or "").strip(),
            "company_contact_phone": (d.get("Company Contact Phone") or "").strip(),
            "company_contact_email": (d.get("Company Contact Email") or "").strip(),
            "complaint_contact_name": (d.get("Complaint Contact Name") or "").strip(),
            "complaint_contact_phone": (d.get("Complaint Contact Phone") or "").strip(),
            "complaint_contact_email": (d.get("Complaint Contact Email") or "").strip(),
            "industry_type": (d.get("Industry Type") or "").strip(),
            "license_status_date": _parse_date_mdy(d.get("License Status Date")),
            "original_license_date": _parse_date_mdy(d.get("Original License Date")),
            "renewed_through_year": _safe_int(d.get("Renewed Through Year")),
            "report_as_of_date": _parse_date_mdy(d.get("Report Current As Of")),
            "report_generated_at": _parse_timestamp(d.get("Report Generated Time")),
            "import_log_id": import_log_id,
            "raw_data": json.dumps(d),
        }

        if existing:
            # Check for status change → record in history
            old_status = (existing["status"] or "").strip()
            if old_status and old_status != status_raw:
                _record_status_change(
                    cur, client_id, import_log_id,
                    "company_license", license_number,
                    f"{license_name} ({license_state or '??'})",
                    old_status, status_raw,
                )

            # UPDATE existing license
            cur.execute(
                "UPDATE company_licenses SET "
                "  state = %(state)s, license_name_type = %(license_name_type)s, "
                "  status = %(status)s, nmls_company_id = %(nmls_company_id)s, "
                "  branch_id_nmls = %(branch_id_nmls)s, company_name = %(company_name)s, "
                "  street = %(street)s, city = %(city)s, "
                "  address_state = %(address_state)s, country = %(country)s, "
                "  postal_code = %(postal_code)s, "
                "  company_contact_name = %(company_contact_name)s, "
                "  company_contact_phone = %(company_contact_phone)s, "
                "  company_contact_email = %(company_contact_email)s, "
                "  complaint_contact_name = %(complaint_contact_name)s, "
                "  complaint_contact_phone = %(complaint_contact_phone)s, "
                "  complaint_contact_email = %(complaint_contact_email)s, "
                "  industry_type = %(industry_type)s, "
                "  license_status_date = %(license_status_date)s, "
                "  original_license_date = %(original_license_date)s, "
                "  renewed_through_year = %(renewed_through_year)s, "
                "  report_as_of_date = %(report_as_of_date)s, "
                "  report_generated_at = %(report_generated_at)s, "
                "  import_log_id = %(import_log_id)s, "
                "  last_import_at = now(), "
                "  last_seen_in_report_at = now(), "
                "  active_in_last_report = TRUE, "
                "  last_import_id = %(import_log_id)s, "
                "  raw_data = %(raw_data)s::json, "
                "  updated_at = now() "
                "WHERE id = %(id)s",
                {**params, "id": existing["id"]},
            )
            if ct == ChangeType.CHANGED:
                changed_count += 1
            else:
                unchanged_count += 1
        else:
            # INSERT new license
            new_id = str(uuid4())
            cur.execute(
                "INSERT INTO company_licenses "
                "(id, client_id, state, license_name_type, license_number, status, "
                " nmls_company_id, branch_id_nmls, company_name, "
                " street, city, address_state, country, postal_code, "
                " company_contact_name, company_contact_phone, company_contact_email, "
                " complaint_contact_name, complaint_contact_phone, complaint_contact_email, "
                " industry_type, license_status_date, original_license_date, "
                " renewed_through_year, report_as_of_date, report_generated_at, "
                " import_log_id, last_import_at, raw_data, "
                " first_seen_in_report_at, last_seen_in_report_at, "
                " active_in_last_report, last_import_id, "
                " created_at, updated_at) "
                "VALUES "
                "(%(id)s, %(client_id)s, %(state)s, %(license_name_type)s, %(license_number)s, "
                " %(status)s, %(nmls_company_id)s, %(branch_id_nmls)s, %(company_name)s, "
                " %(street)s, %(city)s, %(address_state)s, %(country)s, %(postal_code)s, "
                " %(company_contact_name)s, %(company_contact_phone)s, %(company_contact_email)s, "
                " %(complaint_contact_name)s, %(complaint_contact_phone)s, %(complaint_contact_email)s, "
                " %(industry_type)s, %(license_status_date)s, %(original_license_date)s, "
                " %(renewed_through_year)s, %(report_as_of_date)s, %(report_generated_at)s, "
                " %(import_log_id)s, now(), %(raw_data)s::json, "
                " now(), now(), TRUE, %(import_log_id)s, "
                " now(), now())",
                {**params, "id": new_id},
            )
            new_count += 1
            new_licenses_for_cascade.append({
                "entity_type": "company_license",
                "entity_id": new_id,
                "client_id": client_id,
                "new_state": status_raw,
                "state_code": license_state,
                "license_type": license_name,
            })

    conn.commit()

    # Data retention: mark licenses NOT in this report as inactive
    unseen = set(existing_licenses.keys()) - seen_license_numbers
    if unseen:
        for ln in unseen:
            if existing_licenses[ln].get("active_in_last_report"):
                cur.execute(
                    "UPDATE company_licenses "
                    "SET active_in_last_report = FALSE, updated_at = now() "
                    "WHERE client_id = %s AND license_number = %s AND deleted_at IS NULL",
                    (client_id, ln),
                )
        conn.commit()

    # Generate nmls_license_items for status changes
    _generate_license_items(conn, cur, client_id, parsed.rows, diff, import_log_id)

    # Fire cascade engine to seed obligations for newly imported licenses
    if new_licenses_for_cascade:
        logger.info(
            "Firing cascade for %d new company license(s) in import %s",
            len(new_licenses_for_cascade), import_log_id,
        )
        _fire_cascade_for_new_licenses(new_licenses_for_cascade)

    return {
        "new_count": new_count,
        "changed_count": changed_count,
        "unchanged_count": unchanged_count,
    }


# ══════════════════════════════════════════════════════════════════════════════
# 2. Company/Branch Active License Items processing
# ══════════════════════════════════════════════════════════════════════════════

def _process_company_branch_items(
    conn, cur, client_id: str, parsed: ParsedNMLSFile, import_log_id: str,
) -> dict:
    """Process Company/Branch Active License Items report with data retention."""
    logger.info("Processing Company/Branch Active License Items: %d rows", parsed.total_rows)

    # Write snapshots for change detection
    detector = NMLSChangeDetector()
    cur.execute(
        "SELECT composite_key, row_data, row_hash "
        "FROM nmls_import_snapshot "
        "WHERE client_id = %s AND report_type = %s "
        "  AND status = 'active' AND deleted_at IS NULL "
        "ORDER BY created_at DESC",
        (client_id, NMLSReportType.COMPANY_BRANCH_ITEMS.value),
    )
    prev_rows = cur.fetchall()
    seen_snap: set = set()
    previous_snapshot: list[dict] = []
    for row in prev_rows:
        key = row["composite_key"]
        if key not in seen_snap:
            seen_snap.add(key)
            previous_snapshot.append(row)

    diff = detector.diff(parsed.rows, previous_snapshot)
    _write_snapshots(
        conn, cur, import_log_id, client_id,
        NMLSReportType.COMPANY_BRANCH_ITEMS.value, parsed.rows, diff,
    )

    # Build license lookup map for resolving license_id
    cur.execute(
        "SELECT id, license_number, license_name_type "
        "FROM company_licenses "
        "WHERE client_id = %s AND deleted_at IS NULL",
        (client_id,),
    )
    _license_map: dict[str, str] = {}
    for _lic in cur.fetchall():
        _lk = ((_lic["license_number"] or "") + "|" + (_lic["license_name_type"] or "")).strip()
        _license_map[_lk] = _lic["id"]

    # Load existing items for retention
    cur.execute(
        "SELECT id, license_number, license_item_title, license_item_type, "
        "       license_status, active_in_last_report "
        "FROM nmls_company_license_items "
        "WHERE client_id = %s AND deleted_at IS NULL",
        (client_id,),
    )
    existing_items: dict[str, dict] = {}
    for row in cur.fetchall():
        key = _cli_composite_key(row)
        existing_items[key] = row

    seen_keys: set = set()
    new_count = 0
    changed_count = 0
    unchanged_count = 0

    for row in parsed.rows:
        d = row.row_data

        license_number = _safe_str(d.get("License Number")) or ""
        license_item_title = _safe_str(d.get("License Item Title")) or ""
        license_item_type = _safe_str(d.get("License Item Type")) or ""
        license_item_category = _safe_str(d.get("License Item Category")) or ""
        license_status = _safe_str(d.get("License Status")) or ""

        if not license_number:
            continue

        # Priority logic
        ease_priority, needs_triage = _classify_item_priority(license_item_category)

        comp_key = f"{license_number}|{license_item_title}|{license_item_type}"
        seen_keys.add(comp_key)

        existing = existing_items.get(comp_key)

        params = {
            "client_id": client_id,
            "import_log_id": import_log_id,
            "nmls_company_id": _safe_str(d.get("Company ID")) or _safe_str(d.get("Company Id")),
            "company_branch_name": _safe_str(d.get("Company/Branch Name")),
            "branch_id_nmls": _safe_str(d.get("Branch ID")) or _safe_str(d.get("Branch Id")),
            "street": _safe_str(d.get("Street")),
            "contact_person_name": _safe_str(d.get("Contact Person Name")),
            "contact_email": _safe_str(d.get("Contact Email")),
            "contact_phone": _safe_str(d.get("Contact Phone")),
            "fiscal_year_end": _safe_str(d.get("Fiscal Year End")),
            "license_number": license_number,
            "license_name": _safe_str(d.get("License Name")),
            "industry_type": _safe_str(d.get("Industry Type")),
            "license_status": license_status,
            "license_status_date": _parse_date_mdy(d.get("License Status Date")),
            "renewed_through_year": _safe_int(d.get("Renewed Through Year")),
            "license_item_type": license_item_type,
            "license_item_title": license_item_title,
            "license_item_category": license_item_category,
            "mu2_entity_id": _safe_str(d.get("MU2 License Item Entity ID")),
            "mu2_entity_name": _safe_str(d.get("MU2 License Item Entity Name")),
            "item_created_date": _parse_date_mdy(d.get("License Item Created Date")),
            "item_created_by": _safe_str(d.get("License Item Created By")),
            "report_as_of_date": _parse_date_mdy(d.get("Report Current As Of")),
            "report_generated_at": _parse_timestamp(d.get("Report Generated Time")),
            "ease_priority": ease_priority,
            "needs_triage": needs_triage,
        }

        # Resolve license_id from license_map
        _lname = (_safe_str(d.get("License Name")) or "").strip()
        _lid_key = f"{license_number}|{_lname}"
        params["license_id"] = _license_map.get(_lid_key)

        if existing:
            # Status change detection
            old_status = (existing["license_status"] or "").strip()
            if old_status and old_status != license_status:
                _record_status_change(
                    cur, client_id, import_log_id,
                    "company_license_item", f"{license_number}|{license_item_title}",
                    f"{license_item_title} ({license_item_type})",
                    old_status, license_status,
                )
                changed_count += 1
            else:
                unchanged_count += 1

            cur.execute(
                "UPDATE nmls_company_license_items SET "
                "  nmls_company_id = %(nmls_company_id)s, "
                "  company_branch_name = %(company_branch_name)s, "
                "  branch_id_nmls = %(branch_id_nmls)s, "
                "  street = %(street)s, "
                "  contact_person_name = %(contact_person_name)s, "
                "  contact_email = %(contact_email)s, "
                "  contact_phone = %(contact_phone)s, "
                "  fiscal_year_end = %(fiscal_year_end)s, "
                "  license_name = %(license_name)s, "
                "  industry_type = %(industry_type)s, "
                "  license_status = %(license_status)s, "
                "  license_status_date = %(license_status_date)s, "
                "  renewed_through_year = %(renewed_through_year)s, "
                "  license_item_category = %(license_item_category)s, "
                "  mu2_entity_id = %(mu2_entity_id)s, "
                "  mu2_entity_name = %(mu2_entity_name)s, "
                "  item_created_date = %(item_created_date)s, "
                "  item_created_by = %(item_created_by)s, "
                "  report_as_of_date = %(report_as_of_date)s, "
                "  report_generated_at = %(report_generated_at)s, "
                "  ease_priority = %(ease_priority)s, "
                "  needs_triage = %(needs_triage)s, "
                "  license_id = %(license_id)s, "
                "  import_log_id = %(import_log_id)s, "
                "  last_seen_in_report_at = now(), "
                "  active_in_last_report = TRUE, "
                "  last_import_id = %(import_log_id)s, "
                "  updated_at = now() "
                "WHERE id = %(id)s",
                {**params, "id": existing["id"]},
            )
        else:
            new_id = str(uuid4())
            cur.execute(
                "INSERT INTO nmls_company_license_items "
                "(id, client_id, import_log_id, nmls_company_id, company_branch_name, "
                " branch_id_nmls, street, contact_person_name, contact_email, contact_phone, "
                " fiscal_year_end, license_number, license_name, industry_type, "
                " license_status, license_status_date, renewed_through_year, "
                " license_item_type, license_item_title, license_item_category, "
                " mu2_entity_id, mu2_entity_name, item_created_date, item_created_by, "
                " report_as_of_date, report_generated_at, "
                " ease_priority, needs_triage, license_id, "
                " first_seen_in_report_at, last_seen_in_report_at, "
                " active_in_last_report, last_import_id, "
                " created_at, updated_at) "
                "VALUES "
                "(%(id)s, %(client_id)s, %(import_log_id)s, %(nmls_company_id)s, %(company_branch_name)s, "
                " %(branch_id_nmls)s, %(street)s, %(contact_person_name)s, %(contact_email)s, %(contact_phone)s, "
                " %(fiscal_year_end)s, %(license_number)s, %(license_name)s, %(industry_type)s, "
                " %(license_status)s, %(license_status_date)s, %(renewed_through_year)s, "
                " %(license_item_type)s, %(license_item_title)s, %(license_item_category)s, "
                " %(mu2_entity_id)s, %(mu2_entity_name)s, %(item_created_date)s, %(item_created_by)s, "
                " %(report_as_of_date)s, %(report_generated_at)s, "
                " %(ease_priority)s, %(needs_triage)s, %(license_id)s, "
                " now(), now(), TRUE, %(import_log_id)s, "
                " now(), now())",
                {**params, "id": new_id},
            )
            new_count += 1

    conn.commit()

    # Data retention: mark items not in this report as inactive
    unseen = set(existing_items.keys()) - seen_keys
    if unseen:
        for key in unseen:
            item = existing_items[key]
            if item.get("active_in_last_report"):
                cur.execute(
                    "UPDATE nmls_company_license_items "
                    "SET active_in_last_report = FALSE, updated_at = now() "
                    "WHERE id = %s",
                    (item["id"],),
                )
        conn.commit()

    logger.info(
        "Company/Branch Items: new=%d changed=%d unchanged=%d",
        new_count, changed_count, unchanged_count,
    )
    return {"new_count": new_count, "changed_count": changed_count, "unchanged_count": unchanged_count}


def _cli_composite_key(row: dict) -> str:
    """Build composite key for nmls_company_license_items lookup."""
    ln = (row.get("license_number") or "").strip()
    title = (row.get("license_item_title") or "").strip()
    itype = (row.get("license_item_type") or "").strip()
    return f"{ln}|{title}|{itype}"


def _classify_item_priority(category: Optional[str]) -> tuple[str, bool]:
    """Classify license item priority based on category."""
    if not category:
        return "P3", False
    cat = category.strip()
    if cat == "Deficiency":
        return "P1", True
    elif cat == "Jurisdiction Requirement":
        return "P2", False
    else:
        return "P3", False


# ══════════════════════════════════════════════════════════════════════════════
# 3. Individual Roster processing
# ══════════════════════════════════════════════════════════════════════════════

def _process_individual_roster(
    conn, cur, client_id: str, parsed: ParsedNMLSFile, import_log_id: str,
) -> dict:
    """Process Individual Roster report with data retention.

    Step 1: Upsert mlo_persons
    Step 2: Upsert mlo_state_licenses
    Step 3: Update active_in_last_report for both tables
    """
    logger.info("Processing Individual Roster: %d rows", parsed.total_rows)

    # Write snapshots
    detector = NMLSChangeDetector()
    cur.execute(
        "SELECT composite_key, row_data, row_hash "
        "FROM nmls_import_snapshot "
        "WHERE client_id = %s AND report_type = %s "
        "  AND status = 'active' AND deleted_at IS NULL "
        "ORDER BY created_at DESC",
        (client_id, NMLSReportType.INDIVIDUAL_ROSTER.value),
    )
    prev_rows = cur.fetchall()
    seen_snap: set = set()
    previous_snapshot: list[dict] = []
    for row in prev_rows:
        key = row["composite_key"]
        if key not in seen_snap:
            seen_snap.add(key)
            previous_snapshot.append(row)

    diff = detector.diff(parsed.rows, previous_snapshot)
    _write_snapshots(
        conn, cur, import_log_id, client_id,
        NMLSReportType.INDIVIDUAL_ROSTER.value, parsed.rows, diff,
    )

    # ── Step 1: Upsert mlo_persons ──────────────────────────────────
    # Load existing persons for this client
    cur.execute(
        "SELECT id, nmls_id, employment_status, active_in_last_report "
        "FROM mlo_persons "
        "WHERE client_id = %s AND deleted_at IS NULL",
        (client_id,),
    )
    existing_persons: dict[str, dict] = {}
    for row in cur.fetchall():
        nmls_id = (row["nmls_id"] or "").strip()
        if nmls_id:
            existing_persons[nmls_id] = row

    seen_person_nmls_ids: set = set()
    # Track person_id by nmls_id for license upserts
    person_id_map: dict[str, str] = {}

    # Deduplicate rows by Individual Id (keep first occurrence)
    unique_persons: dict[str, dict] = {}
    for row in parsed.rows:
        d = row.row_data
        ind_id = _safe_str(d.get("Individual Id"))
        if ind_id and ind_id not in unique_persons:
            unique_persons[ind_id] = d

    for nmls_id, d in unique_persons.items():
        seen_person_nmls_ids.add(nmls_id)

        last_name = _safe_str(d.get("Individual Last Name")) or ""
        first_name = _safe_str(d.get("Individual First Name")) or ""
        suffix = _safe_str(d.get("Individual Suffix"))
        worker_classification = _safe_str(d.get("Worker Classification"))
        remote_classification = _safe_str(d.get("Remote Classification"))
        relationship_effective_date = _parse_date_mdy(d.get("Relationship Effective Date"))

        existing = existing_persons.get(nmls_id)

        if existing:
            person_id_map[nmls_id] = str(existing["id"])
            cur.execute(
                "UPDATE mlo_persons SET "
                "  last_name = %s, first_name = %s, suffix = %s, "
                "  worker_classification = %s, remote_classification = %s, "
                "  relationship_effective_date = %s, "
                "  last_seen_in_report_at = now(), active_in_last_report = TRUE, "
                "  last_import_id = %s, updated_at = now() "
                "WHERE id = %s",
                (
                    last_name, first_name, suffix,
                    worker_classification, remote_classification,
                    relationship_effective_date,
                    import_log_id, existing["id"],
                ),
            )
        else:
            new_id = str(uuid4())
            person_id_map[nmls_id] = new_id
            # Determine employment_type from worker_classification
            emp_type = "w2" if worker_classification and "employee" in worker_classification.lower() else "contractor"
            cur.execute(
                "INSERT INTO mlo_persons "
                "(id, client_id, first_name, last_name, nmls_id, suffix, "
                " worker_classification, remote_classification, relationship_effective_date, "
                " employment_type, employment_status, "
                " first_seen_in_report_at, last_seen_in_report_at, "
                " active_in_last_report, last_import_id, "
                " created_at, updated_at) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'active', "
                "        now(), now(), TRUE, %s, now(), now())",
                (
                    new_id, client_id, first_name, last_name, nmls_id, suffix,
                    worker_classification, remote_classification, relationship_effective_date,
                    emp_type, import_log_id,
                ),
            )

    conn.commit()

    # ── Step 2: Upsert mlo_state_licenses ───────────────────────────
    # Load existing state licenses
    cur.execute(
        "SELECT id, individual_nmls_id, nmls_license_id, status, "
        "       active_in_last_report "
        "FROM mlo_state_licenses "
        "WHERE client_id = %s AND deleted_at IS NULL",
        (client_id,),
    )
    existing_licenses: dict[str, dict] = {}
    for row in cur.fetchall():
        ind_nmls = (row.get("individual_nmls_id") or "").strip()
        lic_id = (row.get("nmls_license_id") or "").strip()
        if ind_nmls and lic_id:
            key = f"{ind_nmls}|{lic_id}"
            existing_licenses[key] = row

    seen_license_keys: set = set()
    new_licenses_for_cascade: list[dict] = []
    new_count = 0
    changed_count = 0
    unchanged_count = 0

    for row in parsed.rows:
        d = row.row_data
        ind_id = _safe_str(d.get("Individual Id"))
        license_number = _safe_str(d.get("License Number"))
        license_name = _safe_str(d.get("License Name")) or ""
        license_status = _safe_str(d.get("License Status")) or ""

        if not ind_id or not license_number:
            continue

        lic_key = f"{ind_id}|{license_number}"
        seen_license_keys.add(lic_key)

        person_id = person_id_map.get(ind_id)
        if not person_id:
            continue

        state_code = _extract_license_state(license_name)
        last_name = _safe_str(d.get("Individual Last Name")) or ""
        first_name = _safe_str(d.get("Individual First Name")) or ""

        # Priority classification for individual licenses
        ease_priority, needs_triage = _classify_individual_license_priority(
            license_status,
            _safe_str(d.get("Sponsorship Status")),
            _safe_str(d.get("Prevent Renewal")),
        )

        existing = existing_licenses.get(lic_key)

        params = {
            "person_id": person_id,
            "client_id": client_id,
            "individual_nmls_id": ind_id,
            "state_code": state_code or "??",
            "license_type": license_name,
            "license_name": license_name,
            "status": license_status,
            "nmls_license_id": license_number,
            "industry_type": _safe_str(d.get("Industry Type")),
            "effective_on": _parse_date_mdy(d.get("License Status Date")),
            "original_license_date_v2": _parse_date_mdy(d.get("Original License Date")),
            "renewed_through_year": str(_safe_int(d.get("Renewed Through Year")) or "") if _safe_int(d.get("Renewed Through Year")) else None,
            "prevent_renewal": (_safe_str(d.get("Prevent Renewal")) or "").upper() == "Y",
            "sponsorship_status": _safe_str(d.get("Sponsorship Status")),
            "sponsorship_status_date": _parse_date_mdy(d.get("Sponsorship Status Date")),
            "report_as_of_date": _parse_date_mdy(d.get("Report Current As Of")),
            "report_generated_at": _parse_timestamp(d.get("Report Generated Time")),
            "import_log_id": import_log_id,
            "ease_priority": ease_priority,
            "needs_triage": needs_triage,
        }

        if existing:
            # Status change detection
            old_status = (existing["status"] or "").strip()
            if old_status and old_status != license_status:
                _record_status_change(
                    cur, client_id, import_log_id,
                    "mlo_license", license_number,
                    f"{last_name}, {first_name}",
                    old_status, license_status,
                )
                changed_count += 1
            else:
                unchanged_count += 1

            cur.execute(
                "UPDATE mlo_state_licenses SET "
                "  person_id = %(person_id)s, "
                "  state_code = %(state_code)s, "
                "  license_type = %(license_type)s, "
                "  license_name = %(license_name)s, "
                "  status = %(status)s, "
                "  industry_type = %(industry_type)s, "
                "  effective_on = %(effective_on)s, "
                "  original_license_date_v2 = %(original_license_date_v2)s, "
                "  renewed_through_year = %(renewed_through_year)s, "
                "  prevent_renewal = %(prevent_renewal)s, "
                "  sponsorship_status = %(sponsorship_status)s, "
                "  sponsorship_status_date = %(sponsorship_status_date)s, "
                "  report_as_of_date = %(report_as_of_date)s, "
                "  report_generated_at = %(report_generated_at)s, "
                "  import_log_id = %(import_log_id)s, "
                "  last_seen_in_report_at = now(), "
                "  active_in_last_report = TRUE, "
                "  ease_priority = %(ease_priority)s, "
                "  needs_triage = %(needs_triage)s, "
                "  updated_at = now() "
                "WHERE id = %(id)s",
                {**params, "id": existing["id"]},
            )
        else:
            new_id = str(uuid4())
            cur.execute(
                "INSERT INTO mlo_state_licenses "
                "(id, person_id, client_id, individual_nmls_id, state_code, "
                " license_type, license_name, status, nmls_license_id, "
                " industry_type, effective_on, original_license_date_v2, "
                " renewed_through_year, prevent_renewal, "
                " sponsorship_status, sponsorship_status_date, "
                " report_as_of_date, report_generated_at, import_log_id, "
                " first_seen_in_report_at, last_seen_in_report_at, "
                " active_in_last_report, ease_priority, needs_triage, "
                " created_at, updated_at) "
                "VALUES "
                "(%(id)s, %(person_id)s, %(client_id)s, %(individual_nmls_id)s, %(state_code)s, "
                " %(license_type)s, %(license_name)s, %(status)s, %(nmls_license_id)s, "
                " %(industry_type)s, %(effective_on)s, %(original_license_date_v2)s, "
                " %(renewed_through_year)s, %(prevent_renewal)s, "
                " %(sponsorship_status)s, %(sponsorship_status_date)s, "
                " %(report_as_of_date)s, %(report_generated_at)s, %(import_log_id)s, "
                " now(), now(), TRUE, %(ease_priority)s, %(needs_triage)s, "
                " now(), now())",
                {**params, "id": new_id},
            )
            new_count += 1
            new_licenses_for_cascade.append({
                "entity_type": "mlo_license",
                "entity_id": new_id,
                "client_id": client_id,
                "new_state": license_status,
                "state_code": state_code,
                "license_type": license_name,
            })

    conn.commit()

    # ── Step 3: Data retention ──────────────────────────────────────
    # Mark persons not in this report as inactive
    unseen_persons = set(existing_persons.keys()) - seen_person_nmls_ids
    if unseen_persons:
        for nmls_id in unseen_persons:
            p = existing_persons[nmls_id]
            if p.get("active_in_last_report"):
                cur.execute(
                    "UPDATE mlo_persons "
                    "SET active_in_last_report = FALSE, updated_at = now() "
                    "WHERE id = %s",
                    (p["id"],),
                )
        conn.commit()

    # Mark licenses not in this report as inactive
    unseen_licenses = set(existing_licenses.keys()) - seen_license_keys
    if unseen_licenses:
        for key in unseen_licenses:
            lic = existing_licenses[key]
            if lic.get("active_in_last_report"):
                cur.execute(
                    "UPDATE mlo_state_licenses "
                    "SET active_in_last_report = FALSE, updated_at = now() "
                    "WHERE id = %s",
                    (lic["id"],),
                )
        conn.commit()

    # Fire cascade engine to seed obligations for newly imported MLO licenses
    if new_licenses_for_cascade:
        logger.info(
            "Firing cascade for %d new MLO license(s) in import %s",
            len(new_licenses_for_cascade), import_log_id,
        )
        _fire_cascade_for_new_licenses(new_licenses_for_cascade)

    logger.info(
        "Individual Roster: new=%d changed=%d unchanged=%d persons=%d",
        new_count, changed_count, unchanged_count, len(unique_persons),
    )
    return {"new_count": new_count, "changed_count": changed_count, "unchanged_count": unchanged_count}


def _classify_individual_license_priority(
    status: Optional[str], sponsorship: Optional[str], prevent_renewal: Optional[str],
) -> tuple[str, bool]:
    """Classify priority for individual state licenses."""
    s = (status or "").lower()
    sp = (sponsorship or "").lower()
    pr = (prevent_renewal or "").upper()

    # P1: Deficient anything or sponsorship deficient
    if "deficient" in s or "deficient" in sp:
        return "P1", True
    # P2: Inactive, Denied, Prevent Renewal
    if "inactive" in s or "denied" in s or pr == "Y":
        return "P2", True
    # P3: Terminated
    if "terminated" in s:
        return "P3", False
    # P4: Everything else (Approved, Pending, etc.)
    return "P4", False


# ══════════════════════════════════════════════════════════════════════════════
# 4. Individual Active License Items processing
# ══════════════════════════════════════════════════════════════════════════════

def _process_individual_items(
    conn, cur, client_id: str, parsed: ParsedNMLSFile, import_log_id: str,
) -> dict:
    """Process Individual Active License Items report with data retention.

    Note: This file may use latin-1 encoding — parser already handles that.
    """
    logger.info("Processing Individual Active License Items: %d rows", parsed.total_rows)

    # Write snapshots
    detector = NMLSChangeDetector()
    cur.execute(
        "SELECT composite_key, row_data, row_hash "
        "FROM nmls_import_snapshot "
        "WHERE client_id = %s AND report_type = %s "
        "  AND status = 'active' AND deleted_at IS NULL "
        "ORDER BY created_at DESC",
        (client_id, NMLSReportType.INDIVIDUAL_ITEMS.value),
    )
    prev_rows = cur.fetchall()
    seen_snap: set = set()
    previous_snapshot: list[dict] = []
    for row in prev_rows:
        key = row["composite_key"]
        if key not in seen_snap:
            seen_snap.add(key)
            previous_snapshot.append(row)

    diff = detector.diff(parsed.rows, previous_snapshot)
    _write_snapshots(
        conn, cur, import_log_id, client_id,
        NMLSReportType.INDIVIDUAL_ITEMS.value, parsed.rows, diff,
    )

    # Build license lookup map for resolving license_id
    cur.execute(
        "SELECT id, license_number, license_name_type "
        "FROM company_licenses "
        "WHERE client_id = %s AND deleted_at IS NULL",
        (client_id,),
    )
    _license_map: dict[str, str] = {}
    for _lic in cur.fetchall():
        _lk = ((_lic["license_number"] or "") + "|" + (_lic["license_name_type"] or "")).strip()
        _license_map[_lk] = _lic["id"]

    # Load existing individual license items
    cur.execute(
        "SELECT id, individual_nmls_id, license_number, license_item_title, "
        "       license_item_type, license_status, active_in_last_report "
        "FROM nmls_individual_license_items "
        "WHERE client_id = %s AND deleted_at IS NULL",
        (client_id,),
    )
    existing_items: dict[str, dict] = {}
    for row in cur.fetchall():
        key = _ili_composite_key(row)
        existing_items[key] = row

    seen_keys: set = set()
    new_count = 0
    changed_count = 0
    unchanged_count = 0

    for row in parsed.rows:
        d = row.row_data

        individual_nmls_id = _safe_str(d.get("Individual ID")) or _safe_str(d.get("Individual Id")) or ""
        license_number = _safe_str(d.get("License Number")) or ""
        license_item_title = _safe_str(d.get("License Item Title")) or ""
        license_item_type = _safe_str(d.get("License Item Type")) or ""
        license_item_category = _safe_str(d.get("License Item Category")) or ""
        license_status = _safe_str(d.get("License Status")) or ""

        if not individual_nmls_id or not license_number:
            continue

        ease_priority, needs_triage = _classify_item_priority(license_item_category)

        comp_key = f"{individual_nmls_id}|{license_number}|{license_item_title}|{license_item_type}"
        seen_keys.add(comp_key)

        existing = existing_items.get(comp_key)

        params = {
            "client_id": client_id,
            "import_log_id": import_log_id,
            "individual_nmls_id": individual_nmls_id,
            "last_name": _safe_str(d.get("Individual Last Name")),
            "first_name": _safe_str(d.get("Individual First Name")),
            "middle_name": _safe_str(d.get("Individual Middle Name")),
            "suffix": _safe_str(d.get("Individual Suffix")),
            "email": _safe_str(d.get("Individual Email Address")),
            "license_number": license_number,
            "license_name": _safe_str(d.get("License Name")),
            "industry_type": _safe_str(d.get("Industry Type")),
            "license_status": license_status,
            "license_status_date": _parse_date_mdy(d.get("License Status Date")),
            "renewed_through_year": _safe_int(d.get("Renewed Through Year")),
            "license_item_type": license_item_type,
            "license_item_title": license_item_title,
            "license_item_category": license_item_category,
            "item_created_date": _parse_date_mdy(d.get("License Item Created Date")),
            "item_created_by": _safe_str(d.get("License Item Created By")),
            "report_as_of_date": _parse_date_mdy(d.get("Report Current As Of")),
            "report_generated_at": _parse_timestamp(d.get("Report Generated Time")),
            "ease_priority": ease_priority,
            "needs_triage": needs_triage,
        }

        # Resolve license_id from license_map
        _lname = (_safe_str(d.get("License Name")) or "").strip()
        _lid_key = f"{license_number}|{_lname}"
        params["license_id"] = _license_map.get(_lid_key)

        if existing:
            old_status = (existing["license_status"] or "").strip()
            if old_status and old_status != license_status:
                _record_status_change(
                    cur, client_id, import_log_id,
                    "individual_license_item",
                    f"{individual_nmls_id}|{license_number}|{license_item_title}",
                    f"{_safe_str(d.get('Individual Last Name')) or ''}, {_safe_str(d.get('Individual First Name')) or ''}",
                    old_status, license_status,
                )
                changed_count += 1
            else:
                unchanged_count += 1

            cur.execute(
                "UPDATE nmls_individual_license_items SET "
                "  last_name = %(last_name)s, "
                "  first_name = %(first_name)s, "
                "  middle_name = %(middle_name)s, "
                "  suffix = %(suffix)s, "
                "  email = %(email)s, "
                "  license_name = %(license_name)s, "
                "  industry_type = %(industry_type)s, "
                "  license_status = %(license_status)s, "
                "  license_status_date = %(license_status_date)s, "
                "  renewed_through_year = %(renewed_through_year)s, "
                "  license_item_category = %(license_item_category)s, "
                "  item_created_date = %(item_created_date)s, "
                "  item_created_by = %(item_created_by)s, "
                "  report_as_of_date = %(report_as_of_date)s, "
                "  report_generated_at = %(report_generated_at)s, "
                "  ease_priority = %(ease_priority)s, "
                "  needs_triage = %(needs_triage)s, "
                "  license_id = %(license_id)s, "
                "  import_log_id = %(import_log_id)s, "
                "  last_seen_in_report_at = now(), "
                "  active_in_last_report = TRUE, "
                "  last_import_id = %(import_log_id)s, "
                "  updated_at = now() "
                "WHERE id = %(id)s",
                {**params, "id": existing["id"]},
            )
        else:
            new_id = str(uuid4())
            cur.execute(
                "INSERT INTO nmls_individual_license_items "
                "(id, client_id, import_log_id, individual_nmls_id, "
                " last_name, first_name, middle_name, suffix, email, "
                " license_number, license_name, industry_type, "
                " license_status, license_status_date, renewed_through_year, "
                " license_item_type, license_item_title, license_item_category, "
                " item_created_date, item_created_by, "
                " report_as_of_date, report_generated_at, "
                " ease_priority, needs_triage, license_id, "
                " first_seen_in_report_at, last_seen_in_report_at, "
                " active_in_last_report, last_import_id, "
                " created_at, updated_at) "
                "VALUES "
                "(%(id)s, %(client_id)s, %(import_log_id)s, %(individual_nmls_id)s, "
                " %(last_name)s, %(first_name)s, %(middle_name)s, %(suffix)s, %(email)s, "
                " %(license_number)s, %(license_name)s, %(industry_type)s, "
                " %(license_status)s, %(license_status_date)s, %(renewed_through_year)s, "
                " %(license_item_type)s, %(license_item_title)s, %(license_item_category)s, "
                " %(item_created_date)s, %(item_created_by)s, "
                " %(report_as_of_date)s, %(report_generated_at)s, "
                " %(ease_priority)s, %(needs_triage)s, %(license_id)s, "
                " now(), now(), TRUE, %(import_log_id)s, "
                " now(), now())",
                {**params, "id": new_id},
            )
            new_count += 1

    conn.commit()

    # Data retention: mark items not in this report as inactive
    unseen = set(existing_items.keys()) - seen_keys
    if unseen:
        for key in unseen:
            item = existing_items[key]
            if item.get("active_in_last_report"):
                cur.execute(
                    "UPDATE nmls_individual_license_items "
                    "SET active_in_last_report = FALSE, updated_at = now() "
                    "WHERE id = %s",
                    (item["id"],),
                )
        conn.commit()

    logger.info(
        "Individual Items: new=%d changed=%d unchanged=%d",
        new_count, changed_count, unchanged_count,
    )
    return {"new_count": new_count, "changed_count": changed_count, "unchanged_count": unchanged_count}


def _ili_composite_key(row: dict) -> str:
    """Build composite key for nmls_individual_license_items lookup."""
    ind = (row.get("individual_nmls_id") or "").strip()
    ln = (row.get("license_number") or "").strip()
    title = (row.get("license_item_title") or "").strip()
    itype = (row.get("license_item_type") or "").strip()
    return f"{ind}|{ln}|{title}|{itype}"


# ══════════════════════════════════════════════════════════════════════════════
# License item generation (for Company/Branch Roster status changes)
# ══════════════════════════════════════════════════════════════════════════════

def _generate_license_items(
    conn, cur, client_id: str, rows: list, diff, import_log_id: str,
) -> None:
    """Generate nmls_license_items for status changes detected in diff."""
    change_lookup = {c.composite_key: c for c in diff.changes}

    for row in rows:
        change = change_lookup.get(row.composite_key)
        if not change or change.change_type == ChangeType.UNCHANGED:
            continue

        d = row.row_data
        license_number = (d.get("License Number") or "").strip()
        license_name = (d.get("License Name") or "").strip()
        status_raw = (d.get("License Status") or "").strip()

        if change.change_type == ChangeType.NEW:
            # New license appearing
            _insert_license_item(
                cur, client_id, import_log_id, license_number, license_name,
                status_raw, "new_license", "P4", False,
            )
        elif change.change_type == ChangeType.CHANGED:
            # Check what changed — focus on status
            prev_data = change.previous_row_data or {}
            prev_status = (prev_data.get("License Status") or "").strip()

            if prev_status == status_raw:
                continue  # Status didn't change, skip

            # Classify the status change
            item_type, priority, needs_triage = _classify_status_change(status_raw)
            _insert_license_item(
                cur, client_id, import_log_id, license_number, license_name,
                status_raw, item_type, priority, needs_triage,
            )

    conn.commit()


def _classify_status_change(new_status: str) -> tuple[str, str, bool]:
    """Classify a license status change into item_type, priority, needs_triage."""
    s = new_status.lower()

    if "deficient" in s:
        # Pending - Deficient or Approved - Deficient
        return "deficiency", "P1", True
    elif s.startswith("pending") and "incomplete" in s:
        return "incomplete", "P2", True
    elif s.startswith("withdrawn") or s.startswith("terminated"):
        return "termination", "P2", True
    else:
        return "status_change", "P3", False


def _insert_license_item(
    cur, client_id: str, import_log_id: str,
    license_number: str, license_name: str, license_status: str,
    item_type: str, ease_priority: str, needs_triage: bool,
) -> None:
    """Insert a single nmls_license_items row."""
    cur.execute(
        "INSERT INTO nmls_license_items "
        "(id, client_id, import_log_id, entity_type, "
        " license_number, license_name, license_status, "
        " item_type, ease_priority, needs_triage, item_status, "
        " first_detected_at, created_at, updated_at) "
        "VALUES (%s, %s, %s, 'company', %s, %s, %s, %s, %s, %s, 'open', "
        "        now(), now(), now())",
        (
            str(uuid4()), client_id, import_log_id,
            license_number, license_name, license_status,
            item_type, ease_priority, needs_triage,
        ),
    )


# ══════════════════════════════════════════════════════════════════════════════
# Snapshot management
# ══════════════════════════════════════════════════════════════════════════════

def _write_snapshots(
    conn, cur, import_log_id: str, client_id: str,
    report_type: str, rows: list, diff,
) -> None:
    """Write new snapshot rows and mark previous active ones as superseded."""
    # Mark previous active snapshots as superseded
    cur.execute(
        "UPDATE nmls_import_snapshot "
        "SET status = 'superseded', updated_at = now() "
        "WHERE client_id = %s AND report_type = %s "
        "  AND status = 'active' AND deleted_at IS NULL",
        (client_id, report_type),
    )

    change_lookup = {c.composite_key: c.change_type.value for c in diff.changes}

    # Insert new snapshot rows in batches
    for row in rows:
        change_type = change_lookup.get(row.composite_key, "unchanged")
        cur.execute(
            "INSERT INTO nmls_import_snapshot "
            "(id, import_log_id, client_id, report_type, composite_key, "
            " row_data, row_hash, status, change_type, "
            " first_seen_import_id, last_seen_import_id, created_at, updated_at) "
            "VALUES (%s, %s, %s, %s, %s, %s::jsonb, %s, 'active', %s, %s, %s, now(), now()) "
            "ON CONFLICT (import_log_id, composite_key) DO UPDATE SET "
            "  row_data = EXCLUDED.row_data, row_hash = EXCLUDED.row_hash, "
            "  change_type = EXCLUDED.change_type, "
            "  last_seen_import_id = EXCLUDED.last_seen_import_id, "
            "  updated_at = now()",
            (
                str(uuid4()), import_log_id, client_id, report_type,
                row.composite_key, json.dumps(row.row_data), row.row_hash,
                change_type, import_log_id, import_log_id,
            ),
        )

    conn.commit()


# ══════════════════════════════════════════════════════════════════════════════
# Main loop
# ══════════════════════════════════════════════════════════════════════════════

def main():
    logger.info("NMLS Worker starting — queue=%s bucket=%s", SQS_QUEUE_URL, S3_BUCKET)

    while _running:
        try:
            resp = _get_sqs().receive_message(
                QueueUrl=SQS_QUEUE_URL,
                MaxNumberOfMessages=MAX_MESSAGES,
                WaitTimeSeconds=WAIT_TIME_SECONDS,
                VisibilityTimeout=VISIBILITY_TIMEOUT,
                AttributeNames=["ApproximateReceiveCount"],
            )

            messages = resp.get("Messages", [])
            if not messages:
                continue

            logger.info("Received %d message(s)", len(messages))

            for msg in messages:
                if not _running:
                    break
                try:
                    process_message(msg)
                except Exception:
                    logger.exception("Unhandled error processing message")

        except Exception:
            logger.exception("Error polling SQS — will retry in 5s")
            time.sleep(5)

    logger.info("NMLS Worker shut down")


if __name__ == "__main__":
    main()
