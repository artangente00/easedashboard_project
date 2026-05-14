"""
Training endpoints — TalentLMS integration
GET  /training/{client_id}/summary     — KPI cards
GET  /training/{client_id}/courses     — per-course progress
GET  /training/{client_id}/users       — per-user progress
POST /training/{client_id}/sync        — trigger manual sync
GET  /training/{client_id}/config      — get/check branch config
PUT  /training/{client_id}/config      — set branch ID
"""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Query, Request
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal
from app.schemas.common import paginated_response
from app.services import audit_service

logger = __import__("logging").getLogger(__name__)


class TrainingConfigUpdate(BaseModel):
    talentlms_branch_id: str
    talentlms_branch_name: Optional[str] = ""


router = APIRouter(prefix="/training", tags=["training"])


@router.get("/overview")
async def get_training_overview(
    request: Request,
    year: int = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Cross-client training overview."""
    if not year:
        yr = await db.execute(text("SELECT EXTRACT(YEAR FROM CURRENT_DATE)::int AS y"))
        year = yr.scalar() or 2026

    # --- Per-client aggregates ---
    r = await db.execute(text("""
        WITH per_client AS (
            SELECT
                tr.client_id,
                COUNT(DISTINCT tr.talentlms_user_id) AS total_learners,
                COUNT(*) AS total_enrollments,
                COUNT(*) FILTER (WHERE tr.status = 'completed') AS completed,
                COUNT(*) FILTER (WHERE tr.status = 'not_started' OR tr.status IS NULL) AS not_started,
                COUNT(*) FILTER (WHERE tr.status = 'in_progress') AS in_progress,
                COUNT(DISTINCT tr.talentlms_user_id) FILTER (WHERE tr.never_logged_in = TRUE) AS never_logged_in,
                COUNT(*) FILTER (WHERE tr.is_overdue = TRUE) AS overdue_count,
                COUNT(DISTINCT tr.talentlms_user_id) FILTER (WHERE tr.is_overdue = TRUE) AS overdue_learner_count,
                ROUND(
                    100.0 * COUNT(*) FILTER (WHERE tr.status = 'completed') / NULLIF(COUNT(*), 0), 2
                ) AS completion_rate,
                MAX(tr.synced_at) AS synced_at
            FROM training_records tr
            WHERE tr.deleted_at IS NULL
              AND tr.training_year = :year
            GROUP BY tr.client_id
        )
        SELECT
            pc.client_id,
            pc.total_learners,
            pc.total_enrollments,
            pc.completed,
            pc.not_started,
            pc.in_progress,
            pc.never_logged_in,
            pc.overdue_count,
            pc.overdue_learner_count,
            pc.completion_rate,
            pc.synced_at,
            c.name AS client_name,
            c.nmls_number,
            NULL::text AS talentlms_branch_name
        FROM per_client pc
        JOIN clients c ON c.id = pc.client_id
        LEFT JOIN (
            SELECT DISTINCT ON (client_id) client_id
            FROM lms_training_sync_log
            ORDER BY client_id, started_at DESC
        ) lts ON lts.client_id = pc.client_id
        WHERE c.deleted_at IS NULL
        ORDER BY pc.completion_rate ASC
        LIMIT 500
    """), {"year": year})
    client_rows = r.fetchall()

    clients = []
    total_learners = 0
    total_completed = 0
    total_enrollments = 0
    total_never_logged_in = 0
    total_overdue = 0
    total_overdue_learners = 0
    latest_synced_at = None

    for row in client_rows:
        d = dict(row._mapping)
        clients.append({
            "client_id": str(d["client_id"]),
            "client_name": d["client_name"],
            "nmls_number": d.get("nmls_number"),
            "talentlms_branch_name": d.get("talentlms_branch_name"),
            "total_learners": int(d["total_learners"] or 0),
            "total_enrollments": int(d["total_enrollments"] or 0),
            "completed": int(d["completed"] or 0),
            "not_started": int(d["not_started"] or 0),
            "in_progress": int(d["in_progress"] or 0),
            "never_logged_in": int(d["never_logged_in"] or 0),
            "overdue_count": int(d["overdue_count"] or 0),
            "overdue_learner_count": int(d["overdue_learner_count"] or 0),
            "completion_rate": float(d["completion_rate"] or 0),
            "synced_at": str(d["synced_at"]) if d.get("synced_at") else None,
        })
        total_learners += int(d["total_learners"] or 0)
        total_completed += int(d["completed"] or 0)
        total_enrollments += int(d["total_enrollments"] or 0)
        total_never_logged_in += int(d["never_logged_in"] or 0)
        total_overdue += int(d["overdue_count"] or 0)
        total_overdue_learners += int(d["overdue_learner_count"] or 0)
        if d.get("synced_at"):
            s = d["synced_at"]
            if latest_synced_at is None or s > latest_synced_at:
                latest_synced_at = s

    avg_completion = round(100.0 * total_completed / total_enrollments, 2) if total_enrollments else 0.0
    never_logged_in_pct = round(100.0 * total_never_logged_in / total_learners, 1) if total_learners else 0.0

    # --- Per-client course breakdowns ---
    cr = await db.execute(text("""
        SELECT
            client_id,
            course_name,
            COUNT(*) AS total_enrolled,
            COUNT(*) FILTER (WHERE status = 'completed') AS completed,
            ROUND(
                100.0 * COUNT(*) FILTER (WHERE status = 'completed') / NULLIF(COUNT(*), 0), 1
            ) AS completion_rate
        FROM training_records
        WHERE deleted_at IS NULL
          AND training_year = :year
        GROUP BY client_id, course_name
        ORDER BY client_id, course_name
    """), {"year": year})
    course_rows = cr.fetchall()
    courses_by_client: dict = {}
    for row in course_rows:
        cid = str(row.client_id)
        if cid not in courses_by_client:
            courses_by_client[cid] = []
        courses_by_client[cid].append({
            "course_name": row.course_name,
            "total_enrolled": int(row.total_enrolled),
            "completed": int(row.completed),
            "completion_rate": float(row.completion_rate or 0),
        })

    # Attach courses to each client
    for c in clients:
        c["courses"] = courses_by_client.get(c["client_id"], [])

    # --- Overdue learners ---
    od = await db.execute(text("""
        SELECT
            tr.client_id,
            c.name AS client_name,
            tr.person_name,
            tr.person_email,
            tr.course_name,
            tr.due_date,
            tr.days_overdue,
            tr.status
        FROM training_records tr
        JOIN clients c ON c.id = tr.client_id
        WHERE tr.is_overdue = TRUE
          AND tr.deleted_at IS NULL
          AND tr.training_year = :year
          AND c.deleted_at IS NULL
        ORDER BY tr.days_overdue DESC
        LIMIT 500
    """), {"year": year})
    overdue_rows = od.fetchall()
    overdue_learners = []
    for row in overdue_rows:
        d = dict(row._mapping)
        overdue_learners.append({
            "client_id": str(d["client_id"]),
            "client_name": d["client_name"],
            "person_name": d["person_name"],
            "person_email": d["person_email"],
            "course_name": d["course_name"],
            "due_date": str(d["due_date"]) if d.get("due_date") else None,
            "days_overdue": int(d["days_overdue"]) if d.get("days_overdue") else None,
            "status": d["status"],
        })

    return {
        "total_clients": len(clients),
        "total_learners": total_learners,
        "total_completed": total_completed,
        "total_enrollments": total_enrollments,
        "avg_completion_rate": avg_completion,
        "never_logged_in_count": total_never_logged_in,
        "never_logged_in_pct": never_logged_in_pct,
        "overdue_count": total_overdue,
        "overdue_learner_count": total_overdue_learners,
        "synced_at": str(latest_synced_at) if latest_synced_at else None,
        "training_year": year,
        "clients": clients,
        "overdue_learners": overdue_learners,
    }


@router.post("/sync-all")
async def sync_all_clients(
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Trigger TalentLMS sync for every client with a branch linked."""
    try:
        from app.services.talentlms_sync import get_api_key
        get_api_key()
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))

    r = await db.execute(text("""
        SELECT id FROM clients
        WHERE talentlms_branch_id IS NOT NULL
          AND deleted_at IS NULL
    """))
    client_ids = [str(row.id) for row in r.fetchall()]

    async def _run():
        from app.core.database import async_session_factory
        from app.services.talentlms_sync import sync_client_training
        for cid in client_ids:
            async with async_session_factory() as session:
                try:
                    result = await sync_client_training(session, cid)
                    await session.commit()
                    logger.info("Sync-all: client %s done: %s", cid, result)
                except Exception as e:
                    await session.rollback()
                    logger.error("Sync-all: client %s failed: %s", cid, e)

    background_tasks.add_task(_run)
    return {"ok": True, "clients_queued": len(client_ids)}


