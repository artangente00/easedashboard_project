"""Client onboarding wizard endpoints.

The Next.js wizard at web-app/components/onboarding/NewClientOnboardingWizard.tsx
calls these three endpoints (via the proxy at app/api/clients/[id]/onboarding/route.ts):

  GET  /clients/{client_id}/onboarding           — composite read of all step data
  PUT  /clients/{client_id}/onboarding           — per-step save: { step, data }
  POST /clients/{client_id}/onboarding/complete  — flip status to ACTIVE

The PUT dispatcher persists step data into the appropriate tables. Some fields
without proper columns yet (county, fiscal_year_end_day, branch toggles,
documentsNotAvailable map) live in clients.notes as JSON — this matches what
the Next.js proxy already parses on read. Schema cleanup is Ship 4.

The legacy `/onboarding` listing of `client_onboarding_steps` (the per-client
checklist used by the Onboarding Queue, not the wizard) was moved to
/clients/{id}/onboarding-steps so the paths don't conflict.
"""
from __future__ import annotations

import logging
from datetime import date
from typing import Any, Optional
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.services import audit_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/clients/{client_id}/onboarding", tags=["onboarding"])

# Catalog router lives at /onboarding/catalog (not client-scoped) — the wizard
# fetches the price book once on Step 1 mount.
catalog_router = APIRouter(prefix="/onboarding", tags=["onboarding"])

# Tier mismatch endpoint lives under /clients/{id} so it cohabits with the
# Contract sub-tab; defined separately to keep the prefix clean.
mismatch_router = APIRouter(prefix="/clients/{client_id}", tags=["onboarding"])


# Required documents — keep in sync with the wizard's hard-coded list.
REQUIRED_DOC_TYPES: list[str] = [
    "OPERATING_AGREEMENT_OR_BYLAWS",
    "EIN_LETTER_CP575",
    "POLICIES_AND_PROCEDURES",
    "COMPENSATION_PLAN",
    "EMPLOYMENT_AGREEMENT_SAMPLE",
    "INDEPENDENT_CONTRACTOR_AGREEMENT_SAMPLE",
    "PAST_EXAM_REPORT",
]


# Tier base monthly prices in cents — mirrors stripe_service.TIER_AMOUNTS so
# the wizard's Summary of Fees ties out to what's billed.
TIER_BASE_CENTS: dict[str, int] = {
    "launch": 99900,
    "grow": 149900,
    "scale": 259900,
    "thrive": 499900,
    "enterprise": 599900,
    "enterprise_plus": 799900,
}

TIER_LABELS: dict[str, str] = {
    "launch": "Launch",
    "grow": "Grow",
    "scale": "Scale",
    "thrive": "Thrive",
    "enterprise": "Enterprise",
    "enterprise_plus": "Enterprise Plus",
}

TIER_BLURBS: dict[str, str] = {
    "launch": "For mortgage companies not yet licensed and preparing to enter the market.",
    "grow": "For smaller teams licensed in 1–5 states.",
    "scale": "For growing companies in 6–12 states needing structured oversight.",
    "thrive": "For high-volume companies in 13–34 states with full-scale compliance needs.",
    "enterprise": "For national companies in 35+ states with up to 100 LOs.",
    "enterprise_plus": "For national companies in 35+ states with 101–1,000 LOs.",
}

# `clients.tier` maps to the lower_snake key; `tier_included_services.tier`
# uses the human-readable label. Keep both in lockstep.
TIER_INCLUDED_LABEL: dict[str, str] = {
    "launch": "Launch",
    "grow": "Grow",
    "scale": "Scale",
    "thrive": "Thrive",
    "enterprise": "Enterprise",
    "enterprise_plus": "Enterprise Plus",
}

# Pipeline Management isn't priced in the DB yet — record the structural
# choices the SOS form offers so the wizard can render the dropdown. Pricing
# rolls in when EASE finalizes the per-level rate card.
PIPELINE_LEVELS: list[dict[str, Any]] = [
    {"level": 1, "label": "Level 1 — 1–50 monthly applications"},
    {"level": 2, "label": "Level 2 — 51–100 monthly applications"},
    {"level": 3, "label": "Level 3 — 101–200 monthly applications"},
    {"level": 4, "label": "Level 4 — 201+ monthly applications"},
]


# ── Catalog (price book for the wizard's Plan & Services step) ─────────


