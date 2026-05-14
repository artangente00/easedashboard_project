"""Client CMS Index + policy document inventory endpoints.

Powers the Client Profile → Policies tab (CMS governance view):

  GET    /clients/{client_id}/cms/dashboard                 → KPI summary
  GET    /clients/{client_id}/cms/policy-documents          → list documents
  POST   /clients/{client_id}/cms/policy-documents          → create one
  PATCH  /clients/{client_id}/cms/policy-documents/{doc_id} → update
  DELETE /clients/{client_id}/cms/policy-documents/{doc_id} → soft delete
  GET    /clients/{client_id}/cms/index                     → list CMS index rows
  POST   /clients/{client_id}/cms/index                     → create one
  PATCH  /clients/{client_id}/cms/index/{row_id}            → update
  DELETE /clients/{client_id}/cms/index/{row_id}            → soft delete
  POST   /clients/{client_id}/cms/seed                      → idempotent master-template seed

Seed data lives in `app.services.cms_index_seed` (extracted from the CMS Index
xlsx). The unique index on (client_id, template_key) makes the seed idempotent —
re-running it won't duplicate rows, and any client-side customization is
preserved.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.services.cms_index_seed import POLICY_TEMPLATES, CMS_INDEX_TEMPLATES


router = APIRouter(prefix="/clients/{client_id}/cms", tags=["cms-index"])


# ── Status derivation ────────────────────────────────────────────────────────

def _derive_status(
    most_recent_approval: Optional[date],
    review_cycle: Optional[str],
) -> tuple[Optional[date], str]:
    """Given a last-approval date and review cadence, return (next_review_due, status)."""
    if not most_recent_approval:
        return None, "not_scheduled"

    cycle = (review_cycle or "Annually").lower()
    # Default to annual for anything we don't recognize.
    months = {
        "annually": 12,
        "biennially": 24,
        "quarterly": 3,
        "semi-annually": 6,
    }.get(cycle, 12)

    # Simple month arithmetic.
    year_delta = months // 12
    month_delta = months % 12
    next_year = most_recent_approval.year + year_delta
    next_month = most_recent_approval.month + month_delta
    if next_month > 12:
        next_year += 1
        next_month -= 12
    # Clamp day so e.g. Jan 31 + 1mo → Feb 28
    try:
        next_due = date(next_year, next_month, most_recent_approval.day)
    except ValueError:
        # Day doesn't exist in target month — fall back to the last day of the month.
        from calendar import monthrange
        last_day = monthrange(next_year, next_month)[1]
        next_due = date(next_year, next_month, last_day)

    today = date.today()
    days_until = (next_due - today).days
    if days_until < 0:
        status_str = "overdue"
    elif days_until <= 30:
        status_str = "due_soon"
    else:
        status_str = "current"
    return next_due, status_str


# ── Schemas ──────────────────────────────────────────────────────────────────

class PolicyDocumentCreate(BaseModel):
    name: str
    document_type: str  # 'policy' | 'procedure' | 'charter' | 'job_aid'
    review_cycle: str = "Annually"
    initial_approval_date: Optional[str] = None
    most_recent_approval_date: Optional[str] = None
    stakeholder: Optional[str] = None
    applicability: str = "applicable"
    cms_area: Optional[str] = None
    regulatory_citation: Optional[str] = None
    notes: Optional[str] = None
    document_file_url: Optional[str] = None
    document_file_name: Optional[str] = None


class PolicyDocumentUpdate(BaseModel):
    name: Optional[str] = None
    document_type: Optional[str] = None
    review_cycle: Optional[str] = None
    initial_approval_date: Optional[str] = None
    most_recent_approval_date: Optional[str] = None
    stakeholder: Optional[str] = None
    applicability: Optional[str] = None
    cms_area: Optional[str] = None
    regulatory_citation: Optional[str] = None
    notes: Optional[str] = None
    document_file_url: Optional[str] = None
    document_file_name: Optional[str] = None


class CmsIndexRowCreate(BaseModel):
    cms_area: str
    sub_category: Optional[str] = None
    compliance_requirement: str
    responsible_team: Optional[str] = None
    procedure_job_aid: Optional[str] = None
    testing_controls: Optional[str] = None
    regulatory_citation: Optional[str] = None
    notes: Optional[str] = None
    applicability: str = "applicable"


class CmsIndexRowUpdate(BaseModel):
    cms_area: Optional[str] = None
    sub_category: Optional[str] = None
    compliance_requirement: Optional[str] = None
    responsible_team: Optional[str] = None
    procedure_job_aid: Optional[str] = None
    testing_controls: Optional[str] = None
    regulatory_citation: Optional[str] = None
    notes: Optional[str] = None
    applicability: Optional[str] = None


# ── Helpers ──────────────────────────────────────────────────────────────────

_DOC_COLS = (
    "id, client_id, name, document_type, review_cycle, initial_approval_date, "
    "most_recent_approval_date, next_review_due_date, stakeholder, status, "
    "applicability, cms_area, regulatory_citation, notes, document_file_url, "
    "document_file_name, template_key, created_at, updated_at"
)
_IDX_COLS = (
    "id, client_id, cms_area, sub_category, compliance_requirement, "
    "responsible_team, procedure_job_aid, testing_controls, regulatory_citation, "
    "notes, applicability, template_key, created_at, updated_at"
)


def _parse_date(s: Optional[str]) -> Optional[date]:
    if not s:
        return None
    if isinstance(s, date):
        return s
    try:
        return datetime.fromisoformat(s).date()
    except Exception:
        try:
            return datetime.strptime(s, "%Y-%m-%d").date()
        except Exception:
            return None


# ── Dashboard KPIs ───────────────────────────────────────────────────────────

@router.get("/dashboard")
async def dashboard(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Aggregated counts by document_type + status for the Dashboard sub-tab."""
    rows = await db.execute(
        text("""
            SELECT document_type, status, COUNT(*)
            FROM client_cms_documents
            WHERE client_id = :cid
              AND deleted_at IS NULL
              AND applicability = 'applicable'
            GROUP BY document_type, status
        """),
        {"cid": str(client_id)},
    )
    buckets: dict[str, dict[str, int]] = {
        "policy": {"current": 0, "due_soon": 0, "overdue": 0, "not_scheduled": 0, "total": 0},
        "procedure": {"current": 0, "due_soon": 0, "overdue": 0, "not_scheduled": 0, "total": 0},
        "charter": {"current": 0, "due_soon": 0, "overdue": 0, "not_scheduled": 0, "total": 0},
        "job_aid": {"current": 0, "due_soon": 0, "overdue": 0, "not_scheduled": 0, "total": 0},
    }
    overall = {"current": 0, "due_soon": 0, "overdue": 0, "not_scheduled": 0, "total": 0}
    for doc_type, st, count in rows:
        if doc_type in buckets:
            buckets[doc_type][st] = count
            buckets[doc_type]["total"] += count
        overall[st] = overall.get(st, 0) + count
        overall["total"] += count

    return {"overall": overall, "by_type": buckets}


