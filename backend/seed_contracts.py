"""
Seed contracts table from EASE Contract_Service_Revenue Dashboard.xlsx
Run via ECS task after migration 005.
Matches clients by NMLS ID, falls back to name fuzzy match.
Idempotent — safe to re-run.
"""
import asyncio
import asyncpg
import openpyxl
import json
from datetime import datetime
import os

DB_URL = os.environ.get('DATABASE_URL', '')
if not DB_URL:
    raise RuntimeError("DATABASE_URL environment variable is required.")

SERVICES = [
    'compliance_huddle', 'policies_procedures', 'exam_support', 'compliance_trainings',
    'reporting', 'company_licensing', 'lo_licensing', 'loan_audits', 'marketing_review',
    'lo_social_media', 'pipeline_management', 'bsa_aml_ofac', 'it_glba_audit',
    'bond_audit', 'foundational_compliance', 'complaint_management', 'elite_ra',
    'new_company_licensing', 'mcr_state_filings', 'loan_file_audit_bundle', 'compliance_huddle_biweekly'
]

TIER_PRICE = {
    'Launch': 999, 'Grow': 1499, 'Scale': 2599,
    'Thrive': 4999, 'Enterprise': 5999, 'Enterprise Plus': 7999
}

def recommended_tier(num_states, num_los):
    if not num_states: return 'Launch'
    if num_states <= 5: return 'Grow'
    if num_states <= 12: return 'Scale'
    if num_states <= 34: return 'Thrive'
    if num_los and num_los > 100: return 'Enterprise Plus'
    return 'Enterprise'

def parse_clients(wb):
    clients = []
    for sheet_name in ['Broker Shops', 'Processing Companies']:
        ws = wb[sheet_name]
        rows = list(ws.iter_rows(values_only=True))
        is_broker = sheet_name == 'Broker Shops'
        for row in rows[2:]:
            if not row[0] or row[0] == 'Client': continue
            name = str(row[0]).strip()
            rel_owner = row[5]
            start = row[6]
            end = row[7]
            monthly_sub = float(row[8] or 0)
            annual_val = float(row[9] or 0)
            a_la_carte = float(row[10] or 0)
            one_time = float(row[11] or 0)
            hourly = float(row[12] or 0)
            total_monthly = float(row[13] or 0)
            status = str(row[14]) if row[14] else 'Active'
            nmls_id = str(int(row[15])) if row[15] else None
            if is_broker:
                lo_count = int(row[16]) if row[16] else 0
                tier = str(row[17]) if row[17] else 'Legacy'
                states = int(row[18]) if row[18] else 0
                tier_status = str(row[19]) if row[19] else None
                billing_type = str(row[20]) if row[20] else None
                pricing_model = str(row[21]) if row[21] else None
                discount_pct = float(row[23]) if row[23] else 0
                svc_contracted = int(row[27]) if row[27] else 0
                svc_performing = int(row[28]) if row[28] else 0
                svc_col_start = 29
            else:
                lo_count = 0
                tier = str(row[16]) if row[16] else 'Legacy'
                states = int(row[17]) if row[17] else 0
                tier_status = str(row[18]) if row[18] else None
                billing_type = str(row[19]) if row[19] else None
                pricing_model = str(row[20]) if row[20] else None
                discount_pct = float(row[22]) if row[22] else 0
                svc_contracted = int(row[26]) if row[26] else 0
                svc_performing = int(row[27]) if row[27] else 0
                svc_col_start = 28

            svc_data = {}
            for i, svc in enumerate(SERVICES):
                c_idx = svc_col_start + (i * 2)
                p_idx = c_idx + 1
                if c_idx < len(row):
                    c = row[c_idx] == 'x' if row[c_idx] else False
                    p = row[p_idx] == 'x' if p_idx < len(row) and row[p_idx] else False
                    if c or p:
                        svc_data[svc] = {'contracted': c, 'performing': p}

            rec_tier = recommended_tier(states, lo_count)
            tier_clean = tier.strip() if tier else 'Legacy'
            mismatch = tier_clean not in ('Legacy',) and tier_clean != rec_tier

            clients.append({
                'name': name, 'nmls_id': nmls_id,
                'client_type': 'broker_shop' if is_broker else 'processing_company',
                'monthly_subscription': monthly_sub,
                'a_la_carte_monthly': a_la_carte,
                'one_time_fees': one_time, 'hourly_rate': hourly,
                'annual_value': annual_val,
                'contract_start': start.date().isoformat() if isinstance(start, datetime) else None,
                'contract_end': str(end) if end and not isinstance(end, datetime) else None,
                'service_tier': tier_clean, 'recommended_tier': rec_tier,
                'tier_mismatch': mismatch,
                'tier_status': str(tier_status).replace('✓ ', '') if tier_status else None,
                'billing_type': billing_type, 'pricing_model': pricing_model,
                'relationship_owner': str(rel_owner) if rel_owner else None,
                'client_status': status, 'num_states': states, 'num_los': lo_count,
                'services_contracted': svc_contracted, 'services_performing': svc_performing,
                'discount_percent': discount_pct,
                'notes': str(row[1]) if row[1] else None,
                'services': svc_data,
            })
    return clients

