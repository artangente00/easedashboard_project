from __future__ import annotations

import asyncio
import logging
import time
from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.tenant import set_tenant_context_internal
from app.core.security import CurrentUser
from app.services.cache import get_cached_health_score, set_cached_health_score

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/health-score", tags=["health-score"])

# In-process fallback cache (used when Redis unavailable)
_score_cache: dict[str, tuple[dict, float]] = {}
_CACHE_TTL_LOCAL = 300  # 5 min in-process fallback

NEUTRAL_SCORE = 75  # Score used when a dimension has no data


# ---------------------------------------------------------------------------
# Dimension helpers — each returns a dict with: score, weight, label, detail,
# data_available.  score used in weighted calc is always the dict's "score";
# if data_available=False that score is NEUTRAL_SCORE.
# ---------------------------------------------------------------------------


async def _dim_license_status(db: AsyncSession, cid: str) -> dict:
    weight = 0.25
    label = "License Status"
    try:
        # Check if any NMLS import has been run for this client
        import_check = (
            await db.execute(
                text(
                    """
                    SELECT COUNT(*) AS import_count
                    FROM nmls_import_log
                    WHERE client_id = :cid AND status = 'complete'
                    """
                ),
                {"cid": cid},
            )
        ).mappings().first()

        if int(import_check["import_count"] or 0) == 0:
            return {
                "score": NEUTRAL_SCORE,
                "weight": weight,
                "label": label,
                "detail": "No NMLS data imported",
                "data_available": False,
            }

        # Count active (unresolved) license items by priority
        row = (
            await db.execute(
                text(
                    """
                    SELECT
                        COUNT(*) AS total_items,
                        COUNT(*) FILTER (WHERE ease_priority = 'P1') AS p1_count,
                        COUNT(*) FILTER (WHERE ease_priority = 'P2') AS p2_count,
                        COUNT(*) FILTER (WHERE ease_priority IN ('P3','P4')) AS p3p4_count
                    FROM (
                        SELECT ease_priority FROM nmls_company_license_items
                        WHERE client_id = :cid
                          AND active_in_last_report = true
                          AND resolved_at IS NULL
                        UNION ALL
                        SELECT ease_priority FROM nmls_individual_license_items
                        WHERE client_id = :cid
                          AND active_in_last_report = true
                          AND resolved_at IS NULL
                    ) combined
                    """
                ),
                {"cid": cid},
            )
        ).mappings().first()

        total_items = int(row["total_items"] or 0)
        p1 = int(row["p1_count"] or 0)
        p2 = int(row["p2_count"] or 0)
        p3p4 = int(row["p3p4_count"] or 0)

        if total_items == 0:
            return {
                "score": 100,
                "weight": weight,
                "label": label,
                "detail": "No active license items",
                "data_available": True,
            }

        score = int(max(0, min(100, 100 - (p1 * 25) - (p2 * 15) - (p3p4 * 5))))

        parts = []
        if p1 > 0:
            parts.append(f"{p1} P1")
        if p2 > 0:
            parts.append(f"{p2} P2")
        if p3p4 > 0:
            parts.append(f"{p3p4} P3/P4")
        detail = f"{total_items} active item{'s' if total_items != 1 else ''} ({', '.join(parts)})"

        return {
            "score": score,
            "weight": weight,
            "label": label,
            "detail": detail,
            "data_available": True,
        }
    except Exception as e:
        logger.exception("license_status dimension failed for client %s: %s", cid, e)
        return {
            "score": NEUTRAL_SCORE,
            "weight": weight,
            "label": label,
            "detail": "Data unavailable",
            "data_available": False,
        }


