"""
Seed real EASE clients from Contract_Service_Revenue spreadsheet.
- Replaces fake seed clients
- Seeds 52 real clients with full contract/revenue data
- Links TalentLMS branch IDs where known
"""
import asyncio
import json
from datetime import date
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text
import os, boto3

def get_db_url():
    url = os.environ.get("DATABASE_URL", "")
    if url:
        # Ensure async driver for SQLAlchemy async engine
        return url.replace("postgresql://", "postgresql+asyncpg://") if "asyncpg" not in url else url
    # Fallback: fetch password from SSM
    ssm = boto3.client('ssm', region_name='us-east-1')
    pw = ssm.get_parameter(Name='/ease-dashboard/db-password', WithDecryption=True)['Parameter']['Value']
    host = os.environ.get("DB_HOST", "localhost")
    return f"postgresql+asyncpg://easeadmin:{pw}@{host}:5432/ease_dashboard"

# TalentLMS branch map: normalized name -> branch_id, branch_name
TLMS_MAP = {
    'imperium lending': (13, 'imperiumlending'),
    'lending spot': (11, 'lendingspot'),
    'swift home loans': (12, 'swifthomeloans'),
    'three point mortgage': (14, 'threepointmortgage'),
    'opus home loans': (17, 'opushomeloans'),
    'equity capital mortgage group': (19, 'equitycapitalmortgage'),
    'flint hills mortgage': (20, 'flinthillsmortgage'),
    'nextgen lending': (21, 'nextgenlending'),
    'nks financial': (22, 'nksfinancial'),
    'peak capital mortgage': (23, 'peakcapitalmortgage'),
    'umortgage': (24, 'umortgage'),
    'prime source funding': (25, 'primesourcefunding'),
    'rcg mortgage': (26, 'rcgmortgage'),
    'reasy financial': (27, 'reasyfinancial'),
    'ultimate mortgage brokers': (29, 'ultimatemortgage'),
    'solidify mortgage advisors': (30, 'solidifymortgageadvisors'),
    'shield home loans': (31, 'shieldhomeloans'),
    'rsi financial services': (32, 'rsifinancial'),
    'federal first lending': (39, 'federalfirst'),
    'ease mortgage': (7, 'easemortgage'),
    'win mortgage': (34, 'winmortgage'),
}

# Status mapping
STATUS_MAP = {
    'Active': 'ACTIVE', 'At Risk': 'ACTIVE', 'Churned': 'INACTIVE', 'Prospect': 'ONBOARDING'
}

