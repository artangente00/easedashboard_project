"""Deadline calculation engine for annual/biennial report filings.

Shared service used by billing automation, queue management, and
completion handlers.  Reads filing rules from the ``state_rules`` table
and applies pattern-specific logic including special-handling overrides
for ~15 states whose seed data is incomplete or requires entity-type /
domestic-foreign branching.
"""
from __future__ import annotations

import calendar
from dataclasses import asdict, dataclass
from datetime import date, timedelta
from decimal import Decimal
from typing import Optional

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


# ---------------------------------------------------------------------------
# Result dataclass
# ---------------------------------------------------------------------------

@dataclass
class DeadlineResult:
    """Structured result from ``calculate_next_deadline``."""

    due_date: Optional[date]
    grace_deadline: Optional[date]
    filing_pattern: Optional[str]
    filing_frequency: Optional[str]
    is_overdue: bool
    is_in_grace_period: bool
    days_until_due: int
    state_fee: Optional[Decimal]
    notes: Optional[str]

    def to_dict(self) -> dict:
        d = asdict(self)
        for k in ("due_date", "grace_deadline"):
            if d[k] is not None:
                d[k] = d[k].isoformat()
        if d["state_fee"] is not None:
            d["state_fee"] = float(d["state_fee"])
        return d


# ---------------------------------------------------------------------------
# Special-handling overrides
# ---------------------------------------------------------------------------
# These encode the *correct* behaviour per the master spec (Section 3.7)
# where the seed data in ``state_rules`` is incomplete or wrong.

_SPECIAL_NO_REPORT: dict[tuple[str, str], bool] = {
    # Arizona: LLCs have NO annual report
    ("AZ", "llc"): True,
    # Ohio: ALL entities have no annual report
    ("OH", "llc"): True,
    ("OH", "corp"): True,
    # Oklahoma: Only LLCs file — Corps do not
    ("OK", "corp"): True,
    # South Carolina: Only Corps file — LLCs do not
    ("SC", "llc"): True,
    # Delaware: LLCs have no annual report (pay franchise tax only)
    ("DE", "llc"): True,
}

# Fixed-date overrides for states where seed data is missing fixed_month/day
_FIXED_DATE_OVERRIDES: dict[tuple[str, str], tuple[int, int]] = {
    # Michigan: LLC Feb 15, Corp May 15
    ("MI", "llc"): (2, 15),
    ("MI", "corp"): (5, 15),
    # North Dakota: LLC Nov 15, Domestic Corp Aug 1, Foreign Corp May 15
    ("ND", "llc"): (11, 15),
    ("ND", "corp_domestic"): (8, 1),
    ("ND", "corp_foreign"): (5, 15),
    # Delaware: Domestic Corp March 1, Foreign Corp June 30
    ("DE", "corp_domestic"): (3, 1),
    ("DE", "corp_foreign"): (6, 30),
    # Pennsylvania: LLC Sept 30, Corp June 30
    ("PA", "llc"): (9, 30),
    ("PA", "corp"): (6, 30),
    # Connecticut: LLC fixed March 31 (Corps use anniversary)
    ("CT", "llc"): (3, 31),
}

# Pattern overrides (where seed data has wrong pattern)
_PATTERN_OVERRIDES: dict[tuple[str, str], str] = {
    ("CT", "llc"): "fixed_date",
    ("CT", "corp"): "anniversary",
    ("MA", "corp"): "fiscal_year_based",
}

# Frequency overrides
_FREQUENCY_OVERRIDES: dict[tuple[str, str], str] = {
    ("CA", "llc"): "Biennial",
    ("WY", "llc"): "Biennial",
    ("WY", "corp"): "Biennial",
    ("IA", "llc"): "Biennial",
    ("NE", "llc"): "Biennial",
    ("PA", "corp"): "Decennial",
}

# Biennial parity overrides
_PARITY_OVERRIDES: dict[tuple[str, str], str] = {
    # Wyoming: parity matches formation year
    ("WY", "llc"): "formation_year",
    ("WY", "corp"): "formation_year",
    # Iowa LLCs: odd years, April 1
    ("IA", "llc"): "odd",
    # Nebraska LLCs: odd years, April 1
    ("NE", "llc"): "odd",
}