@catalog_router.get("/catalog")
async def get_catalog(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict[str, Any]:
    """Returns the pricing catalog the wizard renders in Step 1 — tiers with
    their included services, à la carte rate card, LO bands, pipeline levels."""
    # Tier-included service map (tier label → list of service names).
    inc_r = await db.execute(
        text(
            "SELECT tier, service_name FROM tier_included_services "
            "ORDER BY tier, service_name"
        )
    )
    included_by_tier: dict[str, list[str]] = {}
    for row in inc_r:
        included_by_tier.setdefault(row.tier, []).append(row.service_name)

    tiers = [
        {
            "key": key,
            "label": TIER_LABELS[key],
            "blurb": TIER_BLURBS[key],
            "monthly_cents": cents,
            "included_services": included_by_tier.get(TIER_INCLUDED_LABEL[key], []),
        }
        for key, cents in TIER_BASE_CENTS.items()
    ]

    # À la carte rate card.
    al_r = await db.execute(
        text(
            """
            SELECT service_name, service_category, billing_frequency,
                   price_launch_grow, price_scale, price_thrive_ent, price_flat,
                   notes
            FROM alacarte_pricing
            ORDER BY service_category, service_name
            """
        )
    )
    alacarte = [dict(row._mapping) for row in al_r]

    # LO bands (the SOS form lets the user pick "N/A" too).
    lo_r = await db.execute(
        text(
            "SELECT band, label, lo_min, lo_max, monthly_fee "
            "FROM lo_band_pricing ORDER BY band"
        )
    )
    lo_bands: list[dict[str, Any]] = [
        {"band": 0, "label": "Not applicable", "lo_min": 0, "lo_max": 0, "monthly_fee": 0}
    ]
    lo_bands.extend(dict(row._mapping) for row in lo_r)

    return {
        "tiers": tiers,
        "alacarte_bands": [
            {"key": "launch_grow", "label": "Launch–Grow"},
            {"key": "scale", "label": "Scale"},
            {"key": "thrive_enterprise", "label": "Thrive–Enterprise"},
        ],
        "alacarte": alacarte,
        "lo_bands": lo_bands,
        "pipeline_models": [
            {"key": "lead_based", "label": "Lead-Based Business Model"},
            {"key": "self_gen", "label": "Self-Gen Business Model"},
        ],
        "pipeline_levels": PIPELINE_LEVELS,
    }


# ── Tier mismatch (H7) ─────────────────────────────────────────────────


@mismatch_router.get("/tier-mismatch")
async def get_tier_mismatch(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict[str, Any]:
    """Detect drift between the SOS contract and operational reality.

    Three checks (all local — no live Stripe call):
      1. UNDER-DELIVERY: tier-included services that aren't contracted yet.
      2. OVER-DELIVERY: performing services > contracted services.
      3. TIER UNDER-PRICED: contracted recurring add-ons exceed 25% of the
         tier base, suggesting the client should be on a higher tier.
    """
    cid = str(client_id)
    cli = (await db.execute(
        text(
            "SELECT tier::text AS tier, service_tier, "
            "num_svc_contracted, num_svc_performing, "
            "monthly_subscription, monthly_alacarte "
            "FROM clients WHERE id = :cid AND deleted_at IS NULL"
        ),
        {"cid": cid},
    )).first()
    if not cli:
        raise HTTPException(status_code=404, detail="Client not found")

    reasons: list[str] = []

    if cli.tier:
        tier_label = cli.tier.replace("_", " ").title()
        included = await db.execute(
            text(
                "SELECT service_name FROM tier_included_services "
                "WHERE tier = :tier"
            ),
            {"tier": tier_label},
        )
        included_names = {r.service_name for r in included}

        contracted = await db.execute(
            text(
                "SELECT service_name FROM client_service_levels "
                "WHERE client_id = :cid AND is_contracted = true"
            ),
            {"cid": cid},
        )
        contracted_names = {r.service_name for r in contracted}

        missing_included = included_names - contracted_names
        if missing_included:
            reasons.append(
                "Tier includes services that aren't marked contracted yet: "
                + ", ".join(sorted(missing_included)[:5])
                + ("…" if len(missing_included) > 5 else "")
            )

    perf = int(cli.num_svc_performing or 0)
    contracted_n = int(cli.num_svc_contracted or 0)
    if perf > contracted_n:
        reasons.append(
            f"Performing {perf} services but only contracted for "
            f"{contracted_n} — over-delivery."
        )

    sub = float(cli.monthly_subscription or 0)
    al = float(cli.monthly_alacarte or 0)
    if sub > 0 and al > sub * 0.25:
        reasons.append(
            f"Recurring add-ons (${al:.0f}/mo) exceed 25% of the tier base "
            f"(${sub:.0f}/mo). Consider upgrading the tier."
        )

    return {
        "has_mismatch": bool(reasons),
        "reasons": reasons,
        "severity": "warning" if reasons else "ok",
    }


# ── GET ────────────────────────────────────────────────────────────────


@router.get("")
async def get_onboarding(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict[str, Any]:
    """Composite read for the onboarding wizard's resume flow."""
    cid = str(client_id)

    client_r = await db.execute(
        text(
            """
            SELECT id, name, nmls_id, nmls_status, status, is_active,
                   entity_type, state_of_formation, address, city, state,
                   zip_code, county, established_date,
                   fiscal_year_end_month, fiscal_year_end_day,
                   handles_company_license_renewals, handles_registered_agent,
                   onboarding_completion_percent, notes, tier, service_tier,
                   engagement_type, alacarte_band, lo_band, lo_band_fee,
                   pipeline_mgmt_model, pipeline_mgmt_level,
                   preferred_partner_credit, monthly_subscription,
                   monthly_alacarte, total_monthly_revenue,
                   ein, dba_name, category,
                   no_branches, no_dba_team, no_corporate_team,
                   email, phone, website,
                   version
            FROM clients WHERE id = :cid AND deleted_at IS NULL
            """
        ),
        {"cid": cid},
    )
    row = client_r.first()
    if not row:
        raise HTTPException(status_code=404, detail="Client not found")
    out: dict[str, Any] = dict(row._mapping)

    # Services (flat ID list — legacy feature-toggle set)
    sv = await db.execute(
        text("SELECT id, service_id FROM client_services WHERE client_id = :cid"),
        {"cid": cid},
    )
    out["client_services"] = [dict(r._mapping) for r in sv]

    # Contracted SOS line items (Plan step).
    csl = await db.execute(
        text(
            """
            SELECT id, service_name, service_category, is_contracted, is_performing,
                   billing_frequency, pricing_tier_group, unit_price, quantity,
                   line_total, notes
            FROM client_service_levels
            WHERE client_id = :cid
            ORDER BY service_category, service_name
            """
        ),
        {"cid": cid},
    )
    out["client_service_levels"] = [dict(r._mapping) for r in csl]

    # Licenses
    lic = await db.execute(
        text(
            """
            SELECT id, state, license_name_type, license_number, status,
                   effective_date, expires_date, license_type
            FROM company_licenses
            WHERE client_id = :cid AND deleted_at IS NULL
            ORDER BY state
            """
        ),
        {"cid": cid},
    )
    out["company_licenses"] = [dict(r._mapping) for r in lic]

    # Documents (file metadata only)
    doc = await db.execute(
        text(
            """
            SELECT id, category, file_name, file_path, document_type, created_at
            FROM client_documents
            WHERE client_id = :cid AND deleted_at IS NULL
            ORDER BY created_at DESC
            """
        ),
        {"cid": cid},
    )
    out["documents"] = [dict(r._mapping) for r in doc]

    # Contacts
    co = await db.execute(
        text(
            "SELECT id, name, title, email, phone, roles "
            "FROM client_contacts WHERE client_id = :cid"
        ),
        {"cid": cid},
    )
    out["contacts"] = [dict(r._mapping) for r in co]

    # Branding + DBAs
    br = await db.execute(
        text(
            "SELECT id, legal_name, primary_dba, primary_website, primary_logo_url "
            "FROM client_branding WHERE client_id = :cid"
        ),
        {"cid": cid},
    )
    branding_row = br.first()
    if branding_row:
        branding_d = dict(branding_row._mapping)
        dbas = await db.execute(
            text(
                """
                SELECT id, dba_name, nmls_id, state_jurisdictions,
                       is_primary, is_active, notes
                FROM client_dbas
                WHERE client_id = :cid AND deleted_at IS NULL
                """
            ),
            {"cid": cid},
        )
        branding_d["dbas"] = [dict(r._mapping) for r in dbas]
        out["branding"] = branding_d
    else:
        out["branding"] = None

    # People
    pp = await db.execute(
        text(
            """
            SELECT id, full_name, email, phone, nmls_id, role,
                   employment_status, worker_classification
            FROM people WHERE client_id = :cid
            """
        ),
        {"cid": cid},
    )
    out["people"] = [dict(r._mapping) for r in pp]

    # Branches (HQ + regular together; the proxy splits them)
    bch = await db.execute(
        text(
            """
            SELECT id, name, nmls_branch_id, address, city, state, zip_code,
                   phone, email, website, is_main_office, is_active, manager_id
            FROM client_branches WHERE client_id = :cid
            """
        ),
        {"cid": cid},
    )
    out["branches"] = [dict(r._mapping) for r in bch]

    # Teams
    tm = await db.execute(
        text(
            """
            SELECT id, name, team_type, branch_id, dba_id, manager_id, is_active
            FROM client_teams WHERE client_id = :cid
            """
        ),
        {"cid": cid},
    )
    out["teams"] = [dict(r._mapping) for r in tm]

    # Control Persons (MU2) — table already exists from archived migration
    # 006; uses person_name (not full_name) and richer MU2 columns we don't
    # touch here. The onboarding step only reads/writes the basics.
    cp = await db.execute(
        text(
            """
            SELECT id, person_name, nmls_id, title, ownership_pct, role_type,
                   background_check_status, notes
            FROM control_persons
            WHERE client_id = :cid AND deleted_at IS NULL
            ORDER BY ownership_pct DESC NULLS LAST, person_name
            """
        ),
        {"cid": cid},
    )
    out["control_persons"] = [dict(r._mapping) for r in cp]

    # Document waivers — was clients.notes.documentsNotAvailable.
    dw = await db.execute(
        text(
            "SELECT document_type FROM client_document_waivers "
            "WHERE client_id = :cid"
        ),
        {"cid": cid},
    )
    out["documentsNotAvailable"] = {row.document_type: True for row in dw}

    return out


# ── PUT (per-step save) ────────────────────────────────────────────────


class StepUpdate(BaseModel):
    step: str
    data: Optional[dict[str, Any]] = None
    # Optimistic-lock token. Send the `version` returned by GET; if another
    # writer beat you to it, the PUT returns 409 and the wizard refreshes +
    # replays. Optional for backward compat — omitted PUTs proceed without
    # locking (existing behavior).
    version: Optional[int] = None


@router.put("")
async def update_step(
    client_id: UUID,
    body: StepUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict[str, Any]:
    """Persist one step's worth of wizard data. Returns the new completion %
    plus the new `version` so the wizard can chain its next save."""
    cid = str(client_id)
    step = body.step
    data = body.data or {}

    chk = await db.execute(
        text("SELECT version FROM clients WHERE id = :cid AND deleted_at IS NULL"),
        {"cid": cid},
    )
    chk_row = chk.first()
    if not chk_row:
        raise HTTPException(status_code=404, detail="Client not found")
    current_version = int(chk_row.version)

    # Optimistic lock — only enforced when the caller sends a version.
    if body.version is not None and int(body.version) != current_version:
        raise HTTPException(
            status_code=409,
            detail={
                "error": "version_conflict",
                "message": (
                    "This client was edited elsewhere. Refresh and re-apply "
                    "your changes."
                ),
                "expected_version": current_version,
                "received_version": int(body.version),
            },
        )

    handlers = {
        "plan": _save_plan,
        "services": _save_services,
        "overview": _save_overview,
        "licensing": _save_licensing,
        "documents": _save_documents,
        "contacts": _save_contacts,
        "branding": _save_branding,
        "headquarters": _save_headquarters,
        "branches": _save_branches,
        "control_persons": _save_control_persons,
        # People are persisted by their own POST/PATCH/DELETE endpoints when
        # the user clicks Add/Edit; the wizard's autosave PUT for this step is
        # a no-op so nothing gets clobbered.
        "people": _save_noop,
        "review": _save_noop,
    }
    handler = handlers.get(step)
    if not handler:
        raise HTTPException(status_code=400, detail=f"Unknown step: {step}")

    await handler(db, cid, data)

    pct = await _compute_completion_percent(db, cid)
    new_version_row = await db.execute(
        text(
            "UPDATE clients SET onboarding_completion_percent = :p, "
            "version = version + 1, "
            "updated_at = NOW() WHERE id = :cid "
            "RETURNING version"
        ),
        {"p": pct, "cid": cid},
    )
    new_version = (new_version_row.scalar() or current_version + 1)
    await db.commit()
    # completionPercent in both casings — Next.js proxy reads either.
    return {
        "completionPercent": pct,
        "completion_percent": pct,
        "version": new_version,
        "ok": True,
    }


# ── POST /complete ─────────────────────────────────────────────────────


@router.post("/complete")
async def complete_onboarding(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    """Activate the client. Gated only on required steps (plan, overview,
    headquarters, contacts-with-primary-compliance); optional steps can be
    filled in after. Completion % keeps tracking overall progress separately.

    Auth: requires `is_team_member` role via `set_tenant_context_team`
    (which uniformly handles JWT, service-key bypass, and the team-member
    role check). Activation is a billing-impacting state change (flips
    client to ACTIVE) — only EASE staff should do it, not clients
    themselves. Step PUTs above remain on the looser
    `set_tenant_context_internal` since the wizard is staff-only by
    convention; this is the explicit gate."""
    cid = str(client_id)
    ready, missing = await _check_activation_ready(db, cid)
    if not ready:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot activate — missing required steps: {', '.join(missing)}",
        )
    pct = await _compute_completion_percent(db, cid)
    name_row = await db.execute(
        text("SELECT name FROM clients WHERE id = :cid"), {"cid": cid}
    )
    client_name = (name_row.first() or (None,))[0] if name_row else None

    # Mirror the SOS contract into the legacy `client_services` UI-toggle
    # table so the client's modules light up on first login. INSERT-IGNORE
    # only — staff toggles set later from the Services tab are preserved.
    await _mirror_sos_to_ui_modules(db, cid)

    await db.execute(
        text(
            """
            UPDATE clients
               SET status = 'ACTIVE',
                   is_active = true,
                   onboarding_completion_percent = :pct,
                   updated_at = NOW()
             WHERE id = :cid AND deleted_at IS NULL
            """
        ),
        {"cid": cid, "pct": pct},
    )

    # Audit trail — non-fatal. Records who flipped the client to ACTIVE
    # and the completion % so back-office can follow up on optional gaps.
    await audit_service.log_activity(
        db,
        action="client.activate",
        entity_type="clients",
        entity_id=cid,
        user_id=current_user.sub,
        user_email=current_user.email,
        client_id=cid,
        client_name=client_name,
        details={
            "completion_percent": pct,
            "activated_via": "onboarding_wizard",
        },
    )

    await db.commit()
    return {"ok": True, "completionPercent": pct}


async def _check_activation_ready(
    db: AsyncSession, cid: str
) -> tuple[bool, list[str]]:
    """Gate for POST /complete. Mirrors the wizard's `requiredStepsComplete`:
    Plan & Services + Company Details + Headquarters + a Primary Compliance
    Contact."""
    missing: list[str] = []

    cli = (await db.execute(
        text(
            "SELECT name, entity_type, state_of_formation, "
            "engagement_type, tier, alacarte_band "
            "FROM clients WHERE id = :cid"
        ),
        {"cid": cid},
    )).first()

    plan_ok = bool(
        cli
        and cli.engagement_type
        and (
            (cli.engagement_type == "full_service" and cli.tier)
            or (cli.engagement_type == "alacarte_only" and cli.alacarte_band)
            or cli.engagement_type == "legacy"
        )
    )
    if not plan_ok:
        missing.append("Plan & Services")

    overview_ok = bool(
        cli and cli.name and cli.entity_type and cli.state_of_formation
    )
    if not overview_ok:
        missing.append("Company Details")

    has_hq = (await db.execute(
        text(
            "SELECT 1 FROM client_branches "
            "WHERE client_id = :cid AND is_main_office = true LIMIT 1"
        ),
        {"cid": cid},
    )).first() is not None
    if not has_hq:
        missing.append("Headquarters")

    has_primary_compliance = False
    for row in await db.execute(
        text("SELECT roles FROM client_contacts WHERE client_id = :cid"),
        {"cid": cid},
    ):
        roles = row.roles or []
        if "Primary Compliance Contact" in roles:
            has_primary_compliance = True
            break
    if not has_primary_compliance:
        missing.append("Primary Compliance Contact")

    return (not missing, missing)


# ── Step handlers ──────────────────────────────────────────────────────


async def _save_noop(db: AsyncSession, cid: str, d: dict[str, Any]) -> None:
    pass


# SOS service name → list of UI module IDs (servicesData.ts) the client should
# see in their sidebar/dashboard once activated. A service can map to multiple
# modules (e.g., training has both MLO + LMS surfaces). Names not in this map
# are billing-only line items with no UI module — skipped silently.
_SOS_NAME_TO_UI_MODULES: dict[str, list[str]] = {
    "BSA/AML & OFAC Audit": ["bsa-aml-ofac-audit"],
    "IT/GLBA Audit": ["glba-it-security"],
    "Bond Audit": ["bond-audit"],
    "LO Social Media": ["marketing-reviews"],
    "Marketing Review": ["marketing-reviews"],
    "Loan File Audit Bundle": ["loan-audits"],
    "Foundational Compliance Assessment": ["compliance-blueprint"],
    "Policies & Procedures": ["policies-procedures"],
    "Compliance Trainings": ["mlo-training", "lms-training"],
    "Complaint Management": ["consumer-complaint-tracker"],
    "Compliance Huddle": ["compliance-huddle"],
    "Compliance Huddle Biweekly": ["compliance-huddle"],
    "Exam Support": ["examinations"],
    "New Company Licensing": ["company-licensing"],
    "MCR / State Filings": ["state-filings", "mortgage-call-report"],
    "Company Licensing": ["company-licensing"],
    "Loan Audits": ["loan-audits"],
    "LO Licensing": ["mlo-licensing"],
    "Reporting": ["compliance-committee"],
    "Pipeline Management": ["pipeline-management"],
}


_VALID_TIERS = set(TIER_BASE_CENTS.keys())
_VALID_BANDS = {"launch_grow", "scale", "thrive_enterprise"}
_VALID_PIPELINE_MODELS = {"lead_based", "self_gen"}
_VALID_ENGAGEMENTS = {"full_service", "alacarte_only", "legacy"}


def _band_for_tier(tier_key: str) -> str:
    """Tier → which alacarte_pricing column to bill add-ons against. Add-ons
    available to all tiers; the band determines the price ladder."""
    if tier_key in ("launch", "grow"):
        return "launch_grow"
    if tier_key == "scale":
        return "scale"
    return "thrive_enterprise"  # thrive, enterprise, enterprise_plus


def _decimal(v: Any) -> float:
    try:
        return float(v) if v is not None else 0.0
    except (TypeError, ValueError):
        return 0.0


async def _save_plan(db: AsyncSession, cid: str, d: dict[str, Any]) -> None:
    """Persist Step 1 — engagement type, tier, à la carte selections, LO band,
    pipeline mgmt, preferred-partner credit. Writes to `clients` plus replaces
    the contracted rows in `client_service_levels`."""
    engagement = d.get("engagementType")
    if engagement not in _VALID_ENGAGEMENTS:
        engagement = None

    tier = (d.get("tier") or "").strip().lower() if d.get("tier") else None
    if tier and tier not in _VALID_TIERS:
        tier = None

    band = d.get("alacarteBand") if engagement == "alacarte_only" else None
    if band not in _VALID_BANDS:
        band = None

    if engagement == "full_service" and tier:
        pricing_band = _band_for_tier(tier)
    elif engagement == "alacarte_only" and band:
        pricing_band = band
    else:
        pricing_band = "launch_grow"  # safe default for the price lookup

    pipeline = d.get("pipelineMgmt") or {}
    pipeline_model = pipeline.get("model")
    if pipeline_model not in _VALID_PIPELINE_MODELS:
        pipeline_model = None
    try:
        pipeline_level = int(pipeline["level"]) if pipeline.get("level") else None
        if pipeline_level is not None and not (1 <= pipeline_level <= 4):
            pipeline_level = None
    except (TypeError, ValueError):
        pipeline_level = None

    try:
        lo_band_int = int(d.get("loBand", 0))
        if not (0 <= lo_band_int <= 7):
            lo_band_int = 0
    except (TypeError, ValueError):
        lo_band_int = 0

    # LO band fee — 0 for band 0, look up otherwise.
    if lo_band_int == 0:
        lo_band_fee = 0.0
    else:
        lo_r = await db.execute(
            text("SELECT monthly_fee FROM lo_band_pricing WHERE band = :b"),
            {"b": lo_band_int},
        )
        lo_row = lo_r.first()
        lo_band_fee = _decimal(lo_row.monthly_fee) if lo_row else 0.0

    # Replace contracted add-on rows. Only items the user picked are written;
    # tier-included services are derived from tier_included_services on read.
    add_ons = d.get("addOns") or []
    if not isinstance(add_ons, list):
        add_ons = []

    # Wipe prior contracted/non-performing add-ons. Keep `is_performing` rows
    # untouched — those are operational state managed elsewhere.
    await db.execute(
        text(
            "DELETE FROM client_service_levels "
            "WHERE client_id = :cid AND is_contracted = true"
        ),
        {"cid": cid},
    )

    monthly_alacarte = 0.0
    one_time_alacarte = 0.0
    for item in add_ons:
        if not isinstance(item, dict) or not item.get("serviceName"):
            continue
        # Pull catalog row to authoritatively derive price + frequency. Trust
        # the wizard's hint but verify against alacarte_pricing.
        cat_r = await db.execute(
            text(
                """
                SELECT service_name, service_category, billing_frequency,
                       price_launch_grow, price_scale, price_thrive_ent, price_flat
                FROM alacarte_pricing WHERE service_name = :n
                """
            ),
            {"n": item["serviceName"]},
        )
        cat = cat_r.first()
        if cat:
            unit = {
                "launch_grow": cat.price_launch_grow,
                "scale": cat.price_scale,
                "thrive_enterprise": cat.price_thrive_ent,
            }[pricing_band]
            if unit is None:
                unit = cat.price_flat
            unit_price = _decimal(unit)
            billing_freq = cat.billing_frequency or "monthly"
            category = cat.service_category
        else:
            # Off-catalog line item — accept but trust client-provided fields.
            unit_price = _decimal(item.get("unitPrice"))
            billing_freq = item.get("billingFrequency") or "monthly"
            category = item.get("category")

        try:
            qty = int(item.get("qty", 1))
            qty = max(qty, 1)
        except (TypeError, ValueError):
            qty = 1

        line_total = unit_price * qty
        if billing_freq == "monthly":
            monthly_alacarte += line_total
        else:
            one_time_alacarte += line_total

        # ON CONFLICT keeps the row's identity stable when the same line
        # gets re-saved (autosave debounce can trigger the same plan write
        # twice in rapid succession; without UPSERT the second hits the
        # (client_id, service_name) unique constraint).
        await db.execute(
            text(
                """
                INSERT INTO client_service_levels
                  (id, client_id, service_name, service_category,
                   is_contracted, is_performing, contracted_date,
                   billing_frequency, pricing_tier_group,
                   unit_price, quantity, notes)
                VALUES
                  (gen_random_uuid(), :cid, :n, :cat,
                   true, false, NULL,
                   :bf, :pb,
                   :up, :qty, :nt)
                ON CONFLICT (client_id, service_name) DO UPDATE SET
                  is_contracted = true,
                  service_category = EXCLUDED.service_category,
                  billing_frequency = EXCLUDED.billing_frequency,
                  pricing_tier_group = EXCLUDED.pricing_tier_group,
                  unit_price = EXCLUDED.unit_price,
                  quantity = EXCLUDED.quantity,
                  notes = EXCLUDED.notes,
                  updated_at = NOW()
                """
            ),
            {
                "cid": cid,
                "n": item["serviceName"],
                "cat": category,
                "bf": billing_freq,
                "pb": pricing_band,
                "up": unit_price,
                "qty": qty,
                "nt": item.get("notes") or None,
            },
        )

    # Tier base monthly fee.
    monthly_subscription = (
        TIER_BASE_CENTS[tier] / 100.0
        if engagement == "full_service" and tier
        else 0.0
    )
    total_monthly = monthly_subscription + monthly_alacarte + lo_band_fee

    # Preferred Partner Credit is a 12-month flag in the SOS, but the column
    # is numeric (a credit amount). For now persist as 1.0 marker / 0.0 — the
    # billing layer can interpret. Migration cleanup later if needed.
    ppc_flag = bool(d.get("preferredPartnerCredit"))
    ppc_value = 1.0 if ppc_flag else 0.0

    is_legacy = engagement == "legacy"
    legacy_notes = (d.get("legacyNotes") or "").strip() if is_legacy else None
    legacy_service_tier = "Legacy" if is_legacy else (TIER_LABELS.get(tier) if tier else None)

    sets = [
        "engagement_type = :et",
        "tier = :tier",
        "service_tier = :stier_label",
        "alacarte_band = :band",
        "lo_band = :lob",
        "lo_band_fee = :lof",
        "pipeline_mgmt_model = :pm",
        "pipeline_mgmt_level = :pl",
        "preferred_partner_credit = :ppc",
        "monthly_subscription = :ms",
        "monthly_alacarte = :ma",
        "total_monthly_revenue = :tot",
        "annual_value = :av",
        "is_legacy_contract = :leg",
        "updated_at = NOW()",
    ]
    params = {
        "cid": cid,
        "et": engagement,
        "tier": tier.upper() if tier else None,  # clienttier enum stores upper
        "stier_label": legacy_service_tier,
        "band": band,
        "lob": lo_band_int if lo_band_int > 0 else None,
        "lof": lo_band_fee,
        "pm": pipeline_model,
        "pl": pipeline_level,
        "ppc": ppc_value,
        "ms": monthly_subscription,
        "ma": monthly_alacarte,
        "tot": total_monthly,
        "av": total_monthly * 12,
        "leg": is_legacy,
    }
    if is_legacy and legacy_notes:
        sets.append("internal_notes = COALESCE(NULLIF(internal_notes, ''), '') || CASE WHEN internal_notes IS NULL OR internal_notes = '' THEN '' ELSE E'\\n\\n' END || :ln")
        params["ln"] = f"[Legacy / Grandfathered] {legacy_notes}"
    await db.execute(
        text(f"UPDATE clients SET {', '.join(sets)} WHERE id = :cid"),
        params,
    )


async def _save_services(db: AsyncSession, cid: str, d: dict[str, Any]) -> None:
    service_ids = d.get("serviceIds") or []
    if not isinstance(service_ids, list):
        return
    await db.execute(
        text("DELETE FROM client_services WHERE client_id = :cid"),
        {"cid": cid},
    )
    for sid in service_ids:
        if not sid:
            continue
        await db.execute(
            text(
                "INSERT INTO client_services (id, client_id, service_id) "
                "VALUES (:id, :cid, :sid)"
            ),
            {"id": str(uuid4()), "cid": cid, "sid": sid},
        )


_VALID_CATEGORIES = {"broker", "lender", "servicer", "other"}


async def _save_overview(db: AsyncSession, cid: str, d: dict[str, Any]) -> None:
    column_map = {
        "legalName": "name",
        "entityType": "entity_type",
        "stateOfFormation": "state_of_formation",
        "nmlsId": "nmls_id",
        "nmlsStatus": "nmls_status",
        "streetAddress": "address",
        "city": "city",
        "state": "state",
        "zipCode": "zip_code",
        # Profile Redesign columns (migration 113).
        "ein": "ein",
        "dbaName": "dba_name",
        "county": "county",
    }
    sets: list[str] = []
    params: dict[str, Any] = {"cid": cid}
    for key, col in column_map.items():
        if key in d:
            sets.append(f"{col} = :{col}")
            params[col] = d[key] or None

    if "category" in d:
        cat = (d.get("category") or "").strip().lower() or None
        if cat and cat not in _VALID_CATEGORIES:
            cat = "other"
        sets.append("category = :cat")
        params["cat"] = cat

    # asyncpg requires a real date object on DATE columns — coerce ISO strings.
    if d.get("dateOfFormation"):
        try:
            params["est"] = date.fromisoformat(d["dateOfFormation"])
            sets.append("established_date = :est")
        except (ValueError, TypeError):
            pass

    for key, col in (
        ("fiscalYearEndMonth", "fiscal_year_end_month"),
        ("fiscalYearEndDay", "fiscal_year_end_day"),
    ):
        raw = d.get(key)
        if raw in (None, ""):
            continue
        try:
            n = int(raw)
        except (TypeError, ValueError):
            continue
        if key == "fiscalYearEndMonth" and not (1 <= n <= 12):
            continue
        if key == "fiscalYearEndDay" and not (1 <= n <= 31):
            continue
        sets.append(f"{col} = :{col}")
        params[col] = n

    if sets:
        sets.append("updated_at = NOW()")
        await db.execute(
            text(f"UPDATE clients SET {', '.join(sets)} WHERE id = :cid"),
            params,
        )


async def _save_licensing(db: AsyncSession, cid: str, d: dict[str, Any]) -> None:
    sets: list[str] = []
    params: dict[str, Any] = {"cid": cid}
    if "handlesCompanyLicenseRenewals" in d:
        sets.append("handles_company_license_renewals = :hclr")
        params["hclr"] = bool(d["handlesCompanyLicenseRenewals"])
    if "handlesRegisteredAgent" in d:
        sets.append("handles_registered_agent = :hra")
        params["hra"] = bool(d["handlesRegisteredAgent"])
    if sets:
        sets.append("updated_at = NOW()")
        await db.execute(
            text(f"UPDATE clients SET {', '.join(sets)} WHERE id = :cid"),
            params,
        )

    licenses = d.get("licenses")
    if isinstance(licenses, list):
        await db.execute(
            text(
                "UPDATE company_licenses SET deleted_at = NOW() "
                "WHERE client_id = :cid AND deleted_at IS NULL"
            ),
            {"cid": cid},
        )
        for L in licenses:
            if not isinstance(L, dict):
                continue
            await db.execute(
                text(
                    """
                    INSERT INTO company_licenses
                      (id, client_id, state, license_name_type, license_number,
                       status, effective_date, expires_date, license_type)
                    VALUES (:id, :cid, :state, :lnt, :lnum, :st, :eff, :exp, :lt)
                    """
                ),
                {
                    "id": str(uuid4()),
                    "cid": cid,
                    "state": L.get("state") or "",
                    "lnt": L.get("licenseNameType") or L.get("licenseType") or "",
                    "lnum": L.get("licenseNumber") or "",
                    "st": L.get("status") or "active",
                    "eff": L.get("effectiveDate") or None,
                    "exp": L.get("expiresDate") or None,
                    "lt": L.get("licenseType") or None,
                },
            )


async def _save_documents(db: AsyncSession, cid: str, d: dict[str, Any]) -> None:
    """Document files are uploaded via /documents; this handler reconciles
    the per-document-type waivers (was clients.notes.documentsNotAvailable
    JSON, now a real client_document_waivers table — migration 114)."""
    not_avail = d.get("notAvailable")
    if not isinstance(not_avail, dict):
        return

    waived_now = {k for k, v in not_avail.items() if v is True}

    existing = await db.execute(
        text(
            "SELECT document_type FROM client_document_waivers "
            "WHERE client_id = :cid"
        ),
        {"cid": cid},
    )
    existing_set = {row.document_type for row in existing}

    to_add = waived_now - existing_set
    to_remove = existing_set - waived_now

    for doc_type in to_add:
        await db.execute(
            text(
                "INSERT INTO client_document_waivers (client_id, document_type) "
                "VALUES (:cid, :dt) "
                "ON CONFLICT (client_id, document_type) DO NOTHING"
            ),
            {"cid": cid, "dt": doc_type},
        )
    if to_remove:
        await db.execute(
            text(
                "DELETE FROM client_document_waivers "
                "WHERE client_id = :cid AND document_type = ANY(:dts)"
            ),
            {"cid": cid, "dts": list(to_remove)},
        )


async def _save_contacts(db: AsyncSession, cid: str, d: dict[str, Any]) -> None:
    contacts = d.get("contacts") or []
    if not isinstance(contacts, list):
        return
    await db.execute(
        text("DELETE FROM client_contacts WHERE client_id = :cid"),
        {"cid": cid},
    )
    for c in contacts:
        if not isinstance(c, dict):
            continue
        if not c.get("name") or not c.get("email"):
            continue
        roles = c.get("roles")
        if isinstance(roles, str):
            roles = [roles]
        elif not isinstance(roles, list):
            roles = []
        await db.execute(
            text(
                """
                INSERT INTO client_contacts
                  (id, client_id, name, title, email, phone, roles)
                VALUES (:id, :cid, :n, :t, :e, :p, :r)
                """
            ),
            {
                "id": c.get("id") or str(uuid4()),
                "cid": cid,
                "n": c["name"],
                "t": c.get("title") or None,
                "e": c["email"],
                "p": c.get("phone") or None,
                "r": roles,
            },
        )
        # F-009 Contacts→People mirror: every Contact is also a Person on the
        # team roster, but not vice versa. Seed a Person row keyed on email
        # so Step 6 doesn't require re-entering the same human; role/NMLS/
        # state-licenses stay blank for the user to fill in. Existing People
        # rows (matched by email) are left untouched — Contacts info never
        # overwrites Step 6 details.
        existing_person = await db.execute(
            text(
                "SELECT 1 FROM people "
                "WHERE client_id = :cid AND lower(email) = lower(:e) "
                "LIMIT 1"
            ),
            {"cid": cid, "e": c["email"]},
        )
        if existing_person.first() is None:
            await db.execute(
                text(
                    """
                    INSERT INTO people (client_id, full_name, email, phone)
                    VALUES (:cid, :n, :e, :p)
                    """
                ),
                {
                    "cid": cid,
                    "n": c["name"],
                    "e": c["email"],
                    "p": c.get("phone") or None,
                },
            )


async def _save_branding(db: AsyncSession, cid: str, d: dict[str, Any]) -> None:
    bd = d.get("brandingData") or d.get("branding") or {}
    if not isinstance(bd, dict):
        bd = {}

    existing = await db.execute(
        text("SELECT id FROM client_branding WHERE client_id = :cid"),
        {"cid": cid},
    )
    bid_row = existing.first()
    if bid_row:
        bid = bid_row.id
        await db.execute(
            text(
                """
                UPDATE client_branding
                   SET legal_name = :ln, primary_dba = :pd,
                       primary_website = :pw, primary_logo_url = :pl,
                       updated_at = NOW()
                 WHERE id = :id
                """
            ),
            {
                "id": bid,
                "ln": bd.get("legalName") or None,
                "pd": bd.get("primaryDba") or None,
                "pw": bd.get("primaryWebsite") or None,
                "pl": bd.get("primaryLogoUrl") or None,
            },
        )
    else:
        bid = str(uuid4())
        await db.execute(
            text(
                """
                INSERT INTO client_branding
                  (id, client_id, legal_name, primary_dba,
                   primary_website, primary_logo_url)
                VALUES (:id, :cid, :ln, :pd, :pw, :pl)
                """
            ),
            {
                "id": bid,
                "cid": cid,
                "ln": bd.get("legalName") or None,
                "pd": bd.get("primaryDba") or None,
                "pw": bd.get("primaryWebsite") or None,
                "pl": bd.get("primaryLogoUrl") or None,
            },
        )

    dbas = bd.get("dbas") or d.get("dbas") or []
    if not isinstance(dbas, list):
        dbas = []
    await db.execute(
        text(
            "UPDATE client_dbas SET deleted_at = NOW() "
            "WHERE client_id = :cid AND deleted_at IS NULL"
        ),
        {"cid": cid},
    )
    for dba in dbas:
        if not isinstance(dba, dict) or not dba.get("dbaName"):
            continue
        sj = dba.get("stateJurisdictions") or []
        if not isinstance(sj, list):
            sj = []
        await db.execute(
            text(
                """
                INSERT INTO client_dbas
                  (id, branding_id, client_id, dba_name, nmls_id,
                   state_jurisdictions, is_primary, is_active, notes)
                VALUES (:id, :bid, :cid, :n, :nm, :sj, :pri, :act, :nt)
                """
            ),
            {
                "id": str(uuid4()),
                "bid": bid,
                "cid": cid,
                "n": dba["dbaName"],
                "nm": dba.get("nmlsId") or None,
                "sj": sj,
                "pri": bool(dba.get("isPrimary", False)),
                "act": bool(dba.get("isActive", True)),
                "nt": dba.get("notes") or None,
            },
        )


async def _save_headquarters(db: AsyncSession, cid: str, d: dict[str, Any]) -> None:
    """Persist the main-office row(s) — one per client in practice but we
    accept a list for consistency with the legacy Branches&Teams payload."""
    headquarters = d.get("headquarters") or []
    if not isinstance(headquarters, list):
        return

    await db.execute(
        text(
            "DELETE FROM client_branches "
            "WHERE client_id = :cid AND is_main_office = true"
        ),
        {"cid": cid},
    )
    for hq in headquarters:
        if not isinstance(hq, dict):
            continue
        await db.execute(
            text(
                """
                INSERT INTO client_branches
                  (id, client_id, name, nmls_branch_id, address, city, state,
                   zip_code, phone, email, website, is_main_office,
                   is_active, notes)
                VALUES (:id, :cid, :n, :nbi, :a, :c, :s, :z,
                        :ph, :em, :w, true, :act, :nt)
                """
            ),
            {
                "id": hq.get("id") or str(uuid4()),
                "cid": cid,
                "n": hq.get("name") or "Headquarters",
                "nbi": hq.get("nmlsBranchId") or hq.get("nmls_branch_id") or None,
                "a": hq.get("address") or None,
                "c": hq.get("city") or None,
                "s": hq.get("state") or None,
                "z": hq.get("zipCode") or hq.get("zip_code") or None,
                "ph": hq.get("phone") or None,
                "em": hq.get("email") or None,
                "w": hq.get("website") or None,
                "act": bool(hq.get("isActive", True)),
                "nt": hq.get("notes") or None,
            },
        )


async def _save_branches(db: AsyncSession, cid: str, d: dict[str, Any]) -> None:
    headquarters = d.get("headquarters") or []
    branches = d.get("branches") or []
    teams = d.get("teams") or []

    # Toggles — real columns now (migration 113).
    toggle_map = {
        "noBranch": "no_branches",
        "noDBATeam": "no_dba_team",
        "noCorporateTeam": "no_corporate_team",
    }
    sets: list[str] = []
    params: dict[str, Any] = {"cid": cid}
    for key, col in toggle_map.items():
        if key in d:
            sets.append(f"{col} = :{col}")
            params[col] = bool(d[key])
    if sets:
        sets.append("updated_at = NOW()")
        await db.execute(
            text(f"UPDATE clients SET {', '.join(sets)} WHERE id = :cid"),
            params,
        )

    # Regular branches (non-HQ) only — HQ is handled by _save_headquarters so
    # switching steps doesn't clobber the main office row.
    await db.execute(
        text(
            "DELETE FROM client_branches "
            "WHERE client_id = :cid AND is_main_office = false"
        ),
        {"cid": cid},
    )

    async def _ins_branch(b: dict[str, Any], is_hq: bool) -> None:
        if not isinstance(b, dict):
            return
        default_name = "Headquarters" if is_hq else "Branch"
        await db.execute(
            text(
                """
                INSERT INTO client_branches
                  (id, client_id, name, nmls_branch_id, address, city, state,
                   zip_code, phone, email, website, is_main_office,
                   is_active, notes)
                VALUES (:id, :cid, :n, :nbi, :a, :c, :s, :z,
                        :ph, :em, :w, :hq, :act, :nt)
                """
            ),
            {
                "id": b.get("id") or str(uuid4()),
                "cid": cid,
                "n": b.get("name") or default_name,
                "nbi": b.get("nmlsBranchId") or b.get("nmls_branch_id") or None,
                "a": b.get("address") or None,
                "c": b.get("city") or None,
                "s": b.get("state") or None,
                "z": b.get("zipCode") or b.get("zip_code") or None,
                "ph": b.get("phone") or None,
                "em": b.get("email") or None,
                "w": b.get("website") or None,
                "hq": is_hq,
                "act": bool(b.get("isActive", True)),
                "nt": b.get("notes") or None,
            },
        )

    # HQ is owned by _save_headquarters; the branches step writes only the
    # non-HQ list now. (The legacy fallback that accepted `headquarters` here
    # was removed in Ship H6 once the wizard's combined step was retired.)
    if isinstance(branches, list):
        for b in branches:
            await _ins_branch(b, False)

    await db.execute(
        text("DELETE FROM client_teams WHERE client_id = :cid"),
        {"cid": cid},
    )
    if isinstance(teams, list):
        for t in teams:
            if not isinstance(t, dict) or not t.get("name"):
                continue
            await db.execute(
                text(
                    """
                    INSERT INTO client_teams
                      (id, client_id, name, team_type, branch_id, dba_id,
                       manager_id, description, is_active, notes)
                    VALUES (:id, :cid, :n, :tt, :br, :db, :mg, :ds, :ac, :nt)
                    """
                ),
                {
                    "id": t.get("id") or str(uuid4()),
                    "cid": cid,
                    "n": t["name"],
                    "tt": t.get("teamType") or t.get("team_type") or "Corporate Team",
                    "br": t.get("branchId") or t.get("branch_id") or None,
                    "db": t.get("dbaId") or t.get("dba_id") or None,
                    "mg": t.get("managerId") or t.get("manager_id") or None,
                    "ds": t.get("description") or None,
                    "ac": bool(t.get("isActive", True)),
                    "nt": t.get("notes") or None,
                },
            )


async def _mirror_sos_to_ui_modules(db: AsyncSession, cid: str) -> None:
    """At activation: derive UI module IDs (client_services) from the
    contracted SOS line items + tier-included services. INSERT-IGNORE so
    staff's manual toggle preferences aren't overwritten on re-runs.

    Reads `client_service_levels` (contracted) and `tier_included_services`
    (tier-derived), maps each SOS service name to UI module IDs via the
    `_SOS_NAME_TO_UI_MODULES` table, and inserts new rows into
    `client_services`."""
    sos_names: set[str] = set()

    contracted = await db.execute(
        text(
            "SELECT service_name FROM client_service_levels "
            "WHERE client_id = :cid AND is_contracted = true"
        ),
        {"cid": cid},
    )
    sos_names.update(row.service_name for row in contracted)

    tier_row = await db.execute(
        text("SELECT tier::text AS tier FROM clients WHERE id = :cid"),
        {"cid": cid},
    )
    tier_value = (tier_row.first() or (None,))[0]
    if tier_value:
        # `clients.tier` is the upper-cased enum (LAUNCH); the included-services
        # table keys on the human label (Launch). Convert.
        tier_label = tier_value.replace("_", " ").title()
        included = await db.execute(
            text(
                "SELECT service_name FROM tier_included_services "
                "WHERE tier = :tier"
            ),
            {"tier": tier_label},
        )
        sos_names.update(row.service_name for row in included)

    module_ids: set[str] = set()
    for name in sos_names:
        for mod in _SOS_NAME_TO_UI_MODULES.get(name, []):
            module_ids.add(mod)

    if not module_ids:
        return

    # Existing toggles to skip (preserve staff edits).
    existing = await db.execute(
        text("SELECT service_id FROM client_services WHERE client_id = :cid"),
        {"cid": cid},
    )
    existing_set = {row.service_id for row in existing}
    new_modules = module_ids - existing_set

    for mod in new_modules:
        await db.execute(
            text(
                "INSERT INTO client_services (id, client_id, service_id) "
                "VALUES (:id, :cid, :sid) "
                "ON CONFLICT DO NOTHING"
            ),
            {"id": str(uuid4()), "cid": cid, "sid": mod},
        )


async def _save_control_persons(
    db: AsyncSession, cid: str, d: dict[str, Any]
) -> None:
    """Replace the client's control_persons (MU2) list. Schema is from
    archived migration 006 — `person_name` (not full_name), capitalized
    role_type/status defaults. Soft-delete then insert."""
    persons = (
        d.get("controlPersons") or d.get("control_persons") or []
    )
    if not isinstance(persons, list):
        return

    await db.execute(
        text(
            "UPDATE control_persons SET deleted_at = NOW() "
            "WHERE client_id = :cid AND deleted_at IS NULL"
        ),
        {"cid": cid},
    )

    for p in persons:
        if not isinstance(p, dict):
            continue
        name = (
            p.get("personName")
            or p.get("person_name")
            or p.get("fullName")
            or p.get("full_name")
        )
        if not name:
            continue
        role = p.get("roleType") or p.get("role_type") or "Officer"
        bg_status = (
            p.get("backgroundCheckStatus")
            or p.get("background_check_status")
            or "Pending"
        )
        try:
            raw_pct = (
                p.get("ownershipPct")
                if p.get("ownershipPct") not in (None, "")
                else p.get("ownership_pct")
            )
            ownership = float(raw_pct) if raw_pct not in (None, "") else None
            if ownership is not None and not (0 <= ownership <= 100):
                ownership = None
        except (TypeError, ValueError):
            ownership = None

        await db.execute(
            text(
                """
                INSERT INTO control_persons
                  (id, client_id, person_name, nmls_id, title, ownership_pct,
                   role_type, background_check_status, notes)
                VALUES (gen_random_uuid(), :cid, :n, :nm, :t, :o, :r, :bc, :nt)
                """
            ),
            {
                "cid": cid,
                "n": name,
                "nm": p.get("nmlsId") or p.get("nmls_id") or None,
                "t": p.get("title") or None,
                "o": ownership,
                "r": role,
                "bc": bg_status,
                "nt": p.get("notes") or None,
            },
        )


# ── Completion percent ─────────────────────────────────────────────────


async def _compute_completion_percent(db: AsyncSession, cid: str) -> int:
    """Mirror the wizard's per-step completion rules (NewClientOnboardingWizard
    isStepCompleted). 9 step gates (incl. Headquarters); review excluded.
    Returns 0..100."""

    cli_r = await db.execute(
        text(
            "SELECT name, entity_type, state_of_formation, nmls_id, "
            "engagement_type, tier, alacarte_band, "
            "no_branches, no_dba_team, no_corporate_team "
            "FROM clients WHERE id = :cid"
        ),
        {"cid": cid},
    )
    cli = cli_r.first()

    plan_complete = bool(
        cli
        and cli.engagement_type
        and (
            (cli.engagement_type == "full_service" and cli.tier)
            or (cli.engagement_type == "alacarte_only" and cli.alacarte_band)
            or cli.engagement_type == "legacy"
        )
    )

    lic_n = (await db.execute(
        text(
            "SELECT COUNT(*) FROM company_licenses "
            "WHERE client_id = :cid AND deleted_at IS NULL"
        ),
        {"cid": cid},
    )).scalar() or 0

    doc_r = await db.execute(
        text(
            "SELECT category::text AS category FROM client_documents "
            "WHERE client_id = :cid AND deleted_at IS NULL"
        ),
        {"cid": cid},
    )
    uploaded_doc_types = {row.category for row in doc_r}

    waiver_r = await db.execute(
        text(
            "SELECT document_type FROM client_document_waivers "
            "WHERE client_id = :cid"
        ),
        {"cid": cid},
    )
    waived_doc_types = {row.document_type for row in waiver_r}

    co_r = await db.execute(
        text("SELECT roles FROM client_contacts WHERE client_id = :cid"),
        {"cid": cid},
    )
    contacts_n = 0
    has_primary_compliance = False
    for row in co_r:
        contacts_n += 1
        roles = row.roles or []
        if "Primary Compliance Contact" in roles:
            has_primary_compliance = True

    br_r = await db.execute(
        text("SELECT legal_name FROM client_branding WHERE client_id = :cid"),
        {"cid": cid},
    )
    branding = br_r.first()
    dbas_n = (await db.execute(
        text(
            "SELECT COUNT(*) FROM client_dbas "
            "WHERE client_id = :cid AND deleted_at IS NULL"
        ),
        {"cid": cid},
    )).scalar() or 0

    people_n = (await db.execute(
        text("SELECT COUNT(*) FROM people WHERE client_id = :cid"),
        {"cid": cid},
    )).scalar() or 0

    bch_r = await db.execute(
        text("SELECT is_main_office FROM client_branches WHERE client_id = :cid"),
        {"cid": cid},
    )
    has_hq = False
    branches_n = 0
    for row in bch_r:
        if row.is_main_office:
            has_hq = True
        else:
            branches_n += 1

    tm_r = await db.execute(
        text("SELECT team_type FROM client_teams WHERE client_id = :cid"),
        {"cid": cid},
    )
    dba_teams_n = 0
    corp_teams_n = 0
    for row in tm_r:
        if row.team_type == "DBA Team":
            dba_teams_n += 1
        elif row.team_type == "Corporate Team":
            corp_teams_n += 1

    # Toggles live on clients now (migration 113).
    no_branch = bool(cli and cli.no_branches)
    no_dba = bool(cli and cli.no_dba_team)
    no_corp = bool(cli and cli.no_corporate_team)

    # Headquarters and Branches are separate steps in the reordered wizard.
    headquarters_complete = has_hq
    branches_step_complete = (
        (no_branch or branches_n > 0)
        and (no_dba or dba_teams_n > 0)
        and (no_corp or corp_teams_n > 0)
    )

    gates = [
        plan_complete,
        bool(
            cli
            and cli.name
            and cli.entity_type
            and cli.state_of_formation
        ),
        contacts_n > 0 and has_primary_compliance,
        headquarters_complete,
        bool((branding and branding.legal_name) or dbas_n > 0),
        people_n > 0,
        branches_step_complete,
        lic_n > 0,
        all(
            (d in uploaded_doc_types) or (d in waived_doc_types)
            for d in REQUIRED_DOC_TYPES
        ),
    ]
    return int(round(sum(1 for g in gates if g) / len(gates) * 100))
