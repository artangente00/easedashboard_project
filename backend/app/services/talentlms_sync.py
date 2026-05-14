"""
TalentLMS Sync Service
Strategy:
1. Get all users for branch (V2 /users?branch_id=X)
2. For each user, call V1 /users/id:{id} to get courses+progress
3. Upsert into training_records
"""
import asyncio
import logging
from datetime import datetime, timezone
from typing import Optional
import boto3
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.talentlms_client import TalentLMSClient, TalentLMSError

logger = logging.getLogger(__name__)
_API_KEY_CACHE: Optional[str] = None


def get_api_key() -> str:
    global _API_KEY_CACHE
    if _API_KEY_CACHE:
        return _API_KEY_CACHE
    try:
        ssm = boto3.client("ssm", region_name="us-east-1")
        r = ssm.get_parameter(Name="/ease-dashboard/talentlms-api-key", WithDecryption=True)
        _API_KEY_CACHE = r["Parameter"]["Value"]
        return _API_KEY_CACHE
    except Exception as e:
        logger.error("Failed to load TalentLMS API key: %s", e)
        raise RuntimeError("TalentLMS API key not configured") from e


def _classify_track(course_name: str, course_code: str) -> str:
    name = (course_name or "").lower()
    code = (course_code or "").lower()
    if "new hire" in name or "new_hire" in name or "nh-" in code or code.startswith("nh"):
        return "New_Hire"
    if "annual" in name or code.startswith("an"):
        return "Annual"
    return "Other"


def _normalize_status(raw: str) -> str:
    s = (raw or "").lower()
    if s in ("completed", "passed"):
        return "completed"
    if s in ("failed", "not_passed"):
        return "failed"
    if s in ("in_progress", "incomplete"):
        return "in_progress"
    return "not_started"


def _parse_tlms_date(val) -> Optional[datetime]:
    """TalentLMS dates are like '02/15/2026, 10:30:00 AM' or empty string."""
    if not val:
        return None
    try:
        return datetime.strptime(val.split(",")[0].strip(), "%m/%d/%Y")
    except Exception:
        return None