# Notes overrides
_NOTES_OVERRIDES: dict[str, str] = {
    "AL": "Revenue-based fee: $50 minimum; may be higher based on revenue",
    "DE": "LLCs pay franchise tax ($300) but have no annual report filing",
    "PA": "Corps file decennial report ($70 fee every 10 years)",
}

# Massachusetts: Corp deadline = 2.5 months after fiscal year end
_MA_CORP_MONTHS_AFTER = 2
_MA_CORP_FIXED_DAY = 15  # ~2.5 months = 15th of month +3


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

async def calculate_next_deadline(
    db: AsyncSession,
    *,
    state_code: str,
    entity_type: str,
    formation_date: date,
    current_date: Optional[date] = None,
    fiscal_year_end_month: Optional[int] = None,
    filing_type: str = "annual_report",
    domestic_or_foreign: str = "DOMESTIC",
) -> Optional[DeadlineResult]:
    """Calculate the next annual/biennial report deadline for a given entity.

    Parameters
    ----------
    db:
        Async database session.
    state_code:
        2-letter state abbreviation (e.g. ``"FL"``).
    entity_type:
        ``"llc"`` or ``"corporation"``.
    formation_date:
        Date the entity was formed / registered.
    current_date:
        Reference date — defaults to ``date.today()``.
    fiscal_year_end_month:
        Month 1–12.  Required for fiscal-year-based states.
    filing_type:
        Which rule to look up — currently only ``"annual_report"``
        is used against the ``state_rules`` table.
    domestic_or_foreign:
        ``"DOMESTIC"`` or ``"FOREIGN"``  — affects fee lookup and
        state-specific date branching (e.g. Delaware, North Dakota).

    Returns
    -------
    DeadlineResult | None
        ``None`` when the state/entity combination has no filing
        requirement.
    """
    if current_date is None:
        current_date = date.today()

    state = state_code.upper().strip()
    is_llc = entity_type.strip().upper() in ("LLC", "L.L.C.")
    prefix = "llc" if is_llc else "corp"
    dom_for = domestic_or_foreign.strip().upper()

    # ------------------------------------------------------------------
    # 1. Check hard-coded no-report overrides first
    # ------------------------------------------------------------------
    if _SPECIAL_NO_REPORT.get((state, prefix)):
        return None

    # ------------------------------------------------------------------
    # 2. Fetch state_rules row
    # ------------------------------------------------------------------
    result = await db.execute(
        text(
            "SELECT * FROM state_rules "
            "WHERE state_abbrev = :abbrev AND deleted_at IS NULL"
        ),
        {"abbrev": state},
    )
    row = result.mappings().first()
    if not row:
        return None

    # ------------------------------------------------------------------
    # 3. Resolve effective values (seed data + overrides)
    # ------------------------------------------------------------------
    no_report = row[f"{prefix}_no_report"]
    if no_report:
        return None

    pattern = _PATTERN_OVERRIDES.get((state, prefix)) or row[f"{prefix}_due_date_pattern"]
    frequency = _FREQUENCY_OVERRIDES.get((state, prefix)) or row[f"{prefix}_frequency"] or "Annual"
    biennial_parity = _PARITY_OVERRIDES.get((state, prefix)) or row[f"{prefix}_biennial_parity"]

    # Fee
    fee_col = f"{prefix}_dom_fee" if dom_for == "DOMESTIC" else f"{prefix}_for_fee"
    raw_fee = row[fee_col]
    state_fee = Decimal(str(raw_fee)) if raw_fee is not None else None

    # Grace period
    grace_days = int(row["grace_period_days"] or 0)

    # Notes
    notes = _NOTES_OVERRIDES.get(state) or row["deadline_notes"]

    # Fixed month/day — resolve from overrides, then seed
    fixed_month, fixed_day = _resolve_fixed_date(
        state, prefix, dom_for, row,
    )

    # Fiscal-year helpers
    fy_months_after = int(row["fiscal_year_months_after"] or 4)
    fy_fixed_day = int(row["fiscal_year_fixed_day"] or 15)

    # Massachusetts Corp special: 2.5 months after FY end
    if state == "MA" and prefix == "corp":
        pattern = "fiscal_year_based"
        fy_months_after = _MA_CORP_MONTHS_AFTER + 1  # 3rd month, day 15
        fy_fixed_day = _MA_CORP_FIXED_DAY

    # ------------------------------------------------------------------
    # 4. Calculate base deadline
    # ------------------------------------------------------------------
    is_biennial = frequency.lower() == "biennial"
    is_decennial = frequency.lower() == "decennial"

    if pattern == "fiscal_year_based":
        if fiscal_year_end_month is None:
            state_name = row["state"] or state
            raise ValueError(
                f"Client's fiscal year end month is required for "
                f"{state_name} deadline calculation"
            )
        due = _fiscal_year_deadline(
            current_date, fiscal_year_end_month, fy_months_after, fy_fixed_day,
        )
    elif pattern == "anniversary":
        due = _anniversary_deadline(formation_date, current_date)
    elif pattern == "anniversary_month_end":
        due = _anniversary_month_end_deadline(formation_date, current_date)
    elif pattern == "anniversary_month_prior_end":
        due = _anniversary_month_prior_end_deadline(formation_date, current_date)
    elif pattern == "fixed_date":
        due = _fixed_date_deadline(current_date, fixed_month, fixed_day)
    elif pattern == "biennial":
        due = _fixed_date_deadline(
            current_date,
            fixed_month or formation_date.month,
            fixed_day or formation_date.day,
        )
    else:
        return None

    if due is None:
        return None

    # ------------------------------------------------------------------
    # 5. Apply biennial / decennial parity
    # ------------------------------------------------------------------
    if is_biennial:
        due = _adjust_biennial(due, formation_date, biennial_parity)
    elif is_decennial:
        due = _adjust_decennial(due, formation_date)

    # ------------------------------------------------------------------
    # 6. Build result
    # ------------------------------------------------------------------
    grace_deadline = due + timedelta(days=grace_days) if grace_days else due
    is_overdue = due < current_date
    is_in_grace = due < current_date <= grace_deadline
    days_until = (due - current_date).days

    return DeadlineResult(
        due_date=due,
        grace_deadline=grace_deadline,
        filing_pattern=pattern,
        filing_frequency=frequency,
        is_overdue=is_overdue,
        is_in_grace_period=is_in_grace,
        days_until_due=days_until,
        state_fee=state_fee,
        notes=notes,
    )


