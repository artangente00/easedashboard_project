"""Calendar Sync Service — populates calendar_events from compliance data sources.

Sources:
  1. Obligations (due dates)
  2. Company Licenses (expiration dates)
  3. MCR Filing Config (MCR due dates by state)
  4. State-Specific Filing Config (state filing deadlines)
  5. SoS Annual Filings (Secretary of State deadlines via deadline_engine)
"""
from __future__ import annotations

import logging
from datetime import date

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

log = logging.getLogger(__name__)


async def sync_all_calendar_events(db: AsyncSession) -> dict:
    """Run all sync sources and return summary counts."""
    counts = {
        "obligations": await _sync_obligations(db),
        "licenses": await _sync_license_expirations(db),
        "mcr_filings": await _sync_filing_config(db, "MCR", "mcr_due"),
        "state_filings": await _sync_filing_config(db, "State_Specific", "filing_deadline"),
        "sos_filings": await _sync_sos_filings(db),
    }
    total = sum(counts.values())
    log.info("calendar_sync: upserted %d events — %s", total, counts)
    return {"total_synced": total, "by_source": counts}


async def _upsert_event(
    db: AsyncSession,
    *,
    tenant_id: str | None,
    client_id: str | None,
    title: str,
    event_type: str,
    start_date: date,
    source: str,
    source_entity_type: str,
    source_entity_id: str,
    state: str | None = None,
    description: str | None = None,
) -> None:
    """Upsert a single calendar event using the source uniqueness constraint."""
    await db.execute(
        text("""
            INSERT INTO calendar_events (
                id, tenant_id, client_id, title, description, event_type,
                start_date, all_day, source, source_entity_type, source_entity_id,
                state
            ) VALUES (
                gen_random_uuid(), :tenant_id, :client_id, :title, :description,
                :event_type, :start_date, TRUE, :source, :source_entity_type,
                :source_entity_id, :state
            )
            ON CONFLICT (source, source_entity_type, source_entity_id)
                WHERE deleted_at IS NULL AND source_entity_id IS NOT NULL
            DO UPDATE SET
                title = EXCLUDED.title,
                description = EXCLUDED.description,
                start_date = EXCLUDED.start_date,
                state = EXCLUDED.state,
                client_id = EXCLUDED.client_id,
                updated_at = now()
        """),
        {
            "tenant_id": tenant_id,
            "client_id": client_id,
            "title": title,
            "description": description,
            "event_type": event_type,
            "start_date": start_date,
            "source": source,
            "source_entity_type": source_entity_type,
            "source_entity_id": source_entity_id,
            "state": state,
        },
    )


# ── Source 1: Obligations ────────────────────────────────────────────────

async def _sync_obligations(db: AsyncSession) -> int:
    """Sync obligation due dates into calendar events."""
    result = await db.execute(text("""
        SELECT o.id, o.client_id, o.obligation_name, o.due_date,
               o.state, o.obligation_type, o.frequency,
               c.name AS client_name
        FROM obligations o
        LEFT JOIN clients c ON c.id = o.client_id
        WHERE o.deleted_at IS NULL
          AND o.due_date IS NOT NULL
          AND o.due_date >= CURRENT_DATE - INTERVAL '30 days'
          AND UPPER(o.compliance_status) NOT IN ('FULFILLED', 'NOT_APPLICABLE')
    """))
    rows = list(result.mappings())

    for row in rows:
        await _upsert_event(
            db,
            tenant_id=None,
            client_id=str(row["client_id"]) if row["client_id"] else None,
            title=f"{row['obligation_name']}",
            description=f"{row['obligation_type']} - {row['frequency']} ({row.get('client_name', '')})",
            event_type="obligation_due",
            start_date=row["due_date"],
            source="obligation",
            source_entity_type="obligation",
            source_entity_id=str(row["id"]),
            state=row.get("state"),
        )

    log.info("calendar_sync: synced %d obligation events", len(rows))
    return len(rows)


# ── Source 2: License Expirations ────────────────────────────────────────

async def _sync_license_expirations(db: AsyncSession) -> int:
    """Sync company license expiration dates into calendar events."""
    result = await db.execute(text("""
        SELECT cl.id, cl.client_id, cl.license_name_type, cl.expires_date,
               cl.state, cl.status,
               c.name AS client_name
        FROM company_licenses cl
        LEFT JOIN clients c ON c.id = cl.client_id
        WHERE cl.deleted_at IS NULL
          AND cl.expires_date IS NOT NULL
          AND cl.expires_date >= CURRENT_DATE - INTERVAL '7 days'
          AND UPPER(cl.status) NOT IN ('EXPIRED', 'REVOKED', 'SURRENDERED', 'CANCELLED')
    """))
    rows = list(result.mappings())

    for row in rows:
        await _upsert_event(
            db,
            tenant_id=None,
            client_id=str(row["client_id"]) if row["client_id"] else None,
            title=f"License Expiration: {row['license_name_type']}",
            description=f"{row.get('client_name', '')} - {row['state']} - Status: {row['status']}",
            event_type="license_expiration",
            start_date=row["expires_date"],
            source="license",
            source_entity_type="company_license",
            source_entity_id=str(row["id"]),
            state=row.get("state"),
        )

    log.info("calendar_sync: synced %d license expiration events", len(rows))
    return len(rows)


# ── Source 3 & 4: Filing Config (MCR + State-Specific) ───────────────────

