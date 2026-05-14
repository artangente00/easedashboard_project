"""Policy document generation service for EASE Dashboard.

Adapted from Policy Hound's generation_service.py.

Flow:
1. Load client profile + policy answers from client_policy_answers
2. For each selected policy code, look up template from policy_templates
3. Download the .docx template from policy-hound-production-templates S3
4. Build a Jinja2 context from client data + questionnaire answers
5. Render the template using docxtpl (via docx_renderer_service)
6. Apply branding (header/footer, colors)
7. Upload rendered .docx to policy-hound-production-generated S3
8. Create client_policy_documents rows
9. Update client_policy_packages.status
"""

import asyncio
import io
import logging
import uuid
import zipfile
from datetime import date, datetime
from typing import Any, Optional

import asyncio
import boto3
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.docx_renderer_service import build_template_context, render_template
# Claude AI clause selection intentionally disabled — using direct template rendering
# from app.services.clause_selection_service import (
#     evaluate_clause_selections,
#     get_clause_context,
# )

logger = logging.getLogger(__name__)

# ── S3 buckets ─────────────────────────────────────────────────────────────
TEMPLATES_BUCKET = "policy-hound-production-templates"
GENERATED_BUCKET = "policy-hound-production-generated"
AWS_REGION = "us-east-1"

# ── Branding defaults ──────────────────────────────────────────────────────
_DEFAULT_PRIMARY = "#1B3A5C"
_DEFAULT_ACCENT = "#4BACC6"


# ── S3 helpers ─────────────────────────────────────────────────────────────


def _s3_client():
    return boto3.client("s3", region_name=AWS_REGION)


async def _download_template(s3_key: str) -> bytes:
    """Download a template .docx from policy-hound-production-templates."""
    loop = asyncio.get_event_loop()
    def _get():
        s3 = _s3_client()
        resp = s3.get_object(Bucket=TEMPLATES_BUCKET, Key=s3_key)
        return resp["Body"].read()
    return await loop.run_in_executor(None, _get)


async def _upload_generated(content: bytes, s3_key: str) -> None:
    """Upload a rendered .docx to policy-hound-production-generated."""
    loop = asyncio.get_event_loop()
    def _put():
        s3 = _s3_client()
        s3.put_object(
            Bucket=GENERATED_BUCKET,
            Key=s3_key,
            Body=content,
            ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        )
    await loop.run_in_executor(None, _put)


async def _presign_download(s3_key: str, expires_in: int = 3600) -> str:
    """Generate a presigned URL for a generated document."""
    loop = asyncio.get_event_loop()
    def _presign():
        s3 = _s3_client()
        return s3.generate_presigned_url(
            "get_object",
            Params={"Bucket": GENERATED_BUCKET, "Key": s3_key},
            ExpiresIn=expires_in,
        )
    return await loop.run_in_executor(None, _presign)


# ── Client data helpers ────────────────────────────────────────────────────


async def _load_client(db: AsyncSession, client_id: str) -> Optional[dict[str, Any]]:
    """Load client profile data from the clients table."""
    row = await db.execute(
        text(
            "SELECT id, company_name, nmls_number, primary_email, primary_phone, "
            "address_line1, address_line2, city, state, zip_code, status "
            "FROM clients WHERE id = :id AND deleted_at IS NULL"
        ),
        {"id": client_id},
    )
    r = row.mappings().first()
    if not r:
        return None
    return dict(r)


async def _load_policy_answers(db: AsyncSession, client_id: str) -> dict[str, Any]:
    """Load all policy questionnaire answers for a client.

    Returns a flat dict of {question_code: answer}.
    """
    rows = await db.execute(
        text(
            "SELECT question_code, answer "
            "FROM client_policy_answers "
            "WHERE client_id = :client_id"
        ),
        {"client_id": client_id},
    )
    return {row.question_code: row.answer for row in rows.mappings().all()}


