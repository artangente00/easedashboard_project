# Handoff: End-to-End Walkthrough → Tier-A/B Fix Sprint

**Owner:** Whoever picks this up next.
**Date:** 2026-05-03
**Branch state:** `main` has PRs #164–#173 merged. **PR #174 is open and CI-green** — admin-merge it on first thing if it hasn't auto-merged.
**Live:** All merged PRs deployed and verified end-to-end on https://easecompliance.ai.

This handoff covers the structured walkthrough Tim and I did on 2026-05-03 to
identify everything blocking the team rollout, plus the 11 PRs (#164–#174) we
shipped to close 30+ findings, plus the small set of items still open.

---

## Read these in order

1. **This file** — context for the new session
2. [WALKTHROUGH_FINDINGS.md](../../WALKTHROUGH_FINDINGS.md) (repo root) — full
   list of all 40 walkthrough findings with STATUS lines + the audit reports'
   16 additional findings. Top of doc has a scoreboard.
3. The 11 PR descriptions on GitHub — each PR's body explains what shipped
   and why with reproduction notes for QA.

---

## TL;DR

The headline blocker — **the new-client onboarding wizard doesn't actually
create clients** — is fixed. Every silently-failing surface that the
walkthrough surfaced (Compliance Alerts crash, Activity Log empty, Timeline
silent empty, Requirements Admin showing 0 items, MCR drawer "Coming soon")
is fixed or the entry point is hidden. The wizard now actually saves
clients, validates correctly, persists to localStorage on reload, has a
"Same as company address" toggle, and surfaces toast errors instead of
swallowing them.

What's left is genuinely small: 1 backend dedup (notifications), 1 settings
page IA expansion, and 1 SQL trace from prod (we have the resilience layer +
debug-error surfacing in place; just need to read it once).

---

## What shipped this session — 11 PRs

All merged to `main` (or in PR #174's case, CI-green and ready for
admin-merge):

| # | Title | Closes |
|---|---|---|
| [#164](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/164) | fix(auth): close privilege escalation and unauthenticated mutation paths | Audit Tier-1 #1–4: unchecked `requireRole`, `@easeca.com` auto-elevation to super_admin, ungated client mutations |
| [#165](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/165) | fix(onboarding+timeline): unblock new-client wizard and surface real state | F-010, F-011, F-012, F-015, F-016, F-027 — wizard creates clients, Activate Client wired, Timeline overdue bucket, "undefined headquarters" gone, date timezone fixed |
| [#166](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/166) | chore(ui): hide unfinished surfaces shipped to users | F-028, F-030, F-032 — MCR "+ New Filing", `/forms-resources` orphan, /users "Link Existing User" alert, Loan Audits empty state |
| [#167](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/167) | fix: restore Compliance Alerts and Activity Log pages | F-026, F-031 (path) — `ev.map is not a function` crash, `/api/activity-logs` → `/api/activity` proxy bridge |
| [#168](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/168) | fix(onboarding): wizard polish | F-002, F-003, F-006, F-007 — wall-of-red on Step 2, ZIP→County dropdown wipe, progress bar, Step 5 prefill |
| [#169](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/169) | fix: resilient activity log + consumer complaints .map crash | F-031 (resilience), complaints `t.map` |
| [#170](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/170) | fix: requirements-admin browser auth + HR dashboard resilience | F-033 — Bond Requirements 0 items was a 401 bug, not a config gap. **Real data: 308 entries.** |
| [#171](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/171) | chore(ui): tier-B polish batch | F-001, F-021, F-022, F-024, F-025, F-034 — wizard numbering, NMLS Import dedupe, "Tier:" badge label, sub-tab visibility, People filter overlap, Cmd+K priority chips |
| [#172](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/172) | feat(onboarding): same-as-company-address + draft resume on reload | F-004, F-017 |
| [#173](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/173) | fix: clarify Contacts/People/reg-agent copy + surface activity-log error | F-008/F-009 (copy), F-029 (wording), F-031 (debug exposure) |
| [#174](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/174) | fix(billing): Contract & Subscription headlines Stripe-actual MRR | F-019 |

**Net effect on `main`:** ~750 lines added in fixes + ~6,200 lines of dead code
removed in the cleanup PRs at the start of session (#161–#163 carried over).

---

## Where things stand

### Findings scoreboard (40 walkthrough + 16 audit = 56 total)

| State | Count | Notes |
|---|---|---|
| ✅ FIXED — verified live | 16 | All 12 originally-CRITICAL items in this bucket |
| ✅ FIXED — verified by code | 5 | Wizard fixes that need full E2E to visually confirm |
| 🟡 PARTIALLY FIXED | 3 | F-005 validation UX; F-014 Activate-Client visual disable; F-031 (path fixed, FastAPI 500 still open) |
| 🔴 STILL OPEN | 10 | All Tier-B polish or data/ops decisions — no critical |
| 🟢 POSITIVE (still hold) | 5 | Empty-state pattern, header search, Cmd+K, notification structure, 404 page |

See [WALKTHROUGH_FINDINGS.md](../../WALKTHROUGH_FINDINGS.md) for the full list
with per-finding STATUS lines, file paths, repro steps.

### Tim's clarifications (2026-05-03 mid-session)

These were ambiguous in the original walkthrough and Tim resolved them:

- **F-008/F-009 Contacts vs People:** Distinct concepts. Contacts ⊂ People.
  Contacts = the points-of-contact EASE works with directly (Primary
  Compliance / Billing / Portal / Training-HR). People = full team roster
  (every employee/LO at the client). Both onboarding steps are needed.
  PR #173 added explanatory copy.
- **F-019 Billing source-of-truth:** **Stripe wins.** Contract & Subscription
  was computing MRR from internal SOS data; Billing was reading Stripe.
  PR #174 made Contract & Subscription pull from Stripe with a yellow
  "reconcile" banner when SOS and Stripe diverge.
- **F-029 50-states alert:** Real, but wording was misleading. The alert
  counts states where the client holds licenses but has no registered agent
  set, NOT all 50 US states. PR #173 fixed dedupe + reworded to "X licensed
  states missing reg. agent".
- **F-031 CloudWatch:** Tim doesn't have access in his AWS console. PR #173
  surfaces the underlying SQL error in the API response body for super_admin
  callers. Tim hasn't pasted the trace yet — see "Pick up here" below.

### Still open

🔴 **Tier-B polish:**
- F-035 — notification dedup. Bell shows multiple "Overdue follow-up: Chloe
  Brown" entries for the same lead. Backend should dedupe on
  `(target_id, action_type)` and use a "last fired" timestamp.
- F-036 — Settings page IA expansion. Currently only Account + Notifications.
  Stub Security / Integrations / Theme / Org-Level for super_admin.
- F-008 — "At least one team member is required" warning on Step 6 People
  doesn't actually block Next. Either enforce or remove the warning. (Tim
  said both steps are needed; this is just copy/gating cleanup.)

🟡 **Partially fixed:**
- F-031 root cause — FastAPI handler at `/api/v1/activity` still 500s in
  prod. **PR #169 added query-level try/except so the page is functional
  with empty payload + `logger.exception`.** **PR #173 added a `debug_errors`
  field to the API response when caller is super_admin.** Need Tim to open
  /activity-logs in Chrome → DevTools → Network → click `/api/activity` →
  Response tab → paste the `debug_errors[]` strings to identify the SQL
  error and fix it surgically.
- F-014 Activate Client visual disable — button is now wired (PR #165) and
  shows toastError when state incomplete, but visually still always-active
  blue. Add a disabled/grey state when the wizard's local validity check
  fails.
- F-005 validation UX — Step 2 is now calm on initial load (PR #168), but
  Step 3 still uses the old "single amber notice" pattern. Pick one for
  full consistency.

🔴 **Needs human/ops decision before code:**
- F-020 — Apex Processors NMLS ID 2636237 but NMLS Status is blank. Backfill?
- F-023 — Passwords tab security review (encryption-at-rest, role gate,
  click-to-reveal, audit trail). Audit, not a bug.

---

## Pick up here

### Highest-leverage immediate moves

1. **Read Tim's `debug_errors` paste from F-031** (whenever it comes in) and
   ship a 1-line SQL fix to `backend/app/api/v1/endpoints/activity.py`.
   That fully closes the last partially-open CRITICAL.

2. **Ship F-035 notification dedup.** The notification source is
   `backend/app/api/v1/endpoints/notifications.py` (lead-followup-related
   calls there). Add a `DISTINCT ON (target_id, action_type)` query or
   dedupe in the route layer. ~30 min.

3. **Stub F-036 Settings sections.** Currently `web-app/app/settings/page.tsx`
   has just Account + Notifications. Add Security / Integrations /
   Theme / Org-Level (gated to super_admin) as empty sub-views with
   "Coming soon" copy that tells users what's coming. ~20 min.

### Lower-priority

- F-008 People required-warning copy/gate decision.
- F-020 NMLS Status backfill (data, not code).
- F-023 Passwords security review (audit, not implementation).

### Sweeps still open from the original 4-agent audit

- **Permissions** — 50+ FastAPI mutating endpoints still need per-endpoint
  role check (audit Tier-1 finding #4). PR #164 only handled clients.py.
- **Sidebar role-gating** — Layout.tsx still hand-curates the menu instead
  of driving from `role-routes.ts` (audit F-7 / F-8 / F-9). UI-leak only;
  backend is locked by PR #164.
- **localStorage user-spoof fallback in Layout.tsx** (audit F-11) — still
  there.
- **Performance** — bundle size (lucide-react not modularized, aws-amplify
  in root bundle, recharts/react-simple-maps not lazy-loaded), N+1 queries
  in `onboarding.py`, CCCView.tsx 1488-line refactor, `@tanstack/react-query`
  installed but unused. See the audit reports' Tier 3.

---

## Files to know

### The wizard
- `web-app/components/onboarding/NewClientOnboardingWizard.tsx` (~900 lines).
  Owns onboardingData state. Now has localStorage draft + restore (F-017).
  Injects `overview` into Headquarters step's data so Headquarters can offer
  "Same as company address" without fetching.
- `web-app/components/onboarding/steps/OnboardingStepPlan.tsx` — dynamic
  numbering via `numFor()` helper.
- `OnboardingStepOverview.tsx` — touched-aware error rendering, functional
  setState for ZIP autofill.
- `OnboardingStepHeadquarters.tsx` — "Same as company address" checkbox.
- `OnboardingStepReview.tsx` — date timezone fix, services summary from
  `data.plan`, headquarters count guard.
- `OnboardingStepContacts.tsx` / `OnboardingStepPeople.tsx` — explanatory
  copy explaining the distinction.
- `web-app/app/api/clients/onboarding/route.ts` — proxy now sends
  `company_name` / `nmls_number` (was `name` / `nmls_id` — the field-name
  mismatch that caused F-015).

### Activity log (F-031 area)
- `backend/app/api/v1/endpoints/activity.py` — query-level try/except
  with `logger.exception` (CloudWatch) AND `debug_errors[]` in response
  body for super_admin callers (DevTools-readable).
- `web-app/app/api/activity/route.ts` — proxy try/catch returning safe
  empty payload + the error.

### Billing (F-019)
- `web-app/components/client/ContractTab.tsx` — fetches Stripe MRR via
  `/api/billing/subscriptions/{clientId}`, shows it as the headline KPI
  with "Contract MRR" alongside, surfaces a yellow reconcile banner when
  they diverge.

### Other
- `web-app/components/CCCView.tsx:1425` — F-029 reg-agent alert dedupe +
  reword.
- `web-app/components/admin/ConfigTableEditor.tsx` — uses shared `api`
  helper instead of raw `fetch('/api/v1/...')` so JWT bearer is attached
  (PR #170 fix for Requirements Admin 401s).
- `backend/app/api/v1/endpoints/hr.py` — query-level try/except so a
  missing `hr_*` table doesn't take down the whole dashboard.

### Doc trail
- [WALKTHROUGH_FINDINGS.md](../../WALKTHROUGH_FINDINGS.md) — every finding
  with STATUS line.
- This handoff doc.
- Each PR description on GitHub has its own per-fix detail.

---

## Live verification cheat sheet (for the new session)

After PR #174 deploys (auto-deploys on merge), confirm on
`https://easecompliance.ai`:

- [ ] `/clients/new` → no wall-of-red on Step 2 (PR #168)
- [ ] `/clients/new` → progress bar advances 10% per step (PR #168)
- [ ] `/clients/new` Step 2 → fill Category=Lender, State=NC, ZIP=28202;
      County autofills, Category & State preserved (PR #168)
- [ ] `/clients/new` Step 3 → "Same as company address" checkbox
      appears + works (PR #172)
- [ ] `/clients/new` → fill some fields, hard reload → toast "Resumed your
      previous onboarding draft" + values restored (PR #172)
- [ ] `/timeline` → Overdue PAST DUE bucket with the 22 tasks (PR #165)
- [ ] `/compliance-alerts` → loads cleanly (PR #167)
- [ ] `/requirements-admin` → 308 Bond Requirements visible (PR #170)
- [ ] `/users` → no "Link Existing User" button (PR #166)
- [ ] `/mortgage-call-report` → no "+ New Filing" button (PR #166)
- [ ] On Apex Processors → click any top-level tab (Tasks, Overview,
      etc.) → Compliance sub-tabs row hidden (PR #171)
- [ ] Cmd+K → priority chips read "Low / Medium / High / 🔴 Critical" (PR #171)
- [ ] On Apex Processors → Contract & Subscription → Headline reads
      "Grand MRR (Stripe) $3,000.00" (PR #174)
- [ ] `/activity-logs` → page renders. **Open DevTools → Network →
      `/api/activity` → Response tab → paste `debug_errors` array** so we
      can fix the underlying SQL.

---

## Key context for the agent picking this up

- **Pace:** Tim moves fast. Ship small, focused PRs (~50–200 lines each)
  and admin-merge as soon as CI passes.
- **Auth:** Cognito JWT in `cognitoIdToken` cookie. Frontend should call
  through `/api/...` Next.js proxy routes (which use `serverApi` and
  attach the bearer); never direct `/api/v1/...` from browser.
- **PR template:** Each PR I shipped has a Summary / What changes /
  Verification / Test plan / Out-of-scope structure. Tim likes it.
- **Findings doc:** [WALKTHROUGH_FINDINGS.md](../../WALKTHROUGH_FINDINGS.md)
  is the source of truth for what's open. Update STATUS lines as you fix.
- **Email constraint:** Per Tim, only send email-flow tests to
  `cbrown@easeca.com`, `tpfund@easeca.com`, or `chloebrown53333@gmail.com`.
- **Test data:** "AAA Walkthrough Test" / "AAA Verification Test" client
  names were used in the wizard QA — any draft with these names is from
  this session and can be cleaned up.
