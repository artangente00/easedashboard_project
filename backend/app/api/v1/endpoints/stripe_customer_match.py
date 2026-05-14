"""Stripe customer matching — fuzzy-match Stripe customers to EASE clients."""

from __future__ import annotations

import json
import logging
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import require_admin
from app.services import stripe_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin/stripe-customer-match", tags=["admin"])


# ── Request / response models ────────────────────────────────────────────────


class StripeCustomerMatch(BaseModel):
    stripe_customer_id: str
    stripe_name: Optional[str] = None
    stripe_email: Optional[str] = None
    matched_client_id: Optional[str] = None
    matched_client_name: Optional[str] = None
    confidence_score: float = 0.0


class LinkRequest(BaseModel):
    client_id: str
    stripe_customer_id: str


class BulkLinkRequest(BaseModel):
    links: list[LinkRequest]


class BulkLinkResult(BaseModel):
    linked: int
    errors: list[str]


# ── Fuzzy matching helpers ───────────────────────────────────────────────────


def _normalize(name: str | None) -> str:
    """Lowercase, strip whitespace and common suffixes for comparison."""
    if not name:
        return ""
    n = name.lower().strip()
    for suffix in (" llc", " inc", " inc.", " corp", " corp.", " ltd", " ltd.", " co", " co."):
        if n.endswith(suffix):
            n = n[: -len(suffix)].strip()
    return n


def _similarity(a: str, b: str) -> float:
    """Simple token-overlap similarity score (0.0 – 1.0)."""
    if not a or not b:
        return 0.0
    if a == b:
        return 1.0
    # Substring containment
    if a in b or b in a:
        return 0.9
    # Token overlap (Jaccard)
    tokens_a = set(a.split())
    tokens_b = set(b.split())
    if not tokens_a or not tokens_b:
        return 0.0
    intersection = tokens_a & tokens_b
    union = tokens_a | tokens_b
    return round(len(intersection) / len(union), 3)


# ── Endpoints ────────────────────────────────────────────────────────────────