async def _dim_open_issues(db: AsyncSession, cid: str) -> dict:
    weight = 0.20
    label = "Open Issues & SLA"
    try:
        tkt_row = (
            await db.execute(
                text(
                    """
                    SELECT
                        COUNT(*) FILTER (
                            WHERE UPPER(status::text) NOT IN ('RESOLVED','CLOSED','DONE','COMPLETED')
                        ) AS open_tickets,
                        COUNT(*) FILTER (
                            WHERE UPPER(priority::text) = 'URGENT'
                            AND UPPER(status::text) NOT IN ('RESOLVED','CLOSED')
                        ) AS urgent_tickets
                    FROM tickets
                    WHERE client_id = :cid AND deleted_at IS NULL
                    """
                ),
                {"cid": cid},
            )
        ).mappings().first()

        task_row = (
            await db.execute(
                text(
                    """
                    SELECT
                        COUNT(*) FILTER (
                            WHERE UPPER(status::text) NOT IN ('COMPLETED','DONE','CANCELLED')
                            AND due_date < NOW()
                        ) AS overdue_tasks
                    FROM tasks
                    WHERE client_id = :cid AND deleted_at IS NULL
                    """
                ),
                {"cid": cid},
            )
        ).mappings().first()

        open_tickets = int(tkt_row["open_tickets"] or 0)
        urgent_tickets = int(tkt_row["urgent_tickets"] or 0)
        overdue_tasks = int(task_row["overdue_tasks"] or 0)

        score = int(
            max(0, min(100, 100 - (open_tickets * 8) - (urgent_tickets * 15) - (overdue_tasks * 5)))
        )

        if open_tickets == 0 and overdue_tasks == 0:
            detail = "No open issues"
        else:
            detail = f"{open_tickets} open ticket{'s' if open_tickets != 1 else ''}, {overdue_tasks} overdue task{'s' if overdue_tasks != 1 else ''}"

        return {
            "score": score,
            "weight": weight,
            "label": label,
            "detail": detail,
            "data_available": True,
        }
    except Exception as e:
        logger.exception("open_issues dimension failed for client %s: %s", cid, e)
        return {
            "score": NEUTRAL_SCORE,
            "weight": weight,
            "label": label,
            "detail": "Data unavailable",
            "data_available": False,
        }


async def _dim_training(db: AsyncSession, cid: str) -> dict:
    weight = 0.15
    label = "Training Completion"
    try:
        row = (
            await db.execute(
                text(
                    """
                    SELECT
                        COUNT(DISTINCT tr.person_email) AS total_learners,
                        AVG(
                            CASE WHEN UPPER(tr.status::text) IN ('COMPLETED','PASSED')
                                 THEN 100.0
                                 ELSE 0.0
                            END
                        ) AS avg_completion
                    FROM training_records tr
                    WHERE tr.client_id = :cid AND tr.deleted_at IS NULL
                    """
                ),
                {"cid": cid},
            )
        ).mappings().first()

        total_learners = int(row["total_learners"] or 0)

        if total_learners == 0:
            return {
                "score": NEUTRAL_SCORE,
                "weight": weight,
                "label": label,
                "detail": "No training records",
                "data_available": False,
            }

        avg_completion = float(row["avg_completion"] or 0.0)
        score = int(round(max(0, min(100, avg_completion))))
        detail = f"{score}% avg completion ({total_learners} learner{'s' if total_learners != 1 else ''})"

        return {
            "score": score,
            "weight": weight,
            "label": label,
            "detail": detail,
            "data_available": True,
        }
    except Exception as e:
        logger.exception("training dimension failed for client %s: %s", cid, e)
        return {
            "score": NEUTRAL_SCORE,
            "weight": weight,
            "label": label,
            "detail": "Data unavailable",
            "data_available": False,
        }


async def _dim_policies(db: AsyncSession, cid: str) -> dict:
    weight = 0.10
    label = "Policies & Procedures"
    try:
        # Check company_policies (generation snapshots) — no deleted_at column
        row = (
            await db.execute(
                text(
                    """
                    SELECT MAX(approved_at) AS last_approved
                    FROM company_policies
                    WHERE client_id = :cid AND approved_at IS NOT NULL
                    """
                ),
                {"cid": cid},
            )
        ).mappings().first()

        last_approved = row["last_approved"] if row else None

        # Fallback: check client_policy_documents (individual policy docs)
        if last_approved is None:
            doc_row = (
                await db.execute(
                    text(
                        """
                        SELECT MAX(approved_at) AS last_approved
                        FROM client_policy_documents
                        WHERE client_id = :cid
                          AND deleted_at IS NULL
                          AND approved_at IS NOT NULL
                          AND status IN ('APPROVED', 'PUBLISHED')
                        """
                    ),
                    {"cid": cid},
                )
            ).mappings().first()
            last_approved = doc_row["last_approved"] if doc_row else None

        if last_approved is None:
            return {
                "score": NEUTRAL_SCORE,
                "weight": weight,
                "label": label,
                "detail": "No P&P records",
                "data_available": False,
            }

        now = datetime.now(timezone.utc)
        if last_approved.tzinfo is None:
            last_approved = last_approved.replace(tzinfo=timezone.utc)

        months_ago = (now - last_approved).days / 30.44

        if months_ago <= 12:
            score = 100
            detail = f"Approved {last_approved.strftime('%Y-%m-%d')}"
        elif months_ago <= 18:
            score = 65
            detail = f"Last approved {int(months_ago)} months ago \u2014 overdue for review"
        elif months_ago <= 24:
            score = 30
            detail = f"Last approved {int(months_ago)} months ago \u2014 overdue for review"
        else:
            score = 0
            detail = f"Last approved {int(months_ago)} months ago \u2014 overdue for review"

        return {
            "score": score,
            "weight": weight,
            "label": label,
            "detail": detail,
            "data_available": True,
        }
    except Exception as e:
        logger.exception("policies dimension failed for client %s: %s", cid, e)
        return {
            "score": NEUTRAL_SCORE,
            "weight": weight,
            "label": label,
            "detail": "Data unavailable",
            "data_available": False,
        }


