"""Re-seed Pinnacle Mortgage Group with correct column names from schema check."""
import asyncio, asyncpg, uuid
from datetime import datetime, date, timedelta

import os
DB = os.environ.get("DATABASE_URL", "")
if not DB:
    raise RuntimeError("DATABASE_URL environment variable is required.")
NOW = datetime.utcnow()
TODAY = date.today()
def uid(): return str(uuid.uuid4())

async def run():
    conn = await asyncpg.connect(DB)

    # Get client
    client = await conn.fetchrow("SELECT id FROM clients WHERE name='Pinnacle Mortgage Group LLC'")
    if not client:
        print("ERROR: Client not found — run initial seed first")
        await conn.close(); return
    cid = client['id']
    print(f"Client ID: {cid}")

    # Clear existing
    for tbl in ['company_licenses','tickets','client_notes']:
        await conn.execute(f"DELETE FROM {tbl} WHERE client_id=$1", cid)

    # ── Licenses (using real column names) ─────────────────────────────
    licenses = [
        ('MI', '1234-MB', 'Mortgage Broker License', 'ACTIVE',   date(2026,12,31), date(2024,1,15)),
        ('OH', '5678-MB', 'Mortgage Broker License', 'ACTIVE',   date(2026,12,31), date(2024,3,1)),
        ('IN', '9012-MB', 'Mortgage Broker License', 'ACTIVE',   date(2026,12,31), date(2024,6,1)),
        ('FL', '3456-MB', 'Mortgage Broker License', 'EXPIRING', date(2026, 3,31), date(2023,4,1)),
        ('TX', '7890-MB', 'Mortgage Broker License', 'ACTIVE',   date(2026,12,31), date(2025,1,1)),
    ]
    for state, lic_num, lic_type, status, exp, issued in licenses:
        try:
            await conn.execute("""
                INSERT INTO company_licenses
                (id, client_id, state, license_name_type, license_number, license_type, status,
                 expiration_date, issue_date, ease_ra, renewal_status, created_at, updated_at)
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
            """, uid(), cid, state, lic_type, lic_num, lic_type, status,
                 exp, issued, True, 'PENDING' if status == 'EXPIRING' else 'CURRENT', NOW, NOW)
            print(f"  License {state}: OK")
        except Exception as e:
            print(f"  License {state}: {e}")

    # ── Tickets (real columns: subject, description, status, priority, category) ──
    tickets = [
        ('FL License Renewal — Surety Bond Increase Question',
         'We received a notice from FL that our surety bond requirement has increased to $50,000. Can you confirm the new amount and update our renewal application?',
         'OPEN', 'HIGH', 'licensing'),
        ('Copy of Q3 QC Report Needed',
         'Our bank is requesting a copy of our most recent QC report for their annual review. Please provide a copy at your earliest convenience.',
         'RESOLVED', 'LOW', 'document_request'),
        ('MCR Q4 — Attestation Clarification',
         'Can you clarify which officers need to attest to the annual MCR filing? We have two managing members.',
         'RESOLVED', 'LOW', 'filing'),
        ('URGENT: Michigan DFSP Examination Notice Received',
         'We received an examination notice from the Michigan Department of Financial Services and Protection dated February 26, 2026. The exam is scheduled to begin March 15. Please advise on next steps immediately.',
         'OPEN', 'HIGH', 'examination'),
    ]
    for subject, desc, status, priority, category in tickets:
        try:
            await conn.execute("""
                INSERT INTO tickets
                (id, client_id, subject, description, status, priority, category, created_at, updated_at)
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$8)
            """, uid(), cid, subject, desc, status, priority, category, NOW)
        except Exception as e:
            print(f"  Ticket: {e}")
    print(f"Tickets: {len(tickets)} seeded")

    # ── Activity Notes (column: content) ───────────────────────────────
    notes = [
        ('Submitted TX Surety Bond renewal to state — bond amount $25,000, effective through 12/31/2026', 'licensing', TODAY - timedelta(days=2)),
        ('Completed MCR Q4 annual filing — NMLS confirmation #MCR-2026-00421. Filing period 1/1/2025–12/31/2025.', 'filing', TODAY - timedelta(days=10)),
        ('Call with Jennifer Caldwell (30 min) — discussed FL renewal surety bond increase, confirmed new $50K requirement, requested updated bond from their broker.', 'call', TODAY - timedelta(days=3)),
        ('Uploaded updated FL surety bond certificate ($50,000) to client portal — linked to FL license renewal obligation.', 'document', TODAY - timedelta(days=1)),
        ('Completed SAFE Act CE verification — all 7 LOs confirmed current. Marcus Thompson completed 8 hours (2 extra), all others at 8 hours required.', 'compliance', TODAY - timedelta(days=5)),
        ('Q4 QC review in progress — 42 loans sampled from 187 originated in Q4 2025. 3 minor TRID findings (disclosure timing), 0 major findings. Report drafting.', 'qc', TODAY - timedelta(days=7)),
        ('Q4 QC Report draft issued to Compliance Manager for review — report package includes finding detail and prior quarter trend comparison.', 'qc', TODAY - timedelta(days=6)),
        ('Sent FL renewal data request to Jennifer Caldwell — requested: current financial statements, surety bond update, qualifying individual attestation.', 'licensing', TODAY - timedelta(days=15)),
        ('Received FL renewal financial statements from client — statements dated 12/31/2025, reviewed, no net worth issues. $847K net worth exceeds FL $63K requirement.', 'licensing', TODAY - timedelta(days=12)),
    ]
    for content, service, log_date in notes:
        try:
            await conn.execute("""
                INSERT INTO client_notes (id, client_id, content, author_name, associated_service, created_at, updated_at)
                VALUES ($1,$2,$3,$4,$5,$6,$6)
            """, uid(), cid, content, 'EASE Compliance Team', service,
                 datetime.combine(log_date, datetime.min.time()))
        except Exception as e:
            print(f"  Note: {e}")
    print(f"Notes: {len(notes)} seeded")

    # Counts
    print("\n── Final counts ──")
    for tbl in ['company_licenses','tasks','tickets','client_notes']:
        try:
            n = await conn.fetchval(f"SELECT count(*) FROM {tbl} WHERE client_id=$1", cid)
            print(f"  {tbl}: {n}")
        except: pass

    print(f"\n✅ Pinnacle Mortgage Group LLC fully seeded!")
    await conn.close()

asyncio.run(run())