async def _load_template(db: AsyncSession, code: str) -> Optional[dict[str, Any]]:
    """Load an active template record by code."""
    row = await db.execute(
        text(
            "SELECT id, code, name, pool, s3_key, version "
            "FROM policy_templates "
            "WHERE code = :code AND is_active = TRUE AND deleted_at IS NULL"
        ),
        {"code": code},
    )
    r = row.mappings().first()
    return dict(r) if r else None


async def _load_questions_with_clause_rules(db: AsyncSession) -> list[dict[str, Any]]:
    """Load all active questions that have clause rules (for Claude evaluation)."""
    rows = await db.execute(
        text(
            "SELECT id::text, code, question_text, drives_clause_rule, template_ids "
            "FROM policy_questions "
            "WHERE is_active = TRUE AND drives_clause_rule IS NOT NULL AND drives_clause_rule != '' "
            "AND deleted_at IS NULL"
        )
    )
    return [dict(r) for r in rows.mappings().all()]


async def _load_placeholder_questions(db: AsyncSession) -> list[dict[str, Any]]:
    """Load all active questions that map to a placeholder variable."""
    rows = await db.execute(
        text(
            "SELECT id::text, code, question_text, drives_placeholder, template_ids "
            "FROM policy_questions "
            "WHERE is_active = TRUE AND drives_placeholder IS NOT NULL AND drives_placeholder != '' "
            "AND deleted_at IS NULL"
        )
    )
    return [dict(r) for r in rows.mappings().all()]


def _build_placeholder_map(
    answers: dict[str, Any],
    placeholder_questions: list[dict[str, Any]],
) -> dict[str, Any]:
    """Map question_code answers to their drives_placeholder variable names."""
    placeholders: dict[str, Any] = {}
    for q in placeholder_questions:
        code = q["code"]
        placeholder = q["drives_placeholder"]
        if not placeholder:
            continue
        answer = answers.get(code)
        if answer is not None and answer != "":
            placeholders[placeholder] = answer

    # Resolve "(Same as Designated Compliance Person)" references
    compliance_name = placeholders.get("compliance_officer_name", "")
    same_as = "(Same as Designated Compliance Person)"
    for key, value in list(placeholders.items()):
        if value == same_as:
            placeholders[key] = compliance_name

    return placeholders


def _build_output_filename(
    policy_code: str,
    policy_name: str,
    company_name: str,
    package_id: str,
) -> str:
    """Build a human-friendly output filename."""
    clean_company = company_name.replace(" ", "_").replace("/", "_")
    clean_company = "".join(c for c in clean_company if c.isalnum() or c in ("_", "-"))

    clean_policy = policy_name.replace(" ", "_")
    clean_policy = "".join(c for c in clean_policy if c.isalnum() or c in ("_", "-"))

    short_pkg = str(package_id).split("-")[0]
    return f"{policy_code}_{clean_policy}-{clean_company}-{short_pkg}.docx"


def _apply_simple_branding(
    rendered_bytes: bytes,
    company_name: str,
    primary_color: str = _DEFAULT_PRIMARY,
) -> bytes:
    """Apply minimal branding (color replacement) to a rendered .docx.

    Full branding (logo, favicon) is available via the branding_service
    but requires client logo S3 keys not yet stored in EASE Dashboard.
    This version does XML-level color replacement only.
    """
    import re
    import zipfile as _zf

    # Template standard colors (from Policy Hound templates)
    _TEMPLATE_PRIMARY = "2E4057"
    _TEMPLATE_ACCENT = "4A7C9B"
    primary_hex = primary_color.lstrip("#").upper()

    try:
        buf_in = io.BytesIO(rendered_bytes)
        buf_out = io.BytesIO()

        with _zf.ZipFile(buf_in, "r") as zin:
            with _zf.ZipFile(buf_out, "w", _zf.ZIP_DEFLATED) as zout:
                for item in zin.infolist():
                    data = zin.read(item.filename)
                    if item.filename.endswith(".xml") and "/theme/" not in item.filename:
                        text_data = data.decode("utf-8")
                        text_data = re.sub(_TEMPLATE_PRIMARY, primary_hex, text_data, flags=re.IGNORECASE)
                        text_data = re.sub(_TEMPLATE_ACCENT, primary_hex, text_data, flags=re.IGNORECASE)
                        data = text_data.encode("utf-8")
                    zout.writestr(item, data)

        buf_out.seek(0)
        return buf_out.read()
    except Exception as e:
        logger.warning("branding_apply_failed", extra={"error": str(e)})
        return rendered_bytes


