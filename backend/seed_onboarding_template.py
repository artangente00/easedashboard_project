"""Seed the standard onboarding template. Run once after migration 009."""
import asyncio, asyncpg, json

import os
DB = os.environ.get("DATABASE_URL", "")
if not DB:
    raise RuntimeError("DATABASE_URL environment variable is required.")

STEPS = [
    {"step_name":"MSA Signed","category":"Billing","seq":1,"required":True},
    {"step_name":"Initial Invoice Issued","category":"Billing","seq":2,"required":True},
    {"step_name":"NMLS Access Granted","category":"Setup","seq":3,"required":True},
    {"step_name":"Client Profile Completed","category":"Setup","seq":4,"required":True},
    {"step_name":"Team Members Imported","category":"Setup","seq":5,"required":True},
    {"step_name":"Existing License Audit","category":"Licensing","seq":6,"required":True},
    {"step_name":"State Licensing Playbooks Assigned","category":"Licensing","seq":7,"required":True},
    {"step_name":"Obligations Seeded","category":"Compliance","seq":8,"required":True},
    {"step_name":"QC Plan Configured","category":"Compliance","seq":9,"required":False},
    {"step_name":"Policy Questionnaire Completed","category":"Compliance","seq":10,"required":False},
    {"step_name":"Notification Preferences Set","category":"Setup","seq":11,"required":True},
    {"step_name":"Client Portal Access Provisioned","category":"Setup","seq":12,"required":True},
    {"step_name":"Kickoff Call Completed","category":"Handoff","seq":13,"required":True},
    {"step_name":"First Compliance Huddle Scheduled","category":"Handoff","seq":14,"required":False},
]

async def main():
    conn = await asyncpg.connect(DB)
    tiers = ['Launch','Grow','Scale','Thrive','Enterprise','Enterprise Plus']
    await conn.execute("""
        INSERT INTO onboarding_templates (template_name, steps, applies_to_tier, is_default)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (template_name) DO NOTHING
    """, 'Standard Client Onboarding', json.dumps(STEPS), tiers, True)
    print("Seeded standard onboarding template (14 steps)")
    await conn.close()

asyncio.run(main())