CLIENTS = [
    # (name, nmls, los, owner, contract_start, monthly_sub, alacarte, monthly_total, annual, status, tier, tier_status, states, notes, client_type, services_contracted, services_performing)
    # Broker Shops
    ('Atlantis Funding', '2536112', 1, 'Danielle Johnson', '2023-07-13', 200, 0, 200, 2400, 'Active', 'Legacy', '✓ OK', 1, None, 'broker_shop', 3, 3),
    ('Clarity Mortgage', '2303206', 5, 'Ann-Marie Brummett', '2024-08-02', 0, 0, 0, 0, 'Active', 'Legacy', '✓ OK', 3, 'Reach out to discuss additional services', 'broker_shop', 1, 1),
    ('Ease Mortgage', '2273319', 270, 'Seth Proffitt', '2024-07-03', 4199, 0, 4199, 50388, 'Active', 'Legacy', '✓ OK', 38, 'renegotiate - FHA + Renewal', 'broker_shop', 13, 13),
    ('Edge Home Finance', '891464', 1258, 'Danielle Johnson', '2024-11-12', 8000, 0, 8000, 96000, 'Active', 'Legacy', '✓ OK', 50, None, 'broker_shop', 0, 12),
    ('Equimax Mortgage', '2519834', 8, 'Charles Boles', '2024-04-21', 250, 0, 250, 3000, 'Active', 'Legacy', '✓ OK', 4, None, 'broker_shop', 0, 2),
    ('Equity Capital Mortgage Group', '2289160', 5, 'Charles Boles', '2025-08-18', 999, 0, 999, 11988, 'Active', 'Launch', '⚠ Tier Mismatch', 4, None, 'broker_shop', 8, 6),
    ('EZ Loans', 'TBD', 1, 'Danielle Johnson', '2026-01-16', 849, 0, 849, 10188, 'Active', 'Launch', '✓ OK', 0, 'One time payment for 19 licenses ($10,450.00)', 'broker_shop', 0, 9),
    ('Federal First Lending', '2381991', 78, 'Seth Proffitt', '2025-10-08', 4308, 0, 4308, 51696, 'Active', 'Thrive', '✓ OK', 21, None, 'broker_shop', 10, 10),
    ('Finance Pros', '2572146', 1, 'Ann-Marie Brummett', '2024-08-21', 0, 0, 0, 0, 'Active', 'Legacy', '✓ OK', 2, None, 'broker_shop', 1, 1),
    ('Flint Hills Mortgage', '2493743', 1, 'Charles Boles', '2024-11-08', 700, 0, 700, 8400, 'Active', 'Legacy', '✓ OK', 2, 'show standard and give discount', 'broker_shop', 8, 8),
    ('Go Rascal', '2072896', 365, 'Seth Proffitt', '2024-10-31', 5000, 0, 5000, 60000, 'Active', 'Legacy', '✓ OK', 50, None, 'broker_shop', 11, 11),
    ('Hall Financial Group', '1467435', 24, 'Tim Pfund', '2026-01-26', 425, 0, 425, 5100, 'Active', 'À La Carte Only', '✓ OK', 10, 'Foundational Assessment One Time Fee ($4,000)', 'broker_shop', 0, 1),
    ('Imperium Lending', '2237880', 57, 'Danielle Johnson', '2023-06-28', 5750, 0, 5750, 69000, 'Active', 'Legacy', '✓ OK', 44, '10% Loan Audits', 'broker_shop', 12, 8),
    ('Independence Home Loans', '2524174', 215, 'Seth Proffitt', '2025-12-29', 7846, 0, 7846, 94152, 'Active', 'Enterprise', '✓ OK', 49, None, 'broker_shop', 11, 4),
    ('Kin Financial', '2725728', 1, 'Charles Boles', '2025-05-13', 1184, 0, 1184, 14208, 'Active', 'Launch', '⚠ Tier Mismatch', 1, None, 'broker_shop', 5, 5),
    ('Lending Hand Mortgage', '152227', 18, 'Seth Proffitt', '2025-09-30', 2599, 0, 2599, 31188, 'Active', 'Scale', '✓ OK', 9, 'gift bag *Need todo BSA Audit. One time fee of $2,500', 'broker_shop', 9, 9),
    ('Lending Spot', '2463121', 57, 'Danielle Johnson', '2023-02-08', 2475, 0, 2475, 29700, 'At Risk', 'Legacy', '✓ OK', 10, None, 'broker_shop', 0, 10),
    ('Liberty 1 Lending', '2551187', 45, 'Tim Pfund', '2025-10-22', 0, 0, 0, 0, 'Active', 'À La Carte Only', '✓ OK', 37, 'email them offer 2 year deal (2/3 months free)', 'broker_shop', 0, 1),
    ('Madison Mortgage', '1862796', 61, 'Seth Proffitt', '2025-03-11', 2025, 0, 2025, 24300, 'Active', 'Legacy', '✓ OK', 47, 'licensing conversion?', 'broker_shop', 5, 6),
    ('Meta Mortgage', '2317341', 0, 'N/A', None, 0, 0, 0, 0, 'Churned', 'Legacy', '✓ OK', 0, 'no discount +', 'broker_shop', 0, 3),
    ('Milestone Mortgage Solutions', '1815656', 40, 'Seth Proffitt', '2025-01-30', 3549, 0, 3549, 42588, 'Active', 'Thrive', '✓ OK', 26, None, 'broker_shop', 0, 5),
    ('Modern Homes Mortgage', '2746741', 3, 'Seth Proffitt', '2025-06-23', 849, 0, 849, 10188, 'Active', 'Launch', '⚠ Tier Mismatch', 1, None, 'broker_shop', 0, 5),
    ('Mortgage Capital Group', 'N/A', 0, 'N/A', None, 0, 0, 0, 0, 'Churned', 'Legacy', '✓ OK', 0, 'deactivate - reach back out', 'broker_shop', 0, 0),
    ('National Mortgage Home Loans', '1433997', 22, 'Seth Proffitt', '2024-07-09', 2499, 0, 2499, 29988, 'Active', 'Legacy', '✓ OK', 31, 'verify the cost is accurate according to states', 'broker_shop', 8, 9),
    ('NextGen Lending', '2442360', 10, 'Seth Proffitt', '2023-12-01', 995, 0, 995, 11940, 'Active', 'Legacy', '✓ OK', 5, 'Reach out about audits after Wanda has left', 'broker_shop', 8, 7),
    ('NKS Financial', '2741073', 1, 'Charles Boles', '2025-05-23', 849.15, 0, 849.15, 10189.80, 'Active', 'Launch', '⚠ Tier Mismatch', 2, None, 'broker_shop', 0, 6),
    ('Opus Home Loans', '2687614', 9, 'Seth Proffitt', '2025-01-23', 2000, 0, 2000, 24000, 'Active', 'Legacy', '✓ OK', 29, None, 'broker_shop', 7, 7),
    ('Own Mortgage', 'N/A', 0, 'Tim Pfund', None, 0, 0, 0, 0, 'Churned', 'Legacy', '✓ OK', 0, 'deactivate - call golden', 'broker_shop', 0, 2),
    ('Peak Capital Mortgage', '2347925', 9, 'Seth Proffitt', '2025-06-17', 2209, 0, 2209, 26508, 'Active', 'Scale', '✓ OK', 9, 'F/U on licensing', 'broker_shop', 6, 7),
    ('Perry Johnson Mortgage Company', '2051202', 10, 'Seth Proffitt', '2025-10-28', 4216.80, 0, 4216.80, 50601.60, 'Active', 'Thrive', '✓ OK', 26, 'Update access in NMLS plz! Elite?', 'broker_shop', 10, 9),
    ('Prime Source Funding', '2174', 13, 'Charles Boles', '2024-01-23', 500, 0, 500, 6000, 'Active', 'Legacy', '✓ OK', 2, 'send a gift', 'broker_shop', 3, 5),
    ('Quick Mortgage', '2566534', 4, 'Charles Boles', '2023-11-07', 975, 0, 975, 11700, 'Active', 'Legacy', '✓ OK', 19, 'do re-eval of services and meet; 5-6 licenses > converting to corr', 'broker_shop', 0, 5),
    ('Raksha Mortgage', '2143644', 1, 'Ann-Marie Brummett', None, 0, 0, 0, 0, 'Active', 'Legacy', '✓ OK', 2, 'never discount', 'broker_shop', 1, 1),
    ('RCG Mortgage', '1479554', 17, 'Seth Proffitt', '2025-06-30', 4249.15, 0, 4249.15, 50989.80, 'Active', 'Thrive', '✓ OK', 17, '*difficult*', 'broker_shop', 0, 8),
    ('Reasy Financial', '2446155', 16, 'Charles Boles', '2022-10-25', 425, 0, 425, 5100, 'Active', 'Legacy', '✓ OK', 4, 'converting to corr - Confirm is in Stripe', 'broker_shop', 1, 5),
    ('RSI Financial Services', '275688', 13, 'Charles Boles', '2025-04-01', 1550, 0, 1550, 18600, 'Active', 'Legacy', '✓ OK', 21, None, 'broker_shop', 4, 8),
    ('Shield Home Loans', '2396589', 39, 'Seth Proffitt', '2024-07-17', 3524, 0, 3524, 42288, 'Active', 'Legacy', '✓ OK', 24, 'convert to corr / bill for pipeline', 'broker_shop', 8, 10),
    ('Signet Mortgage', '2629628', 1, 'Charles Boles', '2025-08-19', 0, 0, 0, 0, 'Active', 'À La Carte Only', '✓ OK', 1, 'Can we upsell?', 'broker_shop', 0, 1),
    ('Simplend', None, None, 'Danielle Johnson', None, 1274.15, 0, 1274.15, 15289.80, 'Active', 'Legacy', '✓ OK', 4, None, 'broker_shop', 0, 0),
    ('Solidify Mortgage Advisors', None, None, 'Seth Proffitt', None, 0, 0, 0, 0, 'Active', 'Legacy', '✓ OK', 12, None, 'broker_shop', 0, 0),
    ('Swift Home Loans', None, None, 'Seth Proffitt', None, 4990, 0, 4990, 59880, 'Active', 'Legacy', '✓ OK', 0, None, 'broker_shop', 0, 0),
    ('Three Point Mortgage', None, None, 'Seth Proffitt', None, 4499.30, 0, 4499.30, 53991.60, 'Active', 'Legacy', '✓ OK', 20, None, 'broker_shop', 0, 0),
    ('UMortgage', None, None, 'Seth Proffitt', None, 7000, 0, 7000, 84000, 'Active', 'Legacy', '✓ OK', 0, None, 'broker_shop', 0, 0),
    ('Ultimate Mortgage Brokers', None, None, 'Seth Proffitt', None, 0, 0, 0, 0, 'Active', 'Legacy', '✓ OK', 16, None, 'broker_shop', 0, 0),
    ('United Mortgage Lending', None, None, 'Seth Proffitt', None, 7649, 0, 7649, 91788, 'Active', 'Legacy', '✓ OK', 0, None, 'broker_shop', 0, 0),
    ('Win Mortgage', None, None, 'Seth Proffitt', None, 0, 0, 0, 0, 'Active', 'Legacy', '✓ OK', 0, None, 'broker_shop', 0, 0),
    # Processing Companies
    ('Apex Processors', '2636237', None, 'Danielle Johnson', None, 0, 0, 0, 0, 'Active', 'À La Carte Only', '✓ OK', 29, 'Need a new contract', 'processing_company', 2, 6),
    ('Clear2Close', None, None, 'Seth Proffitt', None, 0, 0, 0, 0, 'Active', None, None, 0, None, 'processing_company', 4, 4),
    ('United Processing', None, None, 'Danielle Johnson', None, 0, 0, 0, 0, 'Active', None, None, 0, 'Need a contract', 'processing_company', 4, 0),
]