# ── Core generation ────────────────────────────────────────────────────────


async def generate_policy_package(
    db: AsyncSession,
    client_id: str,
    package_id: str,
    policy_codes: list[str],
    generated_by: Optional[str] = None,
) -> None:
    """Generate all policy documents for a package.

    This is called as a background task. Updates the package status and
    creates client_policy_documents rows for each generated file.

    Args:
        db: Database session (fresh session should be used for background tasks).
        client_id: UUID string of the client.
        package_id: UUID string of the package record.
        policy_codes: List of BR-XXX codes to generate.
        generated_by: UUID string of the user who triggered generation.
    """
    logger.info(
        "policy_generation_started",
        extra={"client_id": client_id, "package_id": package_id, "codes": policy_codes},
    )

    # Update package to generating
    await db.execute(
        text(
            "UPDATE client_policy_packages "
            "SET status = 'generating' "
            "WHERE id = :pkg_id"
        ),
        {"pkg_id": package_id},
    )
    await db.commit()

    # Load client data
    client_data = await _load_client(db, client_id)
    if not client_data:
        await db.execute(
            text(
                "UPDATE client_policy_packages "
                "SET status = 'failed', error_message = :err "
                "WHERE id = :pkg_id"
            ),
            {"err": f"Client {client_id} not found", "pkg_id": package_id},
        )
        await db.commit()
        return

    # Load answers
    answers = await _load_policy_answers(db, client_id)

    # Load questions for placeholder and clause resolution
    placeholder_questions = await _load_placeholder_questions(db)
    clause_questions = await _load_questions_with_clause_rules(db)

    # Build placeholder map
    placeholder_map = _build_placeholder_map(answers, placeholder_questions)

    # Claude AI clause selection disabled — render templates directly with placeholder values
    clause_context = {}

    company_name = client_data.get("company_name", "Unknown")
    generated_count = 0
    errors: list[str] = []

    for code in policy_codes:
        # Load template record
        template = await _load_template(db, code)
        if not template:
            errors.append(f"Template {code} not found or inactive")
            logger.warning("template_not_found", extra={"code": code})
            continue

        try:
            # Download template from S3
            template_bytes = await _download_template(template["s3_key"])

            # Build Jinja2 context
            questionnaire_with_placeholders = dict(answers)
            questionnaire_with_placeholders["placeholders"] = placeholder_map

            context = build_template_context(
                client_data={
                    "company_name": company_name,
                    "nmls_id": client_data.get("nmls_number") or "",
                    "primary_contact": {
                        "email": client_data.get("primary_email") or "",
                        "phone": client_data.get("primary_phone") or "",
                    },
                    "headquarters_address": ", ".join(filter(None, [
                        client_data.get("address_line1"),
                        client_data.get("city"),
                        client_data.get("state"),
                        client_data.get("zip_code"),
                    ])),
                    "client_category": "broker",
                    "entity_type": "",
                    "state_of_incorporation": client_data.get("state") or "",
                    "licensed_states": [],
                    "effective_date": None,
                    "coverage_tier": None,
                    "policy_limits": None,
                    "selected_policies": policy_codes,
                    "regulatory_notes": None,
                    "primary_color": _DEFAULT_PRIMARY,
                    "accent_color": _DEFAULT_ACCENT,
                    "header_text": None,
                    "footer_text": None,
                    "is_active": True,
                },
                questionnaire_answers=questionnaire_with_placeholders,
                template_code=code,
            )

            # Inject clause decisions
            for clause_key, clause_val in clause_context.items():
                if clause_key not in context:
                    context[clause_key] = clause_val

            # Render the document
            rendered_bytes = render_template(template_bytes, context)

            # Apply minimal branding
            rendered_bytes = _apply_simple_branding(rendered_bytes, company_name)

            # Build output S3 path
            output_filename = _build_output_filename(
                code, template["name"], company_name, package_id
            )
            s3_key = f"ease-dashboard/{client_id}/{package_id}/{code}/{output_filename}"

            # Upload to S3
            await _upload_generated(rendered_bytes, s3_key)

            # Create client_policy_documents row
            await db.execute(
                text(
                    "INSERT INTO client_policy_documents "
                    "(package_id, client_id, policy_code, policy_name, status, s3_key, version, created_at) "
                    "VALUES (:pkg_id, :client_id, :code, :name, 'draft', :s3_key, 1, NOW())"
                ),
                {
                    "pkg_id": package_id,
                    "client_id": client_id,
                    "code": code,
                    "name": template["name"],
                    "s3_key": s3_key,
                },
            )
            await db.commit()
            generated_count += 1

            logger.info(
                "policy_document_generated",
                extra={"code": code, "s3_key": s3_key},
            )

        except Exception as e:
            errors.append(f"{code}: {str(e)}")
            logger.error(
                "policy_document_generation_failed",
                extra={"code": code, "error": str(e)},
            )

    # Update package status
    if generated_count == 0:
        final_status = "failed"
        error_msg = "; ".join(errors) if errors else "No documents generated"
    elif errors:
        final_status = "complete"
        error_msg = f"Partial success. Errors: {'; '.join(errors)}"
    else:
        final_status = "complete"
        error_msg = None

    await db.execute(
        text(
            "UPDATE client_policy_packages "
            "SET status = :status, generated_at = NOW(), "
            "generated_by = :gen_by, error_message = :err "
            "WHERE id = :pkg_id"
        ),
        {
            "status": final_status,
            "gen_by": generated_by,
            "err": error_msg,
            "pkg_id": package_id,
        },
    )
    await db.commit()

    logger.info(
        "policy_generation_complete",
        extra={
            "package_id": package_id,
            "generated": generated_count,
            "errors": len(errors),
            "status": final_status,
        },
    )


