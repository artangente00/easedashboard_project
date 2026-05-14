import asyncio, asyncpg, os
async def r():
    db_url = os.environ.get("DATABASE_URL", "")
    if not db_url:
        raise RuntimeError("DATABASE_URL environment variable is required.")
    c = await asyncpg.connect(db_url)
    for t in ['company_licenses', 'tickets', 'team_members', 'client_notes']:
        rows = await c.fetch(f"SELECT column_name FROM information_schema.columns WHERE table_name='{t}' ORDER BY ordinal_position")
        print(f"{t}: {', '.join(r['column_name'] for r in rows)}")
    # Count seeded data
    client = await c.fetchrow("SELECT id, name FROM clients WHERE name='Pinnacle Mortgage Group LLC'")
    if client:
        cid = client['id']
        for tbl in ['company_licenses','tasks','tickets','team_members','client_notes']:
            try:
                n = await c.fetchval(f"SELECT count(*) FROM {tbl} WHERE client_id=$1", cid)
                print(f"  {tbl}: {n} rows")
            except: pass
    await c.close()
asyncio.run(r())