async def seed():
    db_url = get_db_url()
    engine = create_async_engine(db_url, echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as db:
        org_id = None  # organization_id is nullable — existing clients have NULL
        print("org_id: NULL (matches existing clients)")

        # Soft-delete existing fake clients (keep real ones if any)
        fake_names = ['Pinnacle Mortgage Group LLC', 'First National Mortgage Corp',
                     'Sunrise Home Lending LLC', 'Pacific Coast Funding Inc',
                     'Heartland Mortgage Solutions', 'Atlantic Residential Lending']
        for name in fake_names:
            await db.execute(text("""
                UPDATE clients SET deleted_at = NOW() WHERE name = :n AND deleted_at IS NULL
            """), {"n": name})
        print("Soft-deleted fake clients")

        inserted = 0
        for (name, nmls, los, owner, contract_start, monthly_sub, alacarte,
             monthly_total, annual, client_status, tier, tier_status, states,
             notes, client_type, svc_contracted, svc_performing) in CLIENTS:

            # Skip if already exists
            exists = await db.execute(text(
                "SELECT id FROM clients WHERE name = :n AND deleted_at IS NULL"
            ), {"n": name})
            if exists.first():
                print(f"  SKIP (exists): {name}")
                continue

            # Get TalentLMS branch
            tlms_key = name.lower()
            tlms_branch = TLMS_MAP.get(tlms_key)
            tlms_branch_id = str(tlms_branch[0]) if tlms_branch else None
            tlms_branch_name = tlms_branch[1] if tlms_branch else None

            db_status = STATUS_MAP.get(client_status, 'active')
            nmls_clean = nmls if nmls and nmls not in ('N/A', 'TBD', '') else None
            contract_date = None
            if contract_start:
                try:
                    from datetime import datetime
                    contract_date = datetime.strptime(contract_start, '%Y-%m-%d').date()
                except:
                    pass

            await db.execute(text("""
                INSERT INTO clients (
                    id, organization_id, name, nmls_number, status,
                    relationship_owner, client_type, service_tier, tier_status,
                    contract_start_date, monthly_subscription, monthly_alacarte,
                    total_monthly_revenue, annual_value,
                    num_los, num_states_licensed,
                    num_svc_contracted, num_svc_performing,
                    internal_notes,
                    talentlms_branch_id, talentlms_branch_name,
                    created_at, updated_at
                ) VALUES (
                    gen_random_uuid(), NULL, :name, :nmls, CAST(:status AS clientstatus),
                    :owner, :ctype, :tier, :tier_status,
                    :contract_start, :monthly_sub, :alacarte,
                    :monthly_total, :annual,
                    :los, :states,
                    :svc_c, :svc_p,
                    :notes,
                    :tlms_id, :tlms_name,
                    NOW(), NOW()
                )
            """), {
                "name": name, "nmls": nmls_clean,
                "status": db_status, "owner": owner if owner != 'N/A' else None,
                "ctype": client_type, "tier": tier, "tier_status": tier_status,
                "contract_start": contract_date,
                "monthly_sub": monthly_sub, "alacarte": alacarte,
                "monthly_total": monthly_total, "annual": annual,
                "los": los or 0, "states": states or 0,
                "svc_c": svc_contracted, "svc_p": svc_performing,
                "notes": notes,
                "tlms_id": tlms_branch_id, "tlms_name": tlms_branch_name,
            })
            tlms_tag = f" [TalentLMS:{tlms_branch_id}]" if tlms_branch_id else ""
            print(f"  ✅ {name} [{client_status}] ${monthly_total}/mo{tlms_tag}")
            inserted += 1

        await db.commit()
        print(f"\nDone: {inserted} clients inserted")

        # Summary
        r = await db.execute(text("""
            SELECT COUNT(*) as total,
                   SUM(total_monthly_revenue) as mrr,
                   COUNT(*) FILTER (WHERE talentlms_branch_id IS NOT NULL) as tlms_linked
            FROM clients WHERE deleted_at IS NULL
        """))
        row = r.first()
        print(f"Total clients: {row.total} | MRR: ${row.mrr:,.2f} | TalentLMS linked: {row.tlms_linked}")

asyncio.run(seed())