async def main():
    wb = openpyxl.load_workbook(
        '/app/EASE_Contract_Service_Revenue_Dashboard.xlsx', data_only=True)
    clients = parse_clients(wb)
    print(f'Parsed {len(clients)} clients from Excel')

    conn = await asyncpg.connect(DB_URL)

    matched = skipped = created = 0
    for c in clients:
        # Find client by NMLS ID first
        client_row = None
        if c['nmls_id']:
            client_row = await conn.fetchrow(
                "SELECT id FROM clients WHERE nmls_id = $1 AND deleted_at IS NULL",
                c['nmls_id'])
        # Fallback: name similarity
        if not client_row:
            client_row = await conn.fetchrow(
                "SELECT id FROM clients WHERE LOWER(name) LIKE LOWER($1) AND deleted_at IS NULL",
                f"%{c['name'][:15]}%")

        if not client_row:
            # Create new client record
            client_row = await conn.fetchrow("""
                INSERT INTO clients (id, name, nmls_id, state, status, is_active)
                VALUES (gen_random_uuid(), $1, $2, 'MI', 'Active', true)
                RETURNING id
            """, c['name'], c['nmls_id'])
            created += 1
            print(f"  Created client: {c['name']}")

        client_id = client_row['id']

        # Upsert contract
        await conn.execute("""
            INSERT INTO contracts (
                client_id, client_type, monthly_subscription, a_la_carte_monthly,
                one_time_fees, hourly_rate, annual_value, contract_start, contract_end,
                service_tier, recommended_tier, tier_mismatch, tier_status,
                billing_type, pricing_model, relationship_owner, client_status,
                num_states, num_los, services_contracted, services_performing,
                discount_percent, notes, services, updated_at
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,NOW())
            ON CONFLICT (client_id) DO UPDATE SET
                client_type=EXCLUDED.client_type,
                monthly_subscription=EXCLUDED.monthly_subscription,
                a_la_carte_monthly=EXCLUDED.a_la_carte_monthly,
                one_time_fees=EXCLUDED.one_time_fees, hourly_rate=EXCLUDED.hourly_rate,
                annual_value=EXCLUDED.annual_value, contract_start=EXCLUDED.contract_start,
                contract_end=EXCLUDED.contract_end, service_tier=EXCLUDED.service_tier,
                recommended_tier=EXCLUDED.recommended_tier, tier_mismatch=EXCLUDED.tier_mismatch,
                tier_status=EXCLUDED.tier_status, billing_type=EXCLUDED.billing_type,
                pricing_model=EXCLUDED.pricing_model, relationship_owner=EXCLUDED.relationship_owner,
                client_status=EXCLUDED.client_status, num_states=EXCLUDED.num_states,
                num_los=EXCLUDED.num_los, services_contracted=EXCLUDED.services_contracted,
                services_performing=EXCLUDED.services_performing,
                discount_percent=EXCLUDED.discount_percent, notes=EXCLUDED.notes,
                services=EXCLUDED.services, updated_at=NOW()
        """, client_id, c['client_type'], c['monthly_subscription'], c['a_la_carte_monthly'],
            c['one_time_fees'], c['hourly_rate'], c['annual_value'], c['contract_start'],
            c['contract_end'], c['service_tier'], c['recommended_tier'], c['tier_mismatch'],
            c['tier_status'], c['billing_type'], c['pricing_model'], c['relationship_owner'],
            c['client_status'], c['num_states'], c['num_los'], c['services_contracted'],
            c['services_performing'], c['discount_percent'], c['notes'],
            json.dumps(c['services']))
        matched += 1
        print(f"  ✓ {c['name']}: ${c['monthly_subscription']}/mo | {c['service_tier']} | {c['num_states']} states")

    await conn.close()
    print(f'\nDone: {matched} contracts upserted, {created} clients created, {skipped} skipped')

asyncio.run(main())