@router.get("")
async def list_stripe_customer_matches(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    """List all Stripe customers with fuzzy-match to EASE clients.

    Paginates through all Stripe customers, then matches each to an EASE
    client using:
    1. customer.metadata.ease_company_id (exact match → confidence 1.0)
    2. Existing clients.stripe_customer_id link (exact → 1.0)
    3. Fuzzy company name matching (token overlap / containment)
    """
    # 1. Load all EASE clients (incl. NMLS for metadata matching)
    result = await db.execute(text("""
        SELECT id, name, stripe_customer_id,
               COALESCE(nmls_number, nmls_id) AS nmls_id
        FROM clients
        WHERE deleted_at IS NULL
    """))
    client_rows = result.mappings().all()

    # Build lookup structures
    clients_by_id: dict[str, dict] = {}
    clients_by_stripe_id: dict[str, dict] = {}
    clients_by_nmls: dict[str, dict] = {}
    clients_by_name: list[tuple[str, dict]] = []  # (normalized_name, client)

    for row in client_rows:
        client = {"id": str(row["id"]), "name": row["name"]}
        clients_by_id[str(row["id"])] = client
        if row["stripe_customer_id"]:
            clients_by_stripe_id[row["stripe_customer_id"]] = client
        if row["nmls_id"]:
            clients_by_nmls[str(row["nmls_id"]).strip()] = client
        norm = _normalize(row["name"])
        if norm:
            clients_by_name.append((norm, client))

    # 2. Paginate through all Stripe customers
    matches: list[dict] = []
    customers = stripe_service.stripe.Customer.list(limit=100)

    for raw_cust in customers.auto_paging_iter():
        # StripeObject in this SDK lacks .get(); round-trip via JSON.
        try:
            cust = json.loads(str(raw_cust))
        except Exception:
            logger.warning(f"Skipping customer {getattr(raw_cust, 'id', '?')}: could not normalize")
            continue
        stripe_id = cust["id"]
        stripe_name = cust.get("name") or ""
        stripe_email = cust.get("email") or ""
        metadata = cust.get("metadata") or {}

        matched_client: dict | None = None
        confidence = 0.0

        # Check 1: metadata.ease_company_id or metadata.client_id exact match
        ease_id = metadata.get("ease_company_id") or metadata.get("client_id")
        if ease_id and ease_id in clients_by_id:
            matched_client = clients_by_id[ease_id]
            confidence = 1.0

        # Check 2: Already linked via stripe_customer_id
        if not matched_client and stripe_id in clients_by_stripe_id:
            matched_client = clients_by_stripe_id[stripe_id]
            confidence = 1.0

        # Check 3: metadata.nmls_id exact match to client NMLS
        if not matched_client:
            stripe_nmls = (metadata.get("nmls_id") or metadata.get("NMLS") or "").strip()
            if stripe_nmls and stripe_nmls in clients_by_nmls:
                matched_client = clients_by_nmls[stripe_nmls]
                confidence = 1.0

        # Check 4: Fuzzy name match
        if not matched_client and stripe_name:
            norm_stripe = _normalize(stripe_name)
            best_score = 0.0
            best_client = None
            for norm_client, client in clients_by_name:
                score = _similarity(norm_stripe, norm_client)
                if score > best_score:
                    best_score = score
                    best_client = client
            if best_client and best_score >= 0.3:
                matched_client = best_client
                confidence = best_score

        matches.append({
            "stripe_customer_id": stripe_id,
            "stripe_name": stripe_name,
            "stripe_email": stripe_email,
            "matched_client_id": matched_client["id"] if matched_client else None,
            "matched_client_name": matched_client["name"] if matched_client else None,
            "confidence_score": confidence,
        })

    # Sort by confidence descending
    matches.sort(key=lambda m: m["confidence_score"], reverse=True)
    return matches


@router.post("/link")
async def link_stripe_customer(
    body: LinkRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    """Link a Stripe customer to an EASE client."""
    # Validate client exists
    result = await db.execute(
        text("SELECT id, name FROM clients WHERE id = :cid AND deleted_at IS NULL"),
        {"cid": body.client_id},
    )
    client = result.mappings().one_or_none()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    # Validate Stripe customer exists
    try:
        stripe_service.stripe.Customer.retrieve(body.stripe_customer_id)
    except Exception:
        raise HTTPException(status_code=404, detail="Stripe customer not found")

    # Check for duplicate link
    result = await db.execute(
        text("SELECT id, name FROM clients WHERE stripe_customer_id = :sid AND deleted_at IS NULL"),
        {"sid": body.stripe_customer_id},
    )
    existing = result.mappings().one_or_none()
    if existing and str(existing["id"]) != body.client_id:
        raise HTTPException(
            status_code=409,
            detail=f"Stripe customer already linked to client '{existing['name']}' ({existing['id']})",
        )

    # Update
    await db.execute(
        text("UPDATE clients SET stripe_customer_id = :sid WHERE id = :cid"),
        {"sid": body.stripe_customer_id, "cid": body.client_id},
    )
    await db.commit()

    return {
        "status": "linked",
        "client_id": body.client_id,
        "client_name": client["name"],
        "stripe_customer_id": body.stripe_customer_id,
    }


@router.post("/bulk-link")
async def bulk_link_stripe_customers(
    body: BulkLinkRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    """Bulk-link multiple Stripe customers to EASE clients."""
    linked = 0
    errors: list[str] = []

    for link in body.links:
        # Validate client
        result = await db.execute(
            text("SELECT id FROM clients WHERE id = :cid AND deleted_at IS NULL"),
            {"cid": link.client_id},
        )
        if not result.scalar_one_or_none():
            errors.append(f"Client {link.client_id} not found")
            continue

        # Validate Stripe customer
        try:
            stripe_service.stripe.Customer.retrieve(link.stripe_customer_id)
        except Exception:
            errors.append(f"Stripe customer {link.stripe_customer_id} not found")
            continue

        # Check duplicate
        result = await db.execute(
            text("SELECT id FROM clients WHERE stripe_customer_id = :sid AND id != :cid AND deleted_at IS NULL"),
            {"sid": link.stripe_customer_id, "cid": link.client_id},
        )
        if result.scalar_one_or_none():
            errors.append(f"Stripe customer {link.stripe_customer_id} already linked to another client")
            continue

        await db.execute(
            text("UPDATE clients SET stripe_customer_id = :sid WHERE id = :cid"),
            {"sid": link.stripe_customer_id, "cid": link.client_id},
        )
        linked += 1

    await db.commit()

    return {"linked": linked, "errors": errors}


@router.post("/auto-link")
async def auto_link_high_confidence(
    min_confidence: float = Query(
        1.0,
        ge=0.9,
        le=1.0,
        description=(
            "Minimum confidence score to auto-link. Default 1.0 = metadata-driven "
            "exact matches only. 0.9 also links substring/containment name matches "
            "(e.g. 'Hall Financial' ↔ 'Hall Financial Group'). Anything below 0.9 "
            "is rejected to avoid false positives from token-overlap fuzzy matches."
        ),
    ),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    """One-shot backfill: link Stripe→client matches at or above min_confidence.

    At the default (1.0), only persists exact matches driven by metadata
    (ease_company_id, client_id, nmls_id) or pre-existing stripe_customer_id.
    At 0.9, also persists substring/containment name matches. Lower
    confidence tiers (token-overlap Jaccard) are never auto-linked — those
    must be reviewed manually via /link or /bulk-link.

    Safe to run repeatedly — skips clients that already have a
    stripe_customer_id and skips Stripe customers already linked to a
    different client.
    """
    matches = await list_stripe_customer_matches(db=db, current_user=current_user)

    linked = 0
    already_linked = 0
    skipped_conflict = 0
    results: list[dict] = []

    for m in matches:
        if m["confidence_score"] < min_confidence:
            continue
        if not m["matched_client_id"] or not m["stripe_customer_id"]:
            continue

        # Is the client already linked (to possibly a different stripe customer)?
        row = await db.execute(
            text("SELECT stripe_customer_id FROM clients WHERE id = :cid AND deleted_at IS NULL"),
            {"cid": m["matched_client_id"]},
        )
        existing = row.scalar_one_or_none()
        if existing == m["stripe_customer_id"]:
            already_linked += 1
            continue

        # Is another client already holding this stripe customer?
        row = await db.execute(
            text("SELECT id, name FROM clients WHERE stripe_customer_id = :sid AND id != :cid AND deleted_at IS NULL"),
            {"sid": m["stripe_customer_id"], "cid": m["matched_client_id"]},
        )
        conflict = row.mappings().one_or_none()
        if conflict:
            skipped_conflict += 1
            results.append({
                "stripe_customer_id": m["stripe_customer_id"],
                "intended_client": m["matched_client_name"],
                "status": "skipped_conflict",
                "reason": f"already linked to {conflict['name']} ({conflict['id']})",
            })
            continue

        await db.execute(
            text("UPDATE clients SET stripe_customer_id = :sid WHERE id = :cid"),
            {"sid": m["stripe_customer_id"], "cid": m["matched_client_id"]},
        )
        linked += 1
        results.append({
            "stripe_customer_id": m["stripe_customer_id"],
            "client_id": m["matched_client_id"],
            "client_name": m["matched_client_name"],
            "status": "linked",
        })

    await db.commit()

    return {
        "linked": linked,
        "already_linked": already_linked,
        "skipped_conflict": skipped_conflict,
        "total_exact_matches": linked + already_linked + skipped_conflict,
        "details": results,
    }