@router.get("/activity")
async def get_training_activity(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Weekly completions and logins for the last 8 weeks."""
    r = await db.execute(text("""
        WITH weeks AS (
            SELECT generate_series(
                date_trunc('week', CURRENT_DATE - INTERVAL '7 weeks'),
                date_trunc('week', CURRENT_DATE),
                '1 week'::interval
            )::date AS week_start
        )
        SELECT
            w.week_start,
            COALESCE(SUM(CASE WHEN tr.completed_at::date >= w.week_start
                              AND tr.completed_at::date < w.week_start + 7
                         THEN 1 ELSE 0 END), 0) AS completions,
            COALESCE(SUM(CASE WHEN tr.last_login::date >= w.week_start
                              AND tr.last_login::date < w.week_start + 7
                         THEN 1 ELSE 0 END), 0) AS logins
        FROM weeks w
        LEFT JOIN training_records tr
            ON tr.deleted_at IS NULL
        GROUP BY w.week_start
        ORDER BY w.week_start
    """))
    rows = r.fetchall()
    return [
        {
            "week": row.week_start.strftime("%b %d"),
            "completions": int(row.completions),
            "logins": int(row.logins),
        }
        for row in rows
    ]


_branches_cache: list = []
_branches_cache_ts: float = 0.0

@router.get("/branches")
async def list_talentlms_branches(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List all TalentLMS branches (for linking to clients). Cached 10 min."""
    import time
    global _branches_cache, _branches_cache_ts
    if _branches_cache and time.time() - _branches_cache_ts < 600:
        return _branches_cache
    try:
        from app.services.talentlms_sync import get_api_key
        from app.services.talentlms_client import TalentLMSClient
        import httpx, base64
        api_key = get_api_key()
        cred = base64.b64encode(f"{api_key}:".encode()).decode()
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(
                "https://easeca.talentlms.com/api/v2/branches",
                headers={"X-API-Key": api_key, "X-API-Version": "2025-01-01"},
                params={"page[number]": 1, "page[size]": 100}
            )
            if resp.status_code == 200:
                data = resp.json()
                _branches_cache = data.get("_data", [])
                _branches_cache_ts = time.time()
                return _branches_cache
        return []
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))