async def _dim_bsa_audit(db: AsyncSession, cid: str) -> dict:
    weight = 0.10
    label = "BSA/AML Audit"
    try:
        row = (
            await db.execute(
                text(
                    """
                    SELECT MAX(finalized_at) AS last_finalized
                    FROM bsa_audits
                    WHERE client_id = :cid AND is_finalized = true
                    """
                ),
                {"cid": cid},
            )
        ).mappings().first()

        last_finalized = row["last_finalized"] if row else None

        if last_finalized is None:
            return {
                "score": NEUTRAL_SCORE,
                "weight": weight,
                "label": label,
                "detail": "No BSA audit on record",
                "data_available": False,
            }

        now = datetime.now(timezone.utc)
        if last_finalized.tzinfo is None:
            last_finalized = last_finalized.replace(tzinfo=timezone.utc)

        months_ago = (now - last_finalized).days / 30.44

        if months_ago <= 12:
            score = 100
            detail = f"Last audit finalized {last_finalized.strftime('%Y-%m-%d')}"
        elif months_ago <= 24:
            score = 40
            detail = f"Last audit finalized {last_finalized.strftime('%Y-%m-%d')} \u2014 renewal recommended"
        else:
            score = 0
            detail = "No annual BSA audit on record"

        return {
            "score": score,
            "weight": weight,
            "label": label,
            "detail": detail,
            "data_available": True,
        }
    except Exception as e:
        logger.exception("bsa_audit dimension failed for client %s: %s", cid, e)
        return {
            "score": NEUTRAL_SCORE,
            "weight": weight,
            "label": label,
            "detail": "Data unavailable",
            "data_available": False,
        }


async def _dim_consumer_complaints(db: AsyncSession, cid: str) -> dict:
    weight = 0.10
    label = "Consumer Complaints"
    try:
        row = (
            await db.execute(
                text(
                    """
                    SELECT
                        COUNT(*) AS total_open,
                        COUNT(*) FILTER (
                            WHERE date_received < NOW() - INTERVAL '30 days'
                            AND date_resolved IS NULL
                            AND UPPER(status::text) NOT IN ('RESOLVED','CLOSED','DISMISSED')
                        ) AS overdue_count
                    FROM consumer_complaints
                    WHERE client_id = :cid AND deleted_at IS NULL
                    """
                ),
                {"cid": cid},
            )
        ).mappings().first()

        total_open = int(row["total_open"] or 0)
        overdue_count = int(row["overdue_count"] or 0)

        if total_open == 0 and overdue_count == 0:
            score = 100
            detail = "0 overdue complaints"
        else:
            score = int(max(0, min(100, 100 - (overdue_count * 25))))
            detail = (
                f"{overdue_count} complaint{'s' if overdue_count != 1 else ''} overdue (>30 days)"
                if overdue_count > 0
                else "All complaints responded"
            )

        return {
            "score": score,
            "weight": weight,
            "label": label,
            "detail": detail,
            "data_available": True,
        }
    except Exception as e:
        logger.exception("consumer_complaints dimension failed for client %s: %s", cid, e)
        return {
            "score": NEUTRAL_SCORE,
            "weight": weight,
            "label": label,
            "detail": "Data unavailable",
            "data_available": False,
        }


async def _dim_sar_compliance(db: AsyncSession, cid: str) -> dict:
    weight = 0.05
    label = "SAR Compliance"
    try:
        row = (
            await db.execute(
                text(
                    """
                    SELECT COUNT(*) AS past_deadline
                    FROM suspicious_activity_reports
                    WHERE client_id = :cid
                      AND sar_deadline < NOW()
                      AND UPPER(sar_status::text) NOT IN (
                          'FILED','CLOSED','NOT_REQUIRED','NOT REQUIRED'
                      )
                    """
                ),
                {"cid": cid},
            )
        ).mappings().first()

        past_deadline = int(row["past_deadline"] or 0)

        if past_deadline > 0:
            score = 0
            detail = f"{past_deadline} SAR{'s' if past_deadline != 1 else ''} past filing deadline"
        else:
            score = 100
            detail = "No overdue SARs"

        return {
            "score": score,
            "weight": weight,
            "label": label,
            "detail": detail,
            "data_available": True,
        }
    except Exception as e:
        logger.exception("sar_compliance dimension failed for client %s: %s", cid, e)
        return {
            "score": NEUTRAL_SCORE,
            "weight": weight,
            "label": label,
            "detail": "Data unavailable",
            "data_available": False,
        }