# ── Policy Documents ────────────────────────────────────────────────────────

@router.get("/policy-documents")
async def list_policy_documents(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    rows = await db.execute(
        text(f"""
            SELECT {_DOC_COLS}
            FROM client_cms_documents
            WHERE client_id = :cid AND deleted_at IS NULL
            ORDER BY document_type, name
        """),
        {"cid": str(client_id)},
    )
    return {"items": [dict(r._mapping) for r in rows]}


@router.post("/policy-documents", status_code=status.HTTP_201_CREATED)
async def create_policy_document(
    client_id: UUID,
    payload: PolicyDocumentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create policy documents")
    most_recent = _parse_date(payload.most_recent_approval_date)
    next_due, status_str = _derive_status(most_recent, payload.review_cycle)

    row = await db.execute(
        text(f"""
            INSERT INTO client_cms_documents
                (client_id, name, document_type, review_cycle, initial_approval_date,
                 most_recent_approval_date, next_review_due_date, stakeholder, status,
                 applicability, cms_area, regulatory_citation, notes,
                 document_file_url, document_file_name)
            VALUES
                (:cid, :name, :type, :cycle, :initial, :recent, :next_due, :stake, :status,
                 :apply, :area, :cite, :notes, :url, :fname)
            RETURNING {_DOC_COLS}
        """),
        {
            "cid": str(client_id),
            "name": payload.name,
            "type": payload.document_type,
            "cycle": payload.review_cycle,
            "initial": _parse_date(payload.initial_approval_date),
            "recent": most_recent,
            "next_due": next_due,
            "stake": payload.stakeholder,
            "status": status_str,
            "apply": payload.applicability,
            "area": payload.cms_area,
            "cite": payload.regulatory_citation,
            "notes": payload.notes,
            "url": payload.document_file_url,
            "fname": payload.document_file_name,
        },
    )
    await db.commit()
    return dict(row.one()._mapping)


@router.patch("/policy-documents/{doc_id}")
async def update_policy_document(
    client_id: UUID,
    doc_id: UUID,
    payload: PolicyDocumentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update policy documents")
    # Load current row to fill any gaps before recomputing status.
    existing = await db.execute(
        text("SELECT review_cycle, most_recent_approval_date FROM client_cms_documents WHERE id = :id AND deleted_at IS NULL"),
        {"id": str(doc_id)},
    )
    row = existing.first()
    if not row:
        raise HTTPException(status_code=404, detail="Document not found")

    new_cycle = payload.review_cycle or row.review_cycle
    new_recent = (
        _parse_date(payload.most_recent_approval_date)
        if payload.most_recent_approval_date is not None
        else row.most_recent_approval_date
    )
    next_due, status_str = _derive_status(new_recent, new_cycle)

    # Build dynamic SET
    fields: dict[str, Any] = {
        "name": payload.name,
        "document_type": payload.document_type,
        "review_cycle": payload.review_cycle,
        "initial_approval_date": _parse_date(payload.initial_approval_date) if payload.initial_approval_date is not None else None,
        "most_recent_approval_date": new_recent if payload.most_recent_approval_date is not None else None,
        "stakeholder": payload.stakeholder,
        "applicability": payload.applicability,
        "cms_area": payload.cms_area,
        "regulatory_citation": payload.regulatory_citation,
        "notes": payload.notes,
        "document_file_url": payload.document_file_url,
        "document_file_name": payload.document_file_name,
    }
    set_clauses = []
    params: dict[str, Any] = {"id": str(doc_id), "cid": str(client_id)}
    for k, v in fields.items():
        if v is not None:
            set_clauses.append(f"{k} = :{k}")
            params[k] = v
    # Always refresh next_review_due_date + status from current state.
    set_clauses.append("next_review_due_date = :next_due")
    set_clauses.append("status = :status_str")
    params["next_due"] = next_due
    params["status_str"] = status_str
    set_clauses.append("updated_at = now()")

    result = await db.execute(
        text(f"UPDATE client_cms_documents SET {', '.join(set_clauses)} WHERE id = :id AND client_id = :cid AND deleted_at IS NULL RETURNING {_DOC_COLS}"),
        params,
    )
    updated = result.first()
    if not updated:
        raise HTTPException(status_code=404, detail="Document not found")
    await db.commit()
    return dict(updated._mapping)


@router.delete("/policy-documents/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_policy_document(
    client_id: UUID,
    doc_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    await db.execute(
        text("UPDATE client_cms_documents SET deleted_at = now() WHERE id = :id AND client_id = :cid AND deleted_at IS NULL"),
        {"id": str(doc_id), "cid": str(client_id)},
    )
    await db.commit()


# ── CMS Index rows ──────────────────────────────────────────────────────────

@router.get("/index")
async def list_cms_index(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    rows = await db.execute(
        text(f"""
            SELECT {_IDX_COLS}
            FROM client_cms_index
            WHERE client_id = :cid AND deleted_at IS NULL
            ORDER BY cms_area, sub_category, compliance_requirement
        """),
        {"cid": str(client_id)},
    )
    return {"items": [dict(r._mapping) for r in rows]}


@router.post("/index", status_code=status.HTTP_201_CREATED)
async def create_cms_index_row(
    client_id: UUID,
    payload: CmsIndexRowCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create CMS index rows")
    row = await db.execute(
        text(f"""
            INSERT INTO client_cms_index
                (client_id, cms_area, sub_category, compliance_requirement, responsible_team,
                 procedure_job_aid, testing_controls, regulatory_citation, notes, applicability)
            VALUES
                (:cid, :area, :sub, :req, :team, :proc, :ctrl, :cite, :notes, :apply)
            RETURNING {_IDX_COLS}
        """),
        {
            "cid": str(client_id),
            "area": payload.cms_area,
            "sub": payload.sub_category,
            "req": payload.compliance_requirement,
            "team": payload.responsible_team,
            "proc": payload.procedure_job_aid,
            "ctrl": payload.testing_controls,
            "cite": payload.regulatory_citation,
            "notes": payload.notes,
            "apply": payload.applicability,
        },
    )
    await db.commit()
    return dict(row.one()._mapping)


@router.patch("/index/{row_id}")
async def update_cms_index_row(
    client_id: UUID,
    row_id: UUID,
    payload: CmsIndexRowUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update CMS index rows")
    fields = payload.model_dump(exclude_unset=True)
    if not fields:
        raise HTTPException(status_code=422, detail="No fields to update")
    set_clauses = [f"{k} = :{k}" for k in fields]
    set_clauses.append("updated_at = now()")
    params = {**fields, "id": str(row_id), "cid": str(client_id)}
    result = await db.execute(
        text(f"UPDATE client_cms_index SET {', '.join(set_clauses)} WHERE id = :id AND client_id = :cid AND deleted_at IS NULL RETURNING {_IDX_COLS}"),
        params,
    )
    updated = result.first()
    if not updated:
        raise HTTPException(status_code=404, detail="CMS index row not found")
    await db.commit()
    return dict(updated._mapping)


@router.delete("/index/{row_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_cms_index_row(
    client_id: UUID,
    row_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    await db.execute(
        text("UPDATE client_cms_index SET deleted_at = now() WHERE id = :id AND client_id = :cid AND deleted_at IS NULL"),
        {"id": str(row_id), "cid": str(client_id)},
    )
    await db.commit()


# ── Seed from master template ───────────────────────────────────────────────

@router.post("/seed")
async def seed_cms_for_client(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to seed CMS")
    """Apply the EASE master CMS template to this client.

    Idempotent: rows with the same (client_id, template_key) pair are skipped,
    so existing customizations are preserved. Returns counts inserted.
    """
    inserted_docs = 0
    for tpl in POLICY_TEMPLATES:
        result = await db.execute(
            text("""
                INSERT INTO client_cms_documents
                    (client_id, name, document_type, review_cycle,
                     regulatory_citation, template_key)
                SELECT :cid, :name, :type, :cycle, :cite, :key
                WHERE NOT EXISTS (
                    SELECT 1 FROM client_cms_documents
                    WHERE client_id = :cid AND template_key = :key AND deleted_at IS NULL
                )
                RETURNING id
            """),
            {
                "cid": str(client_id),
                "name": tpl["name"],
                "type": tpl["document_type"],
                "cycle": tpl.get("review_cycle", "Annually"),
                "cite": tpl.get("regulatory_citation"),
                "key": tpl["template_key"],
            },
        )
        if result.first():
            inserted_docs += 1

    inserted_rows = 0
    for tpl in CMS_INDEX_TEMPLATES:
        result = await db.execute(
            text("""
                INSERT INTO client_cms_index
                    (client_id, cms_area, sub_category, compliance_requirement,
                     responsible_team, procedure_job_aid, testing_controls,
                     regulatory_citation, template_key)
                SELECT :cid, :area, :sub, :req, :team, :proc, :ctrl, :cite, :key
                WHERE NOT EXISTS (
                    SELECT 1 FROM client_cms_index
                    WHERE client_id = :cid AND template_key = :key AND deleted_at IS NULL
                )
                RETURNING id
            """),
            {
                "cid": str(client_id),
                "area": tpl["cms_area"],
                "sub": tpl.get("sub_category") or None,
                "req": tpl["compliance_requirement"],
                "team": tpl.get("responsible_team") or None,
                "proc": tpl.get("procedure_job_aid") or None,
                "ctrl": tpl.get("testing_controls") or None,
                "cite": tpl.get("regulatory_citation") or None,
                "key": tpl["template_key"],
            },
        )
        if result.first():
            inserted_rows += 1

    await db.commit()
    return {
        "inserted_policy_documents": inserted_docs,
        "inserted_cms_index_rows": inserted_rows,
    }