# ---------------------------------------------------------------------------
# Convenience: upcoming deadlines for a client
# ---------------------------------------------------------------------------

async def calculate_all_upcoming_deadlines(
    db: AsyncSession,
    *,
    client_id: str,
    lookahead_days: int = 90,
    current_date: Optional[date] = None,
) -> list[dict]:
    """Return all upcoming deadlines within *lookahead_days* for a client.

    Fetches every active ``registered_agent_services`` row for the client,
    calculates each deadline, and returns those falling within the window.
    Used by the billing automation engine and the filing queue generator.
    """
    if current_date is None:
        current_date = date.today()

    cutoff = current_date + timedelta(days=lookahead_days)

    rows = await db.execute(
        text("""
            SELECT
                ra.ra_service_id,
                ra.entity_name,
                ra.entity_type,
                ra.jurisdiction,
                ra.domestic_or_foreign,
                c.formation_date,
                c.fiscal_year_end_month
            FROM registered_agent_services ra
            JOIN clients c ON c.id = ra.client_id
            WHERE ra.client_id = :cid
              AND ra.status = 'ACTIVE'
              AND ra.deleted_at IS NULL
              AND c.deleted_at IS NULL
        """),
        {"cid": client_id},
    )
    services = rows.mappings().all()

    results: list[dict] = []
    for svc in services:
        formation = svc["formation_date"]
        if not formation:
            continue

        try:
            deadline = await calculate_next_deadline(
                db,
                state_code=svc["jurisdiction"],
                entity_type=svc["entity_type"],
                formation_date=formation,
                current_date=current_date,
                fiscal_year_end_month=svc.get("fiscal_year_end_month"),
                domestic_or_foreign=svc["domestic_or_foreign"] or "DOMESTIC",
            )
        except ValueError:
            # Fiscal-year-end missing — skip rather than crash the batch
            continue

        if deadline is None:
            continue
        if deadline.due_date is None:
            continue
        if deadline.due_date > cutoff:
            continue

        results.append({
            "ra_service_id": str(svc["ra_service_id"]),
            "entity_name": svc["entity_name"],
            "entity_type": svc["entity_type"],
            "jurisdiction": svc["jurisdiction"],
            **deadline.to_dict(),
        })

    # Sort nearest first
    results.sort(key=lambda r: r["due_date"])
    return results


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _resolve_fixed_date(
    state: str,
    prefix: str,
    dom_for: str,
    row,
) -> tuple[Optional[int], Optional[int]]:
    """Return (month, day) with override precedence."""
    # Check dom/for-specific override first (ND, DE)
    key = (state, f"{prefix}_{dom_for.lower()}")
    if key in _FIXED_DATE_OVERRIDES:
        return _FIXED_DATE_OVERRIDES[key]

    # Then generic entity-type override
    key = (state, prefix)
    if key in _FIXED_DATE_OVERRIDES:
        return _FIXED_DATE_OVERRIDES[key]

    # Fall back to seed data
    return (
        row[f"{prefix}_fixed_month"],
        row[f"{prefix}_fixed_day"],
    )


