# Handoff: Permissions Sweep + Performance Sprint

**Owner:** Whoever picks this up next.
**Date:** 2026-05-04
**Branch state:** `main` has PRs #180–#197 merged. All 5 deploys green. Live.
**Live:** All merged PRs deployed and spot-verified on https://easecompliance.ai.

This handoff covers a long Tim+agent session that landed 18 PRs across three
themes: closing the F-031 wizard 500 chain, fixing F-009 (Contacts↔People) and
F-005 (validation UX), and then a wide permissions + performance sweep. The
findings scoreboard is now **33 fixed / 1 partial / 2 open / 5 positive**.

---

## Read these in order

1. **This file** — what shipped + what's open + how things connect
2. [WALKTHROUGH_FINDINGS.md](../../WALKTHROUGH_FINDINGS.md) — every May-3 finding
   with its current STATUS line. The scoreboard at the top is current as of
   2026-05-04. Updated by PRs #186, #189, #191.
3. The 18 PR descriptions on GitHub — each has reproduction notes + an
   explicit out-of-scope section so you know what was deferred and why.

---

## TL;DR

- **F-031** wizard create-client 500 → **fully closed.** Two layers: a
  `UUID('ease-hq')` sentinel ValueError (#182) and a `clientstatus` enum case
  mismatch (#183). Plus a missing billing-subscriptions Next.js proxy (#184)
  and a cents→dollars conversion bug surfaced en route (#185). A leads-proxy
  500→404 forwarding fix (#193) discovered while spot-verifying #192.
- **F-009** Contacts → People mirror shipped (#187) **plus** the `/people`
  endpoint family was wired to the real `people` table — the previous handler
  was a stub against a non-existent `team_members` table that silently
  returned empty (#188). Step 6 of the wizard, the People tab on the client
  page, and audit-hound's PeopleListView were all rendering empty regardless
  of DB contents until #188.
- **F-005** Step 3 (Headquarters) validation UX unified with Step 2 (#190):
  touched-aware per-field errors, no orange wall-of-required.
- **Permissions sweep** — 76+ admin gates total combined with prior PRs.
  PR #192 locked 17 destructive DELETEs. PR #194 locked 27 high-impact
  POST/PATCH/PUT mutations. PR #196 locked 25 more. The pattern is now
  consistent across the whole codebase.
- **Performance** — recharts (~80KB gz) and react-simple-maps + d3-geo
  (~150KB gz) lazy-loaded via `dynamic()` from 8 parents (#195).
  `@aws-amplify/auth` lazy-loaded out of the root bundle by refactoring
  `lib/cognito.ts` (#197). `lucide-react` already tree-shakes correctly
  (named imports throughout).

---

## What shipped this session — 18 PRs

| # | Title | Notes |
|---|---|---|
| [#180](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/180) | fix(onboarding): surface FastAPI error body when client create 500s | Proxy now exposes `backend_body` so wizard 500s are debuggable from the browser |
| [#181](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/181) | fix(clients): surface real exception when create_client 500s | FastAPI handler wraps client_service.create_client in try/except, raises with type+message in detail |
| [#182](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/182) | fix(clients): handle 'ease-hq' org sentinel in create_client + audit log calls | Adds `CurrentUser.organization_uuid` property — returns None for the sentinel; replaces direct `UUID(organization_id)` casts |
| [#183](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/183) | fix(clients): normalize status to uppercase before INSERT/UPDATE | Postgres `clientstatus` enum is uppercase; Python enum + Next.js proxy were title case. Normalize at service boundary. |
| [#184](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/184) | fix(billing): add missing /api/billing/subscriptions proxy | The proxy never existed; ContractTab's "Grand MRR (Stripe)" headline was stuck on "Loading…" forever |
| [#185](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/185) | fix(billing): convert Stripe amount cents → dollars in ContractTab | Stripe returns cents. Was rendering $300,000 instead of $3,000. |
| [#186](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/186) | docs(findings): reconcile WALKTHROUGH_FINDINGS with live state | May-3 doc had 14 stale "STILL OPEN" items that PRs #171–#185 had actually closed |
| [#187](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/187) | feat(onboarding): mirror Contacts → People + 'Other...' role (F-009) | Backend upserts a Person row keyed on email when a Contact is added. Step 4 modal shows a notice on email match. Step 6 gets a "From Contacts" badge + "Other…" role with freeform field. |
| [#188](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/188) | fix(people): wire /clients/{id}/people CRUD to the real `people` table | The previous handler was a stub against `team_members` (non-existent). Replaces with full GET/POST/PATCH/DELETE against `people`. |
| [#189](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/189) | docs(findings): close F-009 — PRs #187 + #188 verified live | Findings doc update |
| [#190](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/190) | fix(onboarding): unify Step 3 validation UX with Step 2 (F-005) | Touched-aware per-field errors on Headquarters; orange "X is required" banner removed |
| [#191](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/191) | docs(findings): close F-005 — PR #190 verified live | Findings doc update |
| [#192](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/192) | fix(auth): lock 17 destructive DELETEs to admin role (PR #164 sweep) | Continues #164. 17 DELETEs across 13 files: alerts, calendar, control-persons, compliance-alerts templates, compliance-huddle meetings, credentials, dba_registrations, leads, obligations + evidence, profile_extras (dba/branch/team), ra_services, requirements obligation-templates, tasks_v2 milestones + automation rules. |
| [#193](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/193) | fix(leads): forward FastAPI error status from /api/leads/[id] proxy | Was returning generic Next.js 500 instead of the real 404 from FastAPI |
| [#194](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/194) | fix(auth): Tier-2 permissions sweep — POST/PATCH/PUT admin gates | 27 gates across 10 files (alerts, billing, billing_items, calendar, clients, compliance_alerts, compliance_huddle, dba_registrations, profile_extras, ra_services). |
| [#195](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/195) | perf(bundle): lazy-load chart and map components | 8 parents converted to `dynamic()` imports. recharts + react-simple-maps + d3-geo no longer ship in routes that don't use them. |
| [#196](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/196) | fix(auth): Tier-3 permissions sweep — admin gates on remaining mutations | 25 more gates (alerts rules CRUD, cms_index, client_policies, company_profile, consumer_complaints, contracts, corrective_actions, credentials, obligations). |
| [#197](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/197) | perf(bundle): lazy-load @aws-amplify/auth in lib/cognito.ts | Memoized lazy loader. Drops dead `signIn` and `getCurrentUser` imports. AuthContext was eager-importing this on every page. |

---

## Where things stand

### Findings scoreboard (40 walkthrough + 16 audit)

Per [WALKTHROUGH_FINDINGS.md](../../WALKTHROUGH_FINDINGS.md):

| State | Count | Notes |
|---|---|---|
| ✅ FIXED — verified live | 33 | All originally-CRITICAL items + the cheat-sheet + F-005 + F-009 |
| 🟡 PARTIALLY FIXED | 1 | F-005 visual-disable polish (cosmetic only — gate works) |
| 🔴 STILL OPEN | 2 | F-020 (NMLS Status data backfill — data, not code), F-023 (Passwords security audit — audit, not code) |
| 🟢 POSITIVE | 5 | Still holding |

### Permissions state — 76+ admin gates

PRs #164 + #192 + #194 + #196 form a coherent sweep. The pattern across the
codebase is now consistent:

```python
async def mutating_endpoint(
    ...,
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to <action>")
    ...
```

Service-key `_DemoUser` still passes (its `is_admin = True`), so internal
automation isn't broken. Real `client_viewer` and non-admin team members get
a clean 403.

The remaining INTERNAL-implicit mutations are intentionally team-level:
webhooks (sig-validated), reads, user-self-service (tasks_v2 checklist /
watchers / attachments / saved views), and the onboarding wizard PUT.

### Performance state

Frontend bundle wins:
- `recharts` (~80KB gz) and `react-simple-maps + d3-geo` (~150KB gz)
  no longer ship in the root bundle. Lazy-loaded from 8 parents:
  `CCCView`, `ClientTabs`, `SupportDashboardView`, 4 loan-audits tabs,
  `ExaminationsView`.
- `@aws-amplify/auth` no longer eager in `lib/cognito.ts`. `AuthContext`
  imports the wrappers but they `await import(...)` on first call now.
  `@aws-amplify/core` (Amplify.configure) stays eager — small.
- `lucide-react` already tree-shakes (named imports). No-op.

Note `api-client.ts` already had a lazy import of `@aws-amplify/auth` at
line 30 — predates this work.

### Test data cleaned

`TEST_DELETE_ME_2 LLC` (id `5641ccb1-14d0-4823-9da3-fa5ad988d01a`) and the
2 mirrored test People (`mirror-test-*@ease-test.local`) were soft-deleted
via the API at the end of the session. No production residue.

---

## Pick up here

### Highest-leverage open work

1. **CCCView refactor** — `web-app/components/CCCView.tsx` is 1488 lines
   and on the critical path of every client detail page. An agent stalled
   at infrastructure-only this session (created `web-app/components/ccc/`
   with `CCCStatusBadge.tsx`, `helpers.ts`, `types.ts` but didn't actually
   extract sections from the parent). Those 3 stub files are committed at
   the working-tree level but **were never pushed in a PR** — clean them
   up and start fresh.

   The right approach is:
   - Read CCCView.tsx in full first.
   - Identify natural section boundaries (alerts panel, recent-activity feed,
     KPI cards, sub-tab nav, modal forms, helpers).
   - Extract one section at a time. After each: `npx tsc --noEmit` clean.
   - Aim parent ≤ 500 LOC, children 100–300 LOC each.
   - Behavior MUST be identical (no business-logic refactor).

2. **N+1 query audit in `backend/app/api/v1/endpoints/onboarding.py`** —
   May-3 audit flagged this. The wizard's bulk loader (`GET /clients/{id}/onboarding`)
   does a sequence of separate queries per data domain. Worth measuring
   first — if median latency is fine, this is over-engineering. Use the
   service-key bypass to hit the endpoint directly with timing.

3. **Tier-4 permissions polish (optional)** — A few patches we deferred:
   - `cascade_preview.preview_cascade` — read-only despite POST verb.
     Currently `_team` only, no admin gate. Verify with Tim that team-level
     dry-run is intended (almost certainly yes).
   - `tasks_v2` self-service deletes (checklist items, watchers,
     attachments, saved views) — currently `_internal`. Consider whether
     they should be `_team` (UX self-service) or admin-gated. Most likely
     stay as-is.
   - `onboarding.py` step PUT — wizard write. Stays `_internal` (team
     members run the wizard).

4. **Bundle further** — after #195 + #197, the next candidates:
   - Code-split routes that only super_admin sees (Requirements Admin,
     Audit Admin) — they ship to every user today.
   - Audit `@headlessui/react`, `@radix-ui/*` if heavy variants are
     imported eagerly.

### Not-code items (need Tim's decision)

- **F-020** Apex Processors NMLS Status blank. Data backfill. No code change.
- **F-023** Passwords tab security review (encryption-at-rest, role gate,
  audit trail). Audit, not implementation.

### Sweeps still open from the May-3 4-agent audit

Mostly closed by this session, but worth reading the May-3 handoff
([2026-05-03-walkthrough-fixes-handoff.md](2026-05-03-walkthrough-fixes-handoff.md))
once more for context — it had a list of "out of scope" items that
fed into this session's work.

---

## Files to know

### F-031 wizard chain
- `backend/app/core/security.py` — `CurrentUser.organization_uuid` (returns
  `None` for the `'ease-hq'` sentinel).
- `backend/app/core/tenant.py:112` — `_DemoUser` (the service-key bypass shim).
  Has `organization_uuid = None` (added in PR #182).
- `backend/app/services/client_service.py` — `create_client` and
  `update_client` normalize `status` to UPPERCASE before INSERT/UPDATE
  (Postgres `clientstatus` enum is uppercase).
- `web-app/app/api/billing/subscriptions/[clientId]/route.ts` — created in
  PR #184. Was the missing proxy.
- `web-app/components/client/ContractTab.tsx:281` — Stripe `amount` is in
  cents, divide by 100 before display.

### F-009 Contacts ↔ People
- `backend/app/api/v1/endpoints/onboarding.py` `_save_contacts` — upserts a
  Person row keyed on email after each Contact insert. One-way mirror only.
- `backend/app/api/v1/endpoints/clients.py:647-...` — full /people CRUD
  (replaced the stub against the non-existent `team_members` table). Helpers
  `_camel_to_snake`, `_snake_to_camel`, `_person_body_to_columns`,
  `_person_row_to_camel` co-located.
- `web-app/components/onboarding/steps/OnboardingStepContacts.tsx` — inline
  blue notice when typed email matches an existing Person.
- `web-app/components/onboarding/steps/OnboardingStepPeople.tsx` — "From
  Contacts" badge + "Other…" role with freeform input.

### Permissions pattern
- `backend/app/api/v1/endpoints/clients.py:145-200` — the canonical pattern
  (PR #164's `create_client` + `update_client`).
- Pattern repeated across 30+ endpoints in PRs #192, #194, #196.

### Performance
- `web-app/lib/cognito.ts` — `_getAmplifyAuth()` memoized lazy loader.
- `web-app/components/CCCView.tsx`, `ClientTabs.tsx`,
  `client/SupportDashboardView.tsx`, `loan-audits/{Overview,FindingsAnalysis,ClientPerformance,TimeAnalytics}Tab.tsx`,
  `tools/ExaminationsView.tsx` — all use `dynamic()` for chart/map children.

### Doc trail
- [WALKTHROUGH_FINDINGS.md](../../WALKTHROUGH_FINDINGS.md) — source of truth
  for findings status. Updated through PR #191.
- [2026-05-02-tasks-redesign-handoff.md](2026-05-02-tasks-redesign-handoff.md) — older context.
- [2026-05-03-walkthrough-fixes-handoff.md](2026-05-03-walkthrough-fixes-handoff.md) — prior session.
- This handoff doc.
- Each PR description on GitHub has its own per-fix detail.

---

## Live verification cheat sheet

After picking up this branch, confirm on `https://easecompliance.ai`:

- [ ] `/clients/new` wizard end-to-end create works (the F-031 chain). Open
      DevTools Network, watch `POST /api/clients/onboarding` return 200
      with the new client.
- [ ] Step 4 Contacts: add a contact with a fresh email → check `GET /api/clients/{id}/people`
      shows a mirrored Person with role=null and "From Contacts" badge would render.
- [ ] Step 6 People: pick "Other…" role, type a custom value, save, reload —
      custom value persists.
- [ ] Step 3 Headquarters: open with all blank → no orange banner, no red
      errors. Tab through Office Name without typing → only "Office name
      is required." appears under that field.
- [ ] Apex Processors → Compliance > Company Profile > Contract & Subscription
      → headline reads "Grand MRR (Stripe) $3,000.00 / ARR $36,000.00".
- [ ] Locked-down endpoint spot-check (admin works): `DELETE /api/leads/{nonexistent-id}`
      returns 404 with `{"error":"API Error: 404 Not Found",...}` (#193).
- [ ] Bundle check: open the Network panel on `/clients` (no charts on this
      page). Confirm no `recharts` chunk ships. Then click into a client →
      Compliance tab → confirm `LicenseMap` chunk loads on demand.

---

## Key context for the agent picking this up

- **Tim's pace:** ship small, focused PRs (~50–200 lines each); admin-merge
  as soon as CI passes. Branch protection requires 1 approval (which he
  can't self-grant), so admin-merge is the canonical path. Prior PRs in this
  session all used `gh pr merge <N> --squash --admin --delete-branch`.
- **Verification posture:** Tim verifies live on https://easecompliance.ai
  via the Chrome extension. Skip local preview servers — the feedback loop
  is "merge → ECS rolls (~6–11 min) → spot-check on prod."
- **Auth model:** Cognito JWT in `cognitoIdToken` cookie. Frontend hits
  Next.js `/api/...` proxies (which use `serverApi` and attach the bearer
  server-side). Never call `/api/v1/...` directly from the browser — the
  bearer won't attach.
- **Service-key DemoUser:** `is_admin=True`, `is_team_member=True`. Useful
  to know when designing role gates — adding `if not current_user.is_admin:
  raise 403` is safe for service-key callers.
- **Tier context settings:** `set_tenant_context_team` is the floor for
  team-only mutations. Admin gates are layered on top with the explicit
  `is_admin` check, not by switching to a different dependency.
- **PR template:** Every PR shipped this session has a Summary / What
  changes / Out of scope / Verification structure. Tim likes it.
- **Email constraint:** only send email-flow tests to `cbrown@easeca.com`,
  `tpfund@easeca.com`, or `chloebrown53333@gmail.com`.
- **Test data hygiene:** create test clients with names like
  `TEST_DELETE_ME_*` and clean up before ending session. Tim's annoyed by
  test residue in production.
- **Findings doc:** [WALKTHROUGH_FINDINGS.md](../../WALKTHROUGH_FINDINGS.md)
  is the source of truth. Update STATUS lines as you fix. Don't let it go
  stale — PR #186 spent real effort reconciling 14 stale entries from the
  prior session.
- **Watch out for git checkout pitfalls:** when you have uncommitted edits
  on branch A and `git checkout -b B origin/main`, your edits follow you
  to B (working tree is shared). If you then `git checkout A -- <files>`
  you'll OVERWRITE the working-tree version with A's HEAD — which silently
  reverts in-progress work. Earlier in this session this destroyed an
  agent's perms-sweep edits that hadn't been committed. Lesson: commit
  early on intermediate branches even if you'll re-organize later.
- **Agents-in-parallel pattern:** worked partially this session. The
  Performance agent failed (Bash denied at the agent permission level).
  The CCCView agent stalled at infrastructure-only. The Tier-2 perms agent
  did good work but was stopped before committing — its edits had to be
  re-applied by hand. Verdict: spawn agents only if you can confirm they
  have full Bash + git permissions, and tell them explicitly to commit and
  push before reporting (don't let them leave work in working tree).
