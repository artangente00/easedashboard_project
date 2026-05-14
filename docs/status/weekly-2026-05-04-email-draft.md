**To:** cbrown@easeca.com (Chloe Brown), tpfund@easeca.com
**Subject:** EASE Dashboard Weekly Summary — Week of 2026-05-04

Hi team,

Here's the weekly development summary for the EASE Dashboard. Full report committed to `docs/status/weekly-2026-05-04.md`.

**Headline numbers (week of 2026-04-27 → 2026-05-04):**

- 28 PRs merged on `main` (#153 → #180), all live on https://easecompliance.ai
- 1 PR still open: `fix/client-create-error-surface` (follow-on to #180)
- ≈ +750 LoC of fixes, ≈ −6,200 LoC of dead code removed
- Net: Tasks split-pane redesign tail shipped, plus the full walkthrough Tier-A/B fix sprint (≈30 of 56 findings closed)

**What landed:**

- **Tasks split-pane (#153–#160):** subtasks, checklist, watchers panels; parent/blocked-by links; tab filtering actually filters; admin comment moderation; comments + delete proxy fixes; full handoff doc.
- **Walkthrough Tier-A/B sprint (#161–#180):** onboarding wizard now creates clients + persists drafts on reload + has "Same as company address"; Compliance Alerts and Activity Log restored; Requirements-Admin shows real data (308 Bond Requirements rows); Stripe-actual MRR on Contract & Subscription headlines; privilege-escalation paths closed; localStorage user-spoof fallback removed; sidebar role-leak closed; ~6,200 LoC dead code swept.

**Currently in progress:** STAGING-001, CI-002, TEST-DEBT-001 (T2.6 stragglers), TEST-001, REV-011, REV-016, the Elite RA stack (ERA-101/102/104/201/301/401/202/302/502/503).

**Decisions / blockers needing attention:**

- **F-031** — `/api/v1/activity` still 500s in prod. Resilience + super_admin `debug_errors[]` field are deployed; need Tim to paste the trace from DevTools → Network → `/api/activity` → Response so we can land a one-line SQL fix.
- **F-014 / F-005** — Activate Client visual disable + Step-3 validation UX consistency.
- **F-020** — Apex Processors NMLS Status backfill decision (data, not code).
- **F-023** — Passwords tab security review (audit, not implementation).
- **Permissions sweep** — PR #164 only covered `clients.py`; ~50 more mutating FastAPI endpoints still need per-endpoint role checks.

**Next week's priorities:**

1. F-031 SQL fix (as soon as `debug_errors[]` trace is pasted)
2. STAGING-001 + CI-002 (unblock CI / staging)
3. REV-016 → unblocks last skipped tests in T2.6 → REV-011 dropdown
4. Push ERA-201 (Service Orders API) — critical path for the rest of the Elite RA stack
5. Extend PR #164's permissions pattern across remaining mutating endpoints
6. Tier-B polish wrap-up (F-014, F-005)

Full detail and per-finding STATUS lines: `docs/status/weekly-2026-05-04.md` and `WALKTHROUGH_FINDINGS.md`.

— Automated weekly summary