def _last_day(year: int, month: int) -> int:
    return calendar.monthrange(year, month)[1]


def _safe_date(year: int, month: int, day: int) -> date:
    """Create a date, clamping day to last day of month."""
    return date(year, month, min(day, _last_day(year, month)))


def _anniversary_deadline(formation_date: date, current_date: date) -> date:
    month, day = formation_date.month, formation_date.day
    d = _safe_date(current_date.year, month, day)
    if d <= current_date:
        d = _safe_date(current_date.year + 1, month, day)
    return d


def _anniversary_month_end_deadline(formation_date: date, current_date: date) -> date:
    month = formation_date.month
    year = current_date.year
    d = date(year, month, _last_day(year, month))
    if d <= current_date:
        year += 1
        d = date(year, month, _last_day(year, month))
    return d


def _anniversary_month_prior_end_deadline(
    formation_date: date, current_date: date,
) -> date:
    month = formation_date.month
    prior_month = 12 if month == 1 else month - 1
    year = current_date.year
    if prior_month == 12 and month == 1:
        # Prior month is Dec of previous year cycle
        pass
    d = date(year, prior_month, _last_day(year, prior_month))
    if d <= current_date:
        year += 1
        d = date(year, prior_month, _last_day(year, prior_month))
    return d


def _fixed_date_deadline(
    current_date: date,
    fixed_month: Optional[int],
    fixed_day: Optional[int],
) -> Optional[date]:
    if not fixed_month or not fixed_day:
        return None
    year = current_date.year
    d = _safe_date(year, fixed_month, fixed_day)
    if d <= current_date:
        d = _safe_date(year + 1, fixed_month, fixed_day)
    return d


def _fiscal_year_deadline(
    current_date: date,
    fiscal_year_end_month: int,
    months_after: int,
    fixed_day: int,
) -> date:
    total = fiscal_year_end_month + months_after
    due_month = ((total - 1) % 12) + 1
    # Simply find the next occurrence of due_month/fixed_day from current_date
    d = _safe_date(current_date.year, due_month, fixed_day)
    if d <= current_date:
        d = _safe_date(current_date.year + 1, due_month, fixed_day)
    return d


def _adjust_biennial(
    deadline: date,
    formation_date: date,
    biennial_parity: Optional[str],
) -> date:
    if not biennial_parity or biennial_parity == "null":
        # Default: same parity as formation year
        target = formation_date.year % 2
        if deadline.year % 2 != target:
            deadline = _safe_date(deadline.year + 1, deadline.month, deadline.day)
        return deadline

    if biennial_parity == "formation_year":
        target = formation_date.year % 2
        if deadline.year % 2 != target:
            deadline = _safe_date(deadline.year + 1, deadline.month, deadline.day)
        return deadline

    if biennial_parity in ("even", "odd"):
        target = 0 if biennial_parity == "even" else 1
        if deadline.year % 2 != target:
            deadline = _safe_date(deadline.year + 1, deadline.month, deadline.day)
        return deadline

    return deadline


def _adjust_decennial(deadline: date, formation_date: date) -> date:
    """Advance deadline to the next year that is a multiple of 10 from formation."""
    years_since = deadline.year - formation_date.year
    remainder = years_since % 10
    if remainder != 0:
        deadline = _safe_date(
            deadline.year + (10 - remainder), deadline.month, deadline.day,
        )
    return deadline