async def _sync_filing_config(db: AsyncSession, filing_type: str, event_type: str) -> int:
    """Sync filing config deadlines into calendar events.

    For each filing config row, we generate events for each active client
    that has licenses in the relevant state.
    """
    # Get filing configs
    configs = await db.execute(text("""
        SELECT id, state, filing_name, license_type, frequency, due_dates, filing_method
        FROM filing_config
        WHERE deleted_at IS NULL
          AND filing_type = :filing_type
    """), {"filing_type": filing_type})
    config_rows = list(configs.mappings())

    if not config_rows:
        return 0

    # Get active clients and their licensed states
    clients_result = await db.execute(text("""
        SELECT DISTINCT cl.client_id, cl.state, c.name AS client_name
        FROM company_licenses cl
        JOIN clients c ON c.id = cl.client_id
        WHERE cl.deleted_at IS NULL
          AND c.deleted_at IS NULL
          AND UPPER(cl.status) IN ('ACTIVE', 'PENDING')
    """))
    client_states = list(clients_result.mappings())

    # Build lookup: state -> list of {client_id, client_name}
    state_clients: dict[str, list] = {}
    for cs in client_states:
        st = (cs["state"] or "").upper()
        if st not in state_clients:
            state_clients[st] = []
        state_clients[st].append(cs)

    count = 0
    current_year = date.today().year

    for cfg in config_rows:
        cfg_state = (cfg["state"] or "").upper()
        due_dates_str = cfg.get("due_dates") or ""

        # Parse due dates (e.g., "March 31", "1/31", "Quarterly")
        parsed_date = _parse_due_date(due_dates_str, current_year)
        if not parsed_date:
            continue

        # Find clients in this state
        matching_clients = state_clients.get(cfg_state, [])
        for mc in matching_clients:
            entity_id = f"{cfg['id']}:{mc['client_id']}"
            await _upsert_event(
                db,
                tenant_id=None,
                client_id=str(mc["client_id"]),
                title=f"{cfg['filing_name']}",
                description=f"{mc.get('client_name', '')} - {cfg_state} - {cfg.get('frequency', '')}",
                event_type=event_type,
                start_date=parsed_date,
                source="filing_config",
                source_entity_type="filing_config",
                source_entity_id=entity_id,
                state=cfg_state,
            )
            count += 1

    log.info("calendar_sync: synced %d %s events", count, filing_type)
    return count


# ── Source 5: SoS Annual Filings ─────────────────────────────────────────

async def _sync_sos_filings(db: AsyncSession) -> int:
    """Sync Secretary of State annual filing deadlines using state_rules + deadline_engine."""
    try:
        from app.services.deadline_engine import calculate_next_deadline
    except ImportError:
        log.warning("calendar_sync: deadline_engine not available, skipping SoS sync")
        return 0

    # Get RA entities that need annual filings
    result = await db.execute(text("""
        SELECT e.id, e.client_id, e.state, e.entity_type, e.formation_date,
               e.entity_name, c.name AS client_name
        FROM ra_entities e
        JOIN clients c ON c.id = e.client_id
        WHERE e.deleted_at IS NULL
          AND c.deleted_at IS NULL
          AND e.formation_date IS NOT NULL
          AND e.state IS NOT NULL
    """))
    entities = list(result.mappings())

    count = 0
    for ent in entities:
        try:
            dl = await calculate_next_deadline(
                db,
                state_abbrev=ent["state"],
                entity_type=ent["entity_type"] or "LLC",
                formation_date=ent["formation_date"],
            )
            if dl.deadline and not dl.no_report:
                await _upsert_event(
                    db,
                    tenant_id=None,
                    client_id=str(ent["client_id"]),
                    title=f"SoS Annual Filing: {ent.get('entity_name', ent['state'])}",
                    description=f"{ent.get('client_name', '')} - {ent['state']} {ent.get('entity_type', 'LLC')} - Fee: ${dl.fee or 0:.0f}",
                    event_type="sos_filing",
                    start_date=dl.deadline,
                    source="sos_config",
                    source_entity_type="ra_entity",
                    source_entity_id=str(ent["id"]),
                    state=ent["state"],
                )
                count += 1
        except Exception as e:
            log.debug("calendar_sync: could not calculate deadline for entity %s: %s", ent["id"], e)

    log.info("calendar_sync: synced %d SoS filing events", count)
    return count


# ── Helpers ──────────────────────────────────────────────────────────────

_MONTH_MAP = {
    "january": 1, "february": 2, "march": 3, "april": 4,
    "may": 5, "june": 6, "july": 7, "august": 8,
    "september": 9, "october": 10, "november": 11, "december": 12,
    "jan": 1, "feb": 2, "mar": 3, "apr": 4,
    "jun": 6, "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12,
}


def _parse_due_date(due_str: str, year: int) -> date | None:
    """Best-effort parse of due date strings like 'March 31', '1/31', '03/31'."""
    if not due_str:
        return None

    due_str = due_str.strip()

    # Try "Month Day" format (e.g., "March 31")
    parts = due_str.split()
    if len(parts) >= 2:
        month_str = parts[0].lower().rstrip(",")
        day_str = parts[1].rstrip(",").rstrip("stndrdth")
        if month_str in _MONTH_MAP:
            try:
                return date(year, _MONTH_MAP[month_str], int(day_str))
            except (ValueError, TypeError):
                pass

    # Try MM/DD format
    for sep in ["/", "-"]:
        if sep in due_str:
            parts = due_str.split(sep)
            if len(parts) >= 2:
                try:
                    month = int(parts[0])
                    day = int(parts[1])
                    if 1 <= month <= 12 and 1 <= day <= 31:
                        return date(year, month, day)
                except (ValueError, TypeError):
                    pass

    return None