# ── Query helpers ─────────────────────────────────────────────────────────


async def get_package_with_documents(
    db: AsyncSession,
    package_id: str,
    client_id: str,
) -> Optional[dict[str, Any]]:
    """Load a package and its documents."""
    pkg_row = await db.execute(
        text(
            "SELECT id::text, client_id::text, pool, status, policy_codes, "
            "generated_at, generated_by::text, s3_zip_key, error_message, created_at "
            "FROM client_policy_packages "
            "WHERE id = :pkg_id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"pkg_id": package_id, "client_id": client_id},
    )
    pkg = pkg_row.mappings().first()
    if not pkg:
        return None

    pkg_dict = dict(pkg)

    docs_rows = await db.execute(
        text(
            "SELECT id::text, package_id::text, client_id::text, policy_code, "
            "policy_name, status, s3_key, version, "
            "approved_by::text, approved_at, published_at, revoked_at, created_at "
            "FROM client_policy_documents "
            "WHERE package_id = :pkg_id AND deleted_at IS NULL "
            "ORDER BY policy_code"
        ),
        {"pkg_id": package_id},
    )
    pkg_dict["documents"] = [dict(r) for r in docs_rows.mappings().all()]
    return pkg_dict


async def get_presigned_download_url(
    db: AsyncSession,
    doc_id: str,
    client_id: str,
    expires_in: int = 3600,
) -> Optional[str]:
    """Generate a presigned S3 URL for a policy document."""
    row = await db.execute(
        text(
            "SELECT s3_key FROM client_policy_documents "
            "WHERE id = :doc_id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"doc_id": doc_id, "client_id": client_id},
    )
    r = row.mappings().first()
    if not r or not r["s3_key"]:
        return None
    return await _presign_download(r["s3_key"], expires_in=expires_in)