async def sync_client_training(db: AsyncSession, client_id: str) -> dict:
    row = await db.execute(text("""
        SELECT talentlms_branch_id, talentlms_branch_name, name
        FROM clients WHERE id = :cid AND deleted_at IS NULL
    """), {"cid": client_id})
    client = row.first()
    if not client or not client.talentlms_branch_id:
        return {"error": "No TalentLMS branch linked"}

    branch_id = client.talentlms_branch_id
    api_key = get_api_key()
    tlms = TalentLMSClient(api_key)
    year = datetime.now(timezone.utc).year

    logger.info("Syncing branch %s for client %s", branch_id, client_id)

    # Step 1: Get all users for this branch
    users = await tlms.get_branch_users(int(branch_id))
    logger.info("Found %d users in branch %s", len(users), branch_id)

    # Stamp synced_at immediately so the UI stops auto-triggering new syncs
    await db.execute(text(
        "UPDATE clients SET talentlms_synced_at = NOW() WHERE id = :cid"
    ), {"cid": client_id})
    await db.commit()

    upserted = 0
    errors = 0
    BATCH_COMMIT_SIZE = 50  # commit every N users so data appears progressively
    batch_count = 0

    now_date = datetime.now(timezone.utc).date()

    # Step 2: For each user, get their course progress via V1
    for user in users:
        uid = int(user.get("id", 0))
        if not uid:
            continue

        # Capture user-level fields
        user_last_login = _parse_tlms_date(user.get("last_login"))
        user_never_logged_in = user_last_login is None
        user_type = user.get("user_type", "") or ""

        # Find matching MLO by NMLS (custom field) first, fall back to email
        email = user.get("email", "")
        nmls_val = None
        for cf in (user.get("custom_field_values") or user.get("custom_fields") or []):
            fname = str(cf.get("name") or cf.get("field_name") or "").lower()
            if "nmls" in fname:
                nmls_val = str(cf.get("value") or "").strip()
                break

        mlo_row = None
        if nmls_val:
            mlo_row = await db.execute(text("""
                SELECT id FROM mlo_persons
                WHERE nmls_id = :nmls AND client_id = :cid AND deleted_at IS NULL
                LIMIT 1
            """), {"nmls": nmls_val, "cid": client_id})
            mlo_row = mlo_row.first()

        if not mlo_row:
            mlo_row = await db.execute(text("""
            SELECT id FROM mlo_persons
            WHERE client_id = :cid AND LOWER(email) = LOWER(:email) AND deleted_at IS NULL
            LIMIT 1
        """), {"cid": client_id, "email": email})
        mlo = mlo_row.first()
        mlo_id = str(mlo.id) if mlo else None

        if mlo_id:
            await db.execute(text("""
                UPDATE mlo_persons SET talentlms_user_id = :uid WHERE id = :mid
            """), {"uid": uid, "mid": mlo_id})

        # Get user detail with courses (V1)
        try:
            user_detail = await tlms.get_user_with_courses(uid)
        except TalentLMSError as e:
            logger.warning("Failed to get user %d detail: %s", uid, e)
            errors += 1
            continue

        full_name = f"{user_detail.get('first_name', '')} {user_detail.get('last_name', '')}".strip()
        courses = user_detail.get("courses", [])

        # Safety override: if any course is completed, the user HAS logged in
        # regardless of what TalentLMS reports for last_login
        if user_never_logged_in and courses:
            has_any_completion = any(
                _normalize_status(c.get("completion_status", "")) == "completed"
                for c in courses
            )
            if has_any_completion:
                user_never_logged_in = False

        for course in courses:
            course_id = int(course.get("id", 0))
            if not course_id:
                continue

            cname = course.get("name", "")
            ccode = course.get("code", "") if isinstance(course.get("code"), str) else ""
            status = _normalize_status(course.get("completion_status", ""))
            pct = int(course.get("completion_percentage") or 0)
            completed_at = _parse_tlms_date(course.get("completed_on"))
            enrolled_at = _parse_tlms_date(course.get("enrolled_on"))
            expired_on = _parse_tlms_date(course.get("expired_on"))

            # Compute overdue fields
            is_overdue = False
            days_overdue = None
            if expired_on and status != "completed":
                delta = now_date - (expired_on.date() if hasattr(expired_on, "date") else expired_on)
                if delta.days > 0:
                    is_overdue = True
                    days_overdue = delta.days

            await db.execute(text("""
                INSERT INTO training_records (
                    client_id, mlo_id, person_name, person_email, person_type,
                    talentlms_user_id, talentlms_course_id,
                    course_name, course_code, course_track,
                    training_year, status, completion_percentage,
                    completed_at, enrolled_at, due_date,
                    last_login, never_logged_in, user_type,
                    is_overdue, days_overdue,
                    raw_data, synced_at, updated_at
                ) VALUES (
                    :client_id, :mlo_id, :person_name, :person_email, 'MLO',
                    :tlms_uid, :course_id,
                    :course_name, :course_code, :course_track,
                    :year, :status, :pct,
                    :completed_at, :enrolled_at, :due_date,
                    :last_login, :never_logged_in, :user_type,
                    :is_overdue, :days_overdue,
                    CAST(:raw AS JSONB), NOW(), NOW()
                )
                ON CONFLICT (client_id, talentlms_user_id, talentlms_course_id, training_year)
                WHERE deleted_at IS NULL
                DO UPDATE SET
                    status = EXCLUDED.status,
                    completion_percentage = EXCLUDED.completion_percentage,
                    completed_at = EXCLUDED.completed_at,
                    person_name = EXCLUDED.person_name,
                    mlo_id = EXCLUDED.mlo_id,
                    last_login = EXCLUDED.last_login,
                    never_logged_in = EXCLUDED.never_logged_in,
                    user_type = EXCLUDED.user_type,
                    is_overdue = EXCLUDED.is_overdue,
                    days_overdue = EXCLUDED.days_overdue,
                    raw_data = EXCLUDED.raw_data,
                    synced_at = NOW(),
                    updated_at = NOW()
            """), {
                "client_id": client_id,
                "mlo_id": mlo_id,
                "person_name": full_name,
                "person_email": email,
                "tlms_uid": uid,
                "course_id": course_id,
                "course_name": cname,
                "course_code": ccode,
                "course_track": _classify_track(cname, ccode),
                "year": year,
                "status": status,
                "pct": pct,
                "completed_at": completed_at,
                "enrolled_at": enrolled_at,
                "due_date": expired_on,
                "last_login": user_last_login,
                "never_logged_in": user_never_logged_in,
                "user_type": user_type,
                "is_overdue": is_overdue,
                "days_overdue": days_overdue,
                "raw": __import__("json").dumps(course, default=str),
            })
            upserted += 1

        # Small delay to be kind to the API
        await asyncio.sleep(0.05)

        # Batch commit every 50 users so records appear progressively
        batch_count += 1
        if batch_count % BATCH_COMMIT_SIZE == 0:
            await db.commit()
            logger.info("Batch commit at user %s/%s (%s records so far)", batch_count, len(users), upserted)

    logger.info("Sync complete: %d records upserted, %d errors", upserted, errors)
    return {"upserted": upserted, "errors": errors, "users": len(users)}
