"""One-time data migration: Policy Hound → EASE Dashboard unified DB.

Imports:
  - templates          → policy_templates
  - template_versions  → policy_template_versions
  - questions          → questionnaire_questions
  - warning_rules      → policy_warning_rules
  - revisions          → company_policies (matched to EASE clients by NMLS ID)

Run once after migration 007 is applied:
  python3 migrate_policy_hound_data.py

Safe to re-run (uses ON CONFLICT DO NOTHING).
"""
import asyncio
import os
import asyncpg

EASE_DB = os.environ.get("DATABASE_URL", "")
if not EASE_DB:
    print("ERROR: Set DATABASE_URL environment variable")
    import sys; sys.exit(1)
# Policy Hound DB URL — set via environment or hardcode for one-time run
PHOUND_DB = os.environ.get("POLICY_HOUND_DB_URL", "")

async def main():
    if not PHOUND_DB:
        print("ERROR: Set POLICY_HOUND_DB_URL environment variable")
        return

    ease = await asyncpg.connect(EASE_DB)
    ph   = await asyncpg.connect(PHOUND_DB)

    print("=== Migrating Policy Templates ===")
    templates = await ph.fetch("SELECT * FROM templates")
    for t in templates:
        await ease.execute("""
            INSERT INTO policy_templates
                (id, template_name, template_code, pool, description,
                 file_name_prefix, current_version, status, is_active, created_at, updated_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
            ON CONFLICT (template_code) DO NOTHING
        """, t['id'], t['template_name'], t['template_code'],
            t.get('pool','both'), t.get('description'),
            t['file_name_prefix'], t['current_version'],
            t['status'], t['is_active'], t['created_at'], t['updated_at'])
    print(f"  Migrated {len(templates)} templates")

    print("=== Migrating Template Versions ===")
    versions = await ph.fetch("SELECT * FROM template_versions")
    for v in versions:
        await ease.execute("""
            INSERT INTO policy_template_versions
                (id, template_id, version_number, s3_path, placeholder_map,
                 conditional_clauses, linked_questions, release_notes,
                 status, uploaded_by, created_at, updated_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
            ON CONFLICT (template_id, version_number) DO NOTHING
        """, v['id'], v['template_id'], v['version_number'], v['s3_path'],
            v['placeholder_map'], v['conditional_clauses'], v['linked_questions'],
            v.get('release_notes'), v['status'], v.get('uploaded_by'),
            v['created_at'], v['updated_at'])
    print(f"  Migrated {len(versions)} template versions")

    print("=== Migrating Questionnaire Questions ===")
    questions = await ph.fetch("SELECT * FROM questions")
    for q in questions:
        await ease.execute("""
            INSERT INTO questionnaire_questions
                (id, question_text, question_type, options, scope, pool,
                 template_ids, display_order, is_required, help_text,
                 drives_placeholder, drives_clause_rule, shared_question_ref,
                 is_active, created_at, updated_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
            ON CONFLICT (id) DO NOTHING
        """, q['id'], q['question_text'], q['question_type'],
            q.get('options'), q['scope'], q['pool'], q.get('template_ids'),
            q['display_order'], q['is_required'], q.get('help_text'),
            q.get('drives_placeholder'), q.get('drives_clause_rule'),
            q.get('shared_question_ref'), q['is_active'],
            q['created_at'], q['updated_at'])
    print(f"  Migrated {len(questions)} questions")

    print("=== Migrating Warning Rules ===")
    rules = await ph.fetch("SELECT * FROM warning_rules")
    for r in rules:
        await ease.execute("""
            INSERT INTO policy_warning_rules
                (id, rule_name, plain_english_rule, severity,
                 applicable_templates, message, is_active, version,
                 created_by, updated_by, created_at, updated_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
            ON CONFLICT (id) DO NOTHING
        """, r['id'], r['rule_name'], r['plain_english_rule'], r['severity'],
            r['applicable_templates'], r['message'], r['is_active'],
            r['version'], r.get('created_by'), r.get('updated_by'),
            r['created_at'], r['updated_at'])
    print(f"  Migrated {len(rules)} warning rules")

    print("=== Migrating Client Policies (Revisions) ===")
    # Match Policy Hound client_profiles to EASE clients by NMLS ID
    ph_clients = await ph.fetch("SELECT id, company_name, nmls_id FROM client_profiles")
    ease_clients = await ease.fetch("SELECT id, nmls_id, name FROM clients")
    nmls_map = {str(c['nmls_id']).strip(): str(c['id']) for c in ease_clients if c['nmls_id']}

    matched = skipped = 0
    revisions = await ph.fetch("SELECT * FROM revisions ORDER BY client_id, revision_number")
    for rev in revisions:
        ph_client = next((c for c in ph_clients if c['id'] == rev['client_id']), None)
        if not ph_client:
            skipped += 1
            continue
        ease_client_id = nmls_map.get(str(ph_client.get('nmls_id', '')).strip())
        if not ease_client_id:
            skipped += 1
            print(f"  SKIP: No EASE client match for PH client '{ph_client['company_name']}' (NMLS: {ph_client.get('nmls_id')})")
            continue
        await ease.execute("""
            INSERT INTO company_policies
                (id, client_id, revision_number, profile_snapshot,
                 questionnaire_snapshot, warning_rules_snapshot,
                 template_versions_used, file_manifest, warnings_raised,
                 clause_decisions_snapshot, status, triggered_by, created_at, updated_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
            ON CONFLICT (id) DO NOTHING
        """, rev['id'], ease_client_id, rev['revision_number'],
            rev['profile_snapshot'], rev['questionnaire_snapshot'],
            rev.get('warning_rules_snapshot', []), rev.get('template_versions_used', []),
            rev.get('file_manifest', []), rev.get('warnings_raised', []),
            rev.get('clause_decisions_snapshot', []), rev['status'],
            rev.get('triggered_by'), rev['created_at'], rev['updated_at'])
        matched += 1

    print(f"  Migrated {matched} policy revisions, skipped {skipped}")

    await ease.close()
    await ph.close()
    print("\n=== Migration complete ===")

asyncio.run(main())
