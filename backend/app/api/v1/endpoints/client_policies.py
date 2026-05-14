"""Client policy generation endpoints.

All endpoints require set_tenant_context_internal (X-Service-Key).

Routes:
  GET  /clients/{client_id}/policies/questions
  POST /clients/{client_id}/policies/answers
  GET  /clients/{client_id}/policies/packages
  POST /clients/{client_id}/policies/generate
  GET  /clients/{client_id}/policies/packages/{package_id}
  PATCH /clients/{client_id}/policies/documents/{doc_id}
  GET  /clients/{client_id}/policies/published
  GET  /clients/{client_id}/policies/documents/{doc_id}/download
"""

from __future__ import annotations

import asyncio
import logging
import uuid
from typing import Any, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import async_session_factory, get_db
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.core.security import CurrentUser
from app.services.policy_generation_service import (
    generate_policy_package,
    get_package_with_documents,
    get_presigned_download_url,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/clients", tags=["policies"])


# ── Request / Response schemas ─────────────────────────────────────────────


class AnswerItem(BaseModel):
    question_code: str
    answer: Any


class SaveAnswersRequest(BaseModel):
    answers: list[AnswerItem]


class GenerateRequest(BaseModel):
    policy_codes: Optional[list[str]] = None


class UpdateDocumentStatusRequest(BaseModel):
    status: str


# ── Helpers ────────────────────────────────────────────────────────────────


async def _require_client(db: AsyncSession, client_id: str) -> dict[str, Any]:
    """Raise 404 if client not found."""
    row = await db.execute(
        text(
            "SELECT id::text, company_name FROM clients "
            "WHERE id = :id AND deleted_at IS NULL"
        ),
        {"id": client_id},
    )
    r = row.mappings().first()
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")
    return dict(r)


def _to_camel(name: str) -> str:
    """Convert snake_case to camelCase."""
    components = name.split("_")
    return components[0] + "".join(x.title() for x in components[1:])


def _camel_dict(d: dict[str, Any]) -> dict[str, Any]:
    """Recursively convert a dict's keys from snake_case to camelCase."""
    result: dict[str, Any] = {}
    for k, v in d.items():
        if isinstance(v, dict):
            result[_to_camel(k)] = _camel_dict(v)
        elif isinstance(v, list):
            result[_to_camel(k)] = [
                _camel_dict(i) if isinstance(i, dict) else i for i in v
            ]
        else:
            result[_to_camel(k)] = v
    return result


def _serialize_row(row: Any) -> dict[str, Any]:
    """Convert a SQLAlchemy mapping row to a plain dict."""
    d: dict[str, Any] = {}
    for k, v in row.items():
        if hasattr(v, "isoformat"):
            d[k] = v.isoformat()
        elif isinstance(v, uuid.UUID):
            d[k] = str(v)
        else:
            d[k] = v
    return d


# ── Endpoints ──────────────────────────────────────────────────────────────


@router.get("/{client_id}/policies/questions")
async def get_policy_questions(
    client_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List all active policy questions with current client answers.

    Groups questions by section for frontend display.
    """
    await _require_client(db, client_id)

    # Load all active questions
    q_rows = await db.execute(
        text(
            "SELECT id::text, code, question_text, question_type, options, "
            "scope, pool, template_ids, display_order, is_required, "
            "help_text, drives_placeholder, drives_clause_rule "
            "FROM policy_questions "
            "WHERE is_active = TRUE AND deleted_at IS NULL "
            "ORDER BY scope, display_order"
        )
    )
    questions = [dict(r) for r in q_rows.mappings().all()]

    # Load client's current answers
    ans_rows = await db.execute(
        text(
            "SELECT question_code, answer "
            "FROM client_policy_answers "
            "WHERE client_id = :client_id"
        ),
        {"client_id": client_id},
    )
    answers_by_code = {r.question_code: r.answer for r in ans_rows.mappings().all()}

    # Merge answers into questions and group by section
    _SECTION_MAP = {
        "SQ-001": "Company Info", "SQ-007A": "Company Info",
        "SQ-002": "Compliance Personnel", "SQ-003": "Compliance Personnel",
        "SQ-008": "Operations", "SQ-009": "Operations",
        "SQ-010": "Operations", "SQ-011": "Products & Technology",
        "SQ-012": "Operations", "SQ-013": "Products & Technology",
        "SQ-014": "Products & Technology",
        "SQ-015": "Risk & Regulatory", "SQ-016": "Risk & Regulatory",
        "SQ-017": "Risk & Regulatory", "SQ-018": "Risk & Regulatory",
        "SQ-019": "Operations", "SQ-020": "Risk & Regulatory",
        "SQ-022": "Risk & Regulatory", "SQ-023": "Operations",
        "SQ-024": "Risk & Regulatory",
        "SQ-025": "Company Info", "SQ-026": "Company Info", "SQ-027": "Company Info",
        "SQ-028": "Risk & Regulatory",
        "SQ-029": "Key Personnel", "SQ-030": "Key Personnel",
        "SQ-031": "Key Personnel", "SQ-032": "Key Personnel",
        "SQ-033": "Key Personnel", "SQ-034": "Key Personnel",
        "SQ-035": "Key Personnel", "SQ-036": "Key Personnel",
        "SQ-036A": "Key Personnel", "SQ-037": "Key Personnel",
        "SQ-038": "Company Info", "SQ-039": "Operations",
        "SQ-040": "Operations", "SQ-041": "Operations", "SQ-042": "Operations",
    }
    _DEFAULT_SECTION = "Products & Technology"

    sections: dict[str, list[dict[str, Any]]] = {}
    for q in questions:
        q["current_answer"] = answers_by_code.get(q["code"])
        section = _SECTION_MAP.get(q["code"], _DEFAULT_SECTION)
        sections.setdefault(section, []).append(_camel_dict(q))

    section_order = [
        "Company Info", "Compliance Personnel", "Key Personnel",
        "Operations", "Products & Technology", "Risk & Regulatory",
    ]
    result = [
        {"section": sec, "questions": sections[sec]}
        for sec in section_order
        if sec in sections
    ]
    # Append any unclassified sections
    for sec, qs in sections.items():
        if sec not in section_order:
            result.append({"section": sec, "questions": qs})

    total = sum(len(s["questions"]) for s in result)
    answered = sum(
        1 for s in result
        for q in s["questions"]
        if q.get("currentAnswer") is not None
    )

    return {
        "sections": result,
        "total": total,
        "answered": answered,
        "completeness": round((answered / total * 100) if total > 0 else 0, 1),
    }


@router.post("/{client_id}/policies/answers", status_code=status.HTTP_200_OK)
async def save_policy_answers(
    client_id: str,
    body: SaveAnswersRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Save/update questionnaire answers for a client.

    Upserts to client_policy_answers.
    """
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to save policy answers")
    await _require_client(db, client_id)

    if body.answers:
        await db.execute(
            text(
                "INSERT INTO client_policy_answers "
                "(client_id, question_code, answer, updated_at, updated_by) "
                "VALUES (:client_id, :code, :answer::jsonb, NOW(), :updated_by) "
                "ON CONFLICT (client_id, question_code) DO UPDATE SET "
                "answer = EXCLUDED.answer, updated_at = NOW(), updated_by = EXCLUDED.updated_by"
            ),
            [
                {
                    "client_id": client_id,
                    "code": item.question_code,
                    "answer": __import__("json").dumps(item.answer),
                    "updated_by": str(current_user.sub) if current_user else None,
                }
                for item in body.answers
            ],
        )

    await db.commit()
    return {"saved": len(body.answers)}


@router.get("/{client_id}/policies/packages")
async def list_packages(
    client_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List all policy packages for a client, newest first."""
    await _require_client(db, client_id)

    rows = await db.execute(
        text(
            "SELECT p.id::text, p.client_id::text, p.pool, p.status, "
            "p.policy_codes, p.generated_at, p.error_message, p.created_at, "
            "COUNT(d.id) AS document_count "
            "FROM client_policy_packages p "
            "LEFT JOIN client_policy_documents d ON d.package_id = p.id AND d.deleted_at IS NULL "
            "WHERE p.client_id = :client_id AND p.deleted_at IS NULL "
            "GROUP BY p.id "
            "ORDER BY p.created_at DESC"
        ),
        {"client_id": client_id},
    )
    packages = []
    for row in rows.mappings().all():
        d = dict(row)
        if d.get("generated_at") and hasattr(d["generated_at"], "isoformat"):
            d["generated_at"] = d["generated_at"].isoformat()
        if d.get("created_at") and hasattr(d["created_at"], "isoformat"):
            d["created_at"] = d["created_at"].isoformat()
        packages.append(_camel_dict(d))
    return {"items": packages, "total": len(packages)}


@router.post("/{client_id}/policies/generate", status_code=status.HTTP_202_ACCEPTED)
async def generate_policies(
    client_id: str,
    body: GenerateRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Create a policy package and kick off async generation.

    Returns 202 immediately with the package_id.
    The generation runs in the background.
    """
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to generate policies")
    await _require_client(db, client_id)

    # Determine which policies to generate
    if body.policy_codes:
        policy_codes = body.policy_codes
    else:
        # Default: all active templates
        rows = await db.execute(
            text(
                "SELECT code FROM policy_templates "
                "WHERE is_active = TRUE AND deleted_at IS NULL "
                "ORDER BY code"
            )
        )
        policy_codes = [r.code for r in rows.mappings().all()]

    if not policy_codes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No policy templates available",
        )

    # Create the package record
    package_id = str(uuid.uuid4())
    await db.execute(
        text(
            "INSERT INTO client_policy_packages "
            "(id, client_id, pool, status, policy_codes, created_at) "
            "VALUES (:id, :client_id, 'broker', 'pending', :codes::jsonb, NOW())"
        ),
        {
            "id": package_id,
            "client_id": client_id,
            "codes": __import__("json").dumps(policy_codes),
        },
    )
    await db.commit()

    # Launch background generation with a fresh DB session
    user_id = str(current_user.sub) if current_user else None

    async def _run_generation():
        async with async_session_factory() as bg_db:
            await generate_policy_package(
                db=bg_db,
                client_id=client_id,
                package_id=package_id,
                policy_codes=policy_codes,
                generated_by=user_id,
            )

    background_tasks.add_task(_run_generation)

    return {"packageId": package_id, "status": "pending", "policyCodes": policy_codes}


@router.get("/{client_id}/policies/packages/{package_id}")
async def get_package(
    client_id: str,
    package_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Get a package with all its documents."""
    await _require_client(db, client_id)

    pkg = await get_package_with_documents(db, package_id, client_id)
    if not pkg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Package not found")

    # Serialize datetimes
    for k in ("generated_at", "created_at"):
        if pkg.get(k) and hasattr(pkg[k], "isoformat"):
            pkg[k] = pkg[k].isoformat()

    for doc in pkg.get("documents", []):
        for k in ("approved_at", "published_at", "revoked_at", "created_at"):
            if doc.get(k) and hasattr(doc[k], "isoformat"):
                doc[k] = doc[k].isoformat()

    return _camel_dict(pkg)


@router.patch("/{client_id}/policies/documents/{doc_id}", status_code=status.HTTP_200_OK)
async def update_document_status(
    client_id: str,
    doc_id: str,
    body: UpdateDocumentStatusRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Update document status: draft→approved, approved→published, published→revoked."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update policy document status")
    await _require_client(db, client_id)

    allowed_transitions = {
        "approved": "draft",
        "published": "approved",
        "revoked": "published",
    }
    new_status = body.status
    if new_status not in allowed_transitions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status '{new_status}'. Allowed: {list(allowed_transitions.keys())}",
        )

    # Check current status
    row = await db.execute(
        text(
            "SELECT id::text, status FROM client_policy_documents "
            "WHERE id = :doc_id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"doc_id": doc_id, "client_id": client_id},
    )
    doc = row.mappings().first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    expected_current = allowed_transitions[new_status]
    if doc["status"] != expected_current:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot transition from '{doc['status']}' to '{new_status}'",
        )

    user_id = str(current_user.sub) if current_user else None

    # Build the SET clause for the timestamp column
    ts_col = {
        "approved": "approved_at = NOW(), approved_by = :user_id",
        "published": "published_at = NOW()",
        "revoked": "revoked_at = NOW()",
    }[new_status]

    await db.execute(
        text(
            f"UPDATE client_policy_documents "
            f"SET status = :status, {ts_col} "
            f"WHERE id = :doc_id AND client_id = :client_id"
        ),
        {"status": new_status, "doc_id": doc_id, "client_id": client_id, "user_id": user_id},
    )
    await db.commit()

    # Return updated document
    upd = await db.execute(
        text(
            "SELECT id::text, package_id::text, client_id::text, policy_code, "
            "policy_name, status, s3_key, version, "
            "approved_by::text, approved_at, published_at, revoked_at, created_at "
            "FROM client_policy_documents "
            "WHERE id = :doc_id"
        ),
        {"doc_id": doc_id},
    )
    doc_row = dict(upd.mappings().first())
    for k in ("approved_at", "published_at", "revoked_at", "created_at"):
        if doc_row.get(k) and hasattr(doc_row[k], "isoformat"):
            doc_row[k] = doc_row[k].isoformat()
    return _camel_dict(doc_row)


@router.get("/{client_id}/policies/published")
async def get_published_documents(
    client_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List only published documents for this client."""
    await _require_client(db, client_id)

    rows = await db.execute(
        text(
            "SELECT id::text, package_id::text, client_id::text, policy_code, "
            "policy_name, status, version, published_at, created_at "
            "FROM client_policy_documents "
            "WHERE client_id = :client_id AND status = 'published' AND deleted_at IS NULL "
            "ORDER BY policy_code"
        ),
        {"client_id": client_id},
    )
    docs = []
    for row in rows.mappings().all():
        d = dict(row)
        for k in ("published_at", "created_at"):
            if d.get(k) and hasattr(d[k], "isoformat"):
                d[k] = d[k].isoformat()
        docs.append(_camel_dict(d))
    return {"items": docs, "total": len(docs)}


@router.get("/{client_id}/policies/documents/{doc_id}/download")
async def download_document(
    client_id: str,
    doc_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Generate a presigned S3 URL for a policy document."""
    await _require_client(db, client_id)

    url = await get_presigned_download_url(db, doc_id, client_id, expires_in=3600)
    if not url:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found or has no file attached",
        )
    return {"url": url, "expiresIn": 3600}