async def _dim_onboarding(db: AsyncSession, cid: str) -> dict:
    weight = 0.05
    label = "Onboarding"
    try:
        row = (
            await db.execute(
                text(
                    """
                    SELECT onboarding_completion_percent
                    FROM clients
                    WHERE id = :cid AND deleted_at IS NULL
                    """
                ),
                {"cid": cid},
            )
        ).mappings().first()

        pct = row["onboarding_completion_percent"] if row else None

        if pct is None:
            return {
                "score": NEUTRAL_SCORE,
                "weight": weight,
                "label": label,
                "detail": "Onboarding not started",
                "data_available": False,
            }

        score = int(max(0, min(100, round(float(pct)))))
        detail = f"Onboarding {score}% complete"

        return {
            "score": score,
            "weight": weight,
            "label": label,
            "detail": detail,
            "data_available": True,
        }
    except Exception as e:
        logger.exception("onboarding dimension failed for client %s: %s", cid, e)
        return {
            "score": NEUTRAL_SCORE,
            "weight": weight,
            "label": label,
            "detail": "Data unavailable",
            "data_available": False,
        }


# ---------------------------------------------------------------------------
# Core computation
# ---------------------------------------------------------------------------


async def _compute_health_score(db: AsyncSession, client_id: UUID) -> dict[str, Any]:
    cid = str(client_id)

    # Run all 8 dimension queries in parallel for speed
    keys = [
        "license_status", "open_issues", "training", "policies",
        "bsa_audit", "consumer_complaints", "sar_compliance", "onboarding",
    ]
    fns = [
        _dim_license_status, _dim_open_issues, _dim_training, _dim_policies,
        _dim_bsa_audit, _dim_consumer_complaints, _dim_sar_compliance, _dim_onboarding,
    ]
    values = await asyncio.gather(*[fn(db, cid) for fn in fns])
    dimensions: dict[str, dict] = dict(zip(keys, values))

    # Weighted sum — data_available=False dimensions already carry NEUTRAL_SCORE
    weighted = sum(d["score"] * d["weight"] for d in dimensions.values())
    final_score = round(max(0, min(100, weighted)))

    grade = (
        "A" if final_score >= 90 else
        "B" if final_score >= 75 else
        "C" if final_score >= 60 else
        "D" if final_score >= 45 else
        "F"
    )

    return {
        "client_id": cid,
        "score": final_score,
        "grade": grade,
        "computed_at": datetime.utcnow().isoformat() + "Z",
        "dimensions": dimensions,
    }


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


async def _get_or_compute_health_score(
    db: AsyncSession, client_id: UUID
) -> dict[str, Any]:
    """Return cached health score if available, else compute and cache it."""
    cache_key = str(client_id)

    # Try Redis first (6hr TTL, invalidated by cascade engine)
    redis_cached = await get_cached_health_score(cache_key)
    if redis_cached is not None:
        return redis_cached

    # Fall back to in-process cache (5 min TTL)
    if cache_key in _score_cache:
        cached, expiry = _score_cache[cache_key]
        if time.time() < expiry:
            return cached

    result = await _compute_health_score(db, client_id)

    # Populate both caches
    _score_cache[cache_key] = (result, time.time() + _CACHE_TTL_LOCAL)
    await set_cached_health_score(cache_key, result)

    return result


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------


@router.get("/{client_id}")
async def get_health_score(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    return await _get_or_compute_health_score(db, client_id)


@router.get("/")
async def get_all_health_scores(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Return health scores for all active clients, computed in parallel."""
    from app.core.database import async_session_factory

    clients = await db.execute(
        text("SELECT id FROM clients WHERE is_active = true AND deleted_at IS NULL")
    )
    client_ids = [row[0] for row in clients]

    sem = asyncio.Semaphore(4)

    async def _compute_one(client_id: UUID):
        async with sem:
            async with async_session_factory() as session:
                try:
                    return await _get_or_compute_health_score(session, client_id)
                except Exception:
                    logger.exception("Failed to compute health score for client %s", client_id)
                    return None

    results = await asyncio.gather(*[_compute_one(cid) for cid in client_ids])
    scores = [r for r in results if r is not None]
    return {"scores": scores, "total": len(scores)}