@router.get("/{client_id}/summary")
async def get_training_summary(
    client_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    year_row = await db.execute(text("SELECT EXTRACT(YEAR FROM CURRENT_DATE)::int AS y"))
    year = year_row.scalar() or 2026

    r = await db.execute(text("""
        WITH stats AS (
            SELECT
                COUNT(*) FILTER (WHERE status = 'completed') AS completed,
                COUNT(*) FILTER (WHERE status = 'in_progress') AS in_progress,
                COUNT(*) FILTER (WHERE status = 'not_started') AS not_started,
                COUNT(*) FILTER (WHERE status = 'failed') AS failed,
                COUNT(*) AS total,
                COUNT(DISTINCT talentlms_user_id) AS total_users,
                COUNT(DISTINCT talentlms_course_id) AS total_courses,
                ROUND(AVG(completion_percentage)::numeric, 1) AS avg_completion,
                COUNT(*) FILTER (WHERE is_overdue = TRUE) AS overdue_count,
                COUNT(DISTINCT talentlms_user_id) FILTER (WHERE never_logged_in = TRUE) AS never_logged_in
            FROM training_records
            WHERE client_id = :cid
              AND training_year = :year
              AND deleted_at IS NULL
        ),
        client_info AS (
            SELECT talentlms_branch_id, talentlms_branch_name, talentlms_synced_at,
                   nmls_number, name AS company_name
            FROM clients WHERE id = :cid AND deleted_at IS NULL
        )
        SELECT s.*, c.talentlms_branch_id, c.talentlms_branch_name, c.talentlms_synced_at,
               c.nmls_number, c.company_name
        FROM stats s, client_info c
    """), {"cid": client_id, "year": year})

    row = r.first()
    if not row:
        # Still fetch nmls_number even if no training records yet
        ci = await db.execute(text(
            "SELECT nmls_number, name FROM clients WHERE id = :cid AND deleted_at IS NULL"
        ), {"cid": client_id})
        ci_row = ci.first()
        return {
            "configured": False, "branch_id": None, "branch_name": None,
            "nmls_number": ci_row.nmls_number if ci_row else None,
            "company_name": ci_row.name if ci_row else None,
            "total_users": 0, "total_courses": 0, "total_enrollments": 0,
            "completed": 0, "in_progress": 0, "not_started": 0, "failed": 0,
            "completion_rate": 0.0, "avg_completion": 0.0, "overdue_count": 0,
            "never_logged_in": 0,
            "synced_at": None, "training_year": year,
        }

    d = dict(row._mapping)
    total = int(d.get("total") or 0)
    completed = int(d.get("completed") or 0)
    rate = round(completed / total * 100, 1) if total > 0 else 0.0

    return {
        "configured": bool(d.get("talentlms_branch_id")),
        "branch_id": d.get("talentlms_branch_id"),
        "branch_name": d.get("talentlms_branch_name"),
        "nmls_number": d.get("nmls_number"),
        "company_name": d.get("company_name"),
        "total_users": int(d.get("total_users") or 0),
        "total_courses": int(d.get("total_courses") or 0),
        "total_enrollments": total,
        "completed": completed,
        "in_progress": int(d.get("in_progress") or 0),
        "not_started": int(d.get("not_started") or 0),
        "failed": int(d.get("failed") or 0),
        "completion_rate": rate,
        "avg_completion": float(d.get("avg_completion") or 0),
        "overdue_count": int(d.get("overdue_count") or 0),
        "never_logged_in": int(d.get("never_logged_in") or 0),
        "synced_at": str(d.get("talentlms_synced_at")) if d.get("talentlms_synced_at") else None,
        "training_year": year,
    }


@router.get("/{client_id}/courses")
async def get_training_courses(
    client_id: str,
    year: int = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    if not year:
        yr = await db.execute(text("SELECT EXTRACT(YEAR FROM CURRENT_DATE)::int AS y"))
        year = yr.scalar() or 2026

    params = {"cid": client_id, "year": year}

    count_result = await db.execute(text("""
        SELECT COUNT(*) FROM (
            SELECT 1 FROM training_records
            WHERE client_id = :cid
              AND training_year = :year
              AND deleted_at IS NULL
            GROUP BY talentlms_course_id, course_name, course_code, course_track
        ) sub
    """), params)
    total = count_result.scalar() or 0

    r = await db.execute(text("""
        SELECT
            talentlms_course_id,
            course_name,
            course_code,
            course_track,
            COUNT(*) AS total_enrolled,
            COUNT(*) FILTER (WHERE status = 'completed') AS completed,
            COUNT(*) FILTER (WHERE status = 'in_progress') AS in_progress,
            COUNT(*) FILTER (WHERE status = 'not_started') AS not_started,
            COUNT(*) FILTER (WHERE status = 'failed') AS failed,
            ROUND(
                COUNT(*) FILTER (WHERE status = 'completed')::numeric
                / NULLIF(COUNT(*), 0) * 100, 1
            ) AS completion_rate,
            ROUND(AVG(completion_percentage)::numeric, 1) AS avg_completion
        FROM training_records
        WHERE client_id = :cid
          AND training_year = :year
          AND deleted_at IS NULL
        GROUP BY talentlms_course_id, course_name, course_code, course_track
        ORDER BY course_track, course_name
        LIMIT :limit OFFSET :offset
    """), {**params, "limit": per_page, "offset": (page - 1) * per_page})

    rows = r.fetchall()
    return paginated_response([dict(row._mapping) for row in rows], total, page, per_page)


@router.get("/{client_id}/users")
async def get_training_users(
    client_id: str,
    year: int = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    if not year:
        yr = await db.execute(text("SELECT EXTRACT(YEAR FROM CURRENT_DATE)::int AS y"))
        year = yr.scalar() or 2026

    params = {"cid": client_id, "year": year}

    count_result = await db.execute(text("""
        SELECT COUNT(*) FROM (
            SELECT 1 FROM training_records
            WHERE client_id = :cid
              AND training_year = :year
              AND deleted_at IS NULL
            GROUP BY talentlms_user_id, person_name, person_email, person_type
        ) sub
    """), params)
    total = count_result.scalar() or 0

    r = await db.execute(text("""
        SELECT
            talentlms_user_id,
            person_name,
            person_email,
            person_type,
            COUNT(*) AS courses_assigned,
            COUNT(*) FILTER (WHERE status = 'completed') AS courses_completed,
            COUNT(*) FILTER (WHERE status = 'in_progress') AS courses_in_progress,
            ROUND(
                COUNT(*) FILTER (WHERE status = 'completed')::numeric
                / NULLIF(COUNT(*), 0) * 100, 1
            ) AS completion_rate,
            MAX(last_activity_at) AS last_activity,
            BOOL_OR(is_overdue) AS has_overdue
        FROM training_records
        WHERE client_id = :cid
          AND training_year = :year
          AND deleted_at IS NULL
        GROUP BY talentlms_user_id, person_name, person_email, person_type
        ORDER BY person_name
        LIMIT :limit OFFSET :offset
    """), {**params, "limit": per_page, "offset": (page - 1) * per_page})

    rows = r.fetchall()
    return paginated_response([dict(row._mapping) for row in rows], total, page, per_page)



@router.get("/{client_id}/records")
async def get_training_records(
    client_id: str,
    year: int = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=2000),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Return individual training_records rows for the per-learner x per-course table."""
    if not year:
        yr = await db.execute(text("SELECT EXTRACT(YEAR FROM CURRENT_DATE)::int AS y"))
        year = yr.scalar() or 2026

    params = {"cid": client_id, "year": year}

    count_result = await db.execute(text("""
        SELECT COUNT(*) FROM training_records
        WHERE client_id = :cid
          AND training_year = :year
          AND deleted_at IS NULL
    """), params)
    total = count_result.scalar() or 0

    r = await db.execute(text("""
        SELECT
            id::text,
            talentlms_user_id,
            person_name,
            person_email,
            person_type,
            talentlms_course_id,
            course_name,
            course_code,
            training_year,
            status,
            completion_percentage,
            enrolled_at,
            completed_at,
            due_date,
            never_logged_in,
            is_overdue,
            days_overdue
        FROM training_records
        WHERE client_id = :cid
          AND training_year = :year
          AND deleted_at IS NULL
        ORDER BY person_name, course_name
        LIMIT :limit OFFSET :offset
    """), {**params, "limit": per_page, "offset": (page - 1) * per_page})

    rows = r.fetchall()
    return paginated_response([dict(row._mapping) for row in rows], total, page, per_page)


@router.put("/{client_id}/config")
async def configure_training(
    client_id: str,
    data: TrainingConfigUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    await db.execute(text("""
        UPDATE clients
        SET talentlms_branch_id = :bid, talentlms_branch_name = :bname, updated_at = NOW()
        WHERE id = :cid AND deleted_at IS NULL
    """), {"bid": data.talentlms_branch_id, "bname": data.talentlms_branch_name, "cid": client_id})
    await db.commit()
    try:
        await audit_service.log_activity(db, action="update", entity_type="clients", entity_id=str(client_id), user_id=None, details={"talentlms_branch_id": data.talentlms_branch_id})
    except Exception:
        pass
    return {"ok": True, "branch_id": data.talentlms_branch_id, "branch_name": data.talentlms_branch_name}


@router.get("/{client_id}/config")
async def get_training_config(
    client_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    r = await db.execute(text("""
        SELECT talentlms_branch_id, talentlms_branch_name, talentlms_synced_at,
               nmls_number, name AS company_name
        FROM clients WHERE id = :cid AND deleted_at IS NULL
    """), {"cid": client_id})
    row = r.first()
    if not row:
        raise HTTPException(status_code=404, detail="Client not found")
    d = dict(row._mapping)

    # ── NMLS-based auto-discovery ─────────────────────────────────────────
    # If no branch linked yet, try to find a TalentLMS branch matching this
    # client's NMLS number or company name. Auto-link on match.
    if not d.get("talentlms_branch_id") and d.get("nmls_number"):
        try:
            from app.services.talentlms_sync import get_api_key
            import httpx, re as _re
            api_key = get_api_key()
            async with httpx.AsyncClient(timeout=10) as http:
                resp = await http.get(
                    "https://easeca.talentlms.com/api/v2/branches",
                    headers={"X-API-Key": api_key, "X-API-Version": "2025-01-01"},
                    params={"page[number]": 1, "page[size]": 200},
                )
            if resp.status_code == 200:
                branches = resp.json().get("_data", [])
                nmls = str(d["nmls_number"]).strip()
                company_norm = _re.sub(r"[^a-z0-9]", "", (d.get("company_name") or "").lower())
                matched_id, matched_name = None, None
                for b in branches:
                    desc = str(b.get("description") or "")
                    # Match ONLY on NMLS number in branch description.
                    # To link a branch: put the client NMLS number in the
                    # TalentLMS branch description field (e.g. "2237880").
                    if nmls and nmls in desc:
                        matched_id = b.get("id")
                        matched_name = b.get("name")
                        break
                if matched_id:
                    await db.execute(text("""
                        UPDATE clients
                        SET talentlms_branch_id = :bid, talentlms_branch_name = :bname, updated_at = NOW()
                        WHERE id = :cid
                    """), {"bid": str(matched_id), "bname": matched_name, "cid": client_id})
                    await db.commit()
                    logger.info("Auto-linked client %s (NMLS %s) to TalentLMS branch %s (%s)",
                                client_id, nmls, matched_id, matched_name)
                    d["talentlms_branch_id"] = str(matched_id)
                    d["talentlms_branch_name"] = matched_name
        except Exception as e:
            logger.warning("TalentLMS auto-discovery failed for client %s: %s", client_id, e)

    return {
        "configured": bool(d.get("talentlms_branch_id")),
        "branch_id": d.get("talentlms_branch_id"),
        "branch_name": d.get("talentlms_branch_name"),
        "nmls_number": d.get("nmls_number"),
        "company_name": d.get("company_name"),
        "synced_at": str(d["talentlms_synced_at"]) if d.get("talentlms_synced_at") else None,
    }


@router.post("/{client_id}/sync")
async def trigger_sync(
    client_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Trigger a manual TalentLMS sync for this client (runs in background)."""
    try:
        from app.services.talentlms_sync import sync_client_training, get_api_key
        get_api_key()  # Validate key is configured before backgrounding
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))

    async def _run():
        from app.core.database import async_session_factory
        async with async_session_factory() as session:
            from app.services.talentlms_sync import sync_client_training
            try:
                result = await sync_client_training(session, client_id)
                await session.commit()
                logger.info("TalentLMS sync complete for client %s: %s", client_id, result)
            except Exception as e:
                await session.rollback()
                logger.error("TalentLMS sync failed for client %s: %s", client_id, e)

    background_tasks.add_task(_run)
    try:
        await audit_service.log_activity(db, action="create", entity_type="training_sync", entity_id=str(client_id), user_id=None, details={"trigger": "manual"})
    except Exception:
        pass
    return {"ok": True, "message": "Sync started in background"}


