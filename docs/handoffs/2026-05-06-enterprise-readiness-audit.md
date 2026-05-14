# 2026-05-06 — Enterprise Readiness Audit

Comprehensive review across performance, security, reliability, and code quality, run after PR #219 (bundle lazy-load) and on the back of this week's hydration / CCCView / F-023 / F-020 work. Findings rolled up by severity. **No code changes from this audit yet — Tim picks what to act on.**

Audit method: 4 parallel sub-agent sweeps with focused briefs (one per dimension), synthesized here. Each finding lists file:line, threat/cost, fix shape, effort.

---

## 🔴 CRITICAL — fix this week

### 1. Privilege escalation: any authenticated user can grant themselves admin
**File:** [`backend/app/api/v1/endpoints/users.py:91-130`](../../backend/app/api/v1/endpoints/users.py#L91)
**Threat:** `PATCH /users/{id}` uses only `set_tenant_context_internal` (authn-only). The `UserUpdate` Pydantic body accepts `role`, `is_ease_team`, `client_id`, `cognito_sub`, `email`. Any authenticated client-portal user can `PATCH /api/v1/users/<their_own_id>` with `{ "role": "super_admin", "is_ease_team": true }`. RLS does not block self-row updates. **Full tenant takeover is possible right now.**
**Fix:** Swap the dep to `require_admin`. For self-edits of safe fields (first/last/phone/title), expose a separate `/users/me` route that takes a Pydantic model **without** `role`/`is_ease_team`/`client_id`/`cognito_sub`. Audit-log every role change.
**Effort:** 2 hours.

### 2. Microsoft OAuth `state` is unsigned — token grafting
**File:** [`backend/app/api/v1/endpoints/microsoft_auth.py:54-89`](../../backend/app/api/v1/endpoints/microsoft_auth.py#L54)
**Threat:** No JWT, no signed state. The `state` param is taken at face value as `user_id` and `tenant_id`. An attacker who phishes a single MS auth code can submit it with a victim's Cognito sub in `state` → server stores attacker's MS tokens under victim's user_id, OR victim's tokens land under attacker's user_id giving the attacker downstream mailbox/calendar access.
**Fix:** Sign `state` HMAC server-side in `/auth-url` with `sub` embedded; validate signature in `callback-public`. Or require JWT and drop `callback-public` (popup can fetch with `credentials: include`).
**Effort:** 3 hours.

### 3. Stripe webhook handler has no idempotency or transaction wrapper
**File:** [`backend/app/services/stripe_service.py:467-540`](../../backend/app/services/stripe_service.py#L467)
**Threat:** `invoice.payment_succeeded` / `payment_failed` / `subscription.deleted/updated` UPDATE `clients` directly without a `stripe_processed_events` lookup or `async with db.begin()`. Stripe retries (network/timeouts) replay the event; partial failures leave inconsistent state. The `elite_ra_stripe_service.py:546` handler does it correctly — main billing is the regression.
**Fix:** Mirror the elite_ra pattern: insert `stripe_event_id` into `stripe_processed_events`, wrap mutations in `async with db.begin()`, exit early if event already seen.
**Effort:** 1-2 hours.

### 4. Frontend ErrorBoundaries don't report to Sentry
**Files:** [`web-app/components/ErrorBoundary.tsx:34-40`](../../web-app/components/ErrorBoundary.tsx#L34), [`PageErrorBoundary.tsx:10`](../../web-app/components/PageErrorBoundary.tsx#L10), [`app/error.tsx:16`](../../web-app/app/error.tsx#L16), [`app/global-error.tsx:13-15`](../../web-app/app/global-error.tsx#L13)
**Threat:** All four call `console.error` only. Any React render crash that hits a boundary is invisible in Sentry — the very surface boundaries exist for. We don't know how many production crashes have gone unreported.
**Fix:** Add `Sentry.captureException(error, { contexts: { react: { componentStack: errorInfo.componentStack } } })` in each `componentDidCatch` + the two app-router error files.
**Effort:** 30 minutes.

---

## 🟠 HIGH — next sprint

### 5. PII exposure: `/users` list returns email/phone/role unrestricted
**File:** [`backend/app/api/v1/endpoints/users.py:20-56`](../../backend/app/api/v1/endpoints/users.py#L20)
Any client-portal viewer can enumerate every EASE staff and every other tenant's user emails. `client_id` is an optional query param, not enforced. **Fix:** if `is_client_admin` → restrict to own org; if not team_member → 403. Mirror F-023 mask-by-default. **Effort:** 1 hr.

### 6. PII exposure: `/hr/employees` returns full address/phone/SSN context with no admin gate
**File:** [`backend/app/api/v1/endpoints/hr.py:99-1146`](../../backend/app/api/v1/endpoints/hr.py#L99)
Every route uses `set_tenant_context_internal`. `_EMP_COLS` returns `address, city, state, zip, cell_phone, emergency_contact_phone, nmls_id, professional_licenses`; model carries `ssn_encrypted`. Any authenticated EASE user (even contractor team_member) sees full employee roster PII. **Fix:** swap to `require_admin` for `/hr/employees*`. Carve out a `/hr/me` route for self. **Effort:** 3 hrs.

### 7. No rate-limiting on auth, MFA, or sensitive ops
**File:** [`backend/app/main.py:25-134`](../../backend/app/main.py#L25)
Only `/health` is rate-limited (1000/min). `/auth/users`, `/auth/refresh`, password-reset, credential-reveal all unlimited. Credential-stuffing surface. **Fix:** SlowAPI `@limiter.limit("5/minute")` on auth/admin/reveal; `60/minute` on JWT refresh; `30/minute` global write default. **Effort:** 3 hrs.

### 8. CSP allows `unsafe-inline` and `unsafe-eval`
**File:** [`backend/app/middleware/security.py:18`](../../backend/app/middleware/security.py#L18)
Nullifies XSS containment. Combined with `cognitoIdToken` being `SameSite=lax` (not `strict`), an XSS could issue authenticated requests. HSTS, X-Frame-Options DENY, X-CTO=nosniff, Referrer-Policy are good. **Fix:** nonce-based CSP, remove `unsafe-eval`. **Effort:** 1 day to refactor inline scripts.

### 9. CSRF: Next.js proxies have no Origin check on state-changing requests
**Files:** `web-app/app/api/**/route.ts` (POST/PATCH/DELETE)
`cognitoIdToken` is `SameSite=lax` (refresh-token is `strict` — good). `lax` blocks classic form-submit CSRF but permits same-site iframe + top-level navigation tricks. **Fix:** Origin allow-list check in Next.js middleware for non-GET routes. Cheap defense-in-depth. **Effort:** 2 hrs.

### 10. `/billing/subscriptions-debug/{client_id}` shipped in production
**File:** [`backend/app/api/v1/endpoints/billing.py:110-129`](../../backend/app/api/v1/endpoints/billing.py#L110)
Dumps full Stripe Subscription objects (including discount internals) to anyone authenticated who can guess a client_id. Returns full traceback on error → info leak. **Fix:** delete the route, or `if not settings.DEBUG: 404`. **Effort:** 15 min.

### 11. Audit log gaps on sensitive ops
- Billing subscription/prepaid/hourly creates ([`billing.py:172-241`](../../backend/app/api/v1/endpoints/billing.py#L172)): admin-gated but no `audit_service.log_activity` call. SOC2 / dispute trail missing — admin can issue a $50k invoice with no record.
- [`users.py:91-130`](../../backend/app/api/v1/endpoints/users.py#L91) PATCH: logs with `user_id=None` and `details={}` — useless for forensics. Capture actor sub and the diff.
- Microsoft OAuth disconnect, team_member role changes, `clients.py` deletes: spot-check for missing `log_activity`.

**Fix:** half-day to backfill across ~15 routes. **Effort:** 4 hrs.

### 12. 209 silent-swallow `except: pass` in backend + 26 `.catch(() => {})` in frontend
Worst backend offenders: `alerts.py` (7), `activity_log.py` (3), `users.py` (2), `forms_resources.py` (2), `licensing_programs.py`, `mcr.py`. Worst frontend: [`lib/project-updates.ts:377`](../../web-app/lib/project-updates.ts#L377) silently swallows raw SQL ALTER on a trigger; [`CCCView.tsx:68`](../../web-app/components/CCCView.tsx#L68); `SuspiciousActivityTrackerView.tsx:1509,1657`; `PoliciesView.tsx:494,501`.
**Fix:** mechanical sweep — `pass` → `logger.exception("...")`, `.catch(() => {})` → `.catch((e) => Sentry.captureException(e))` on write paths.
**Effort:** ½ day each (1 day total).

### 13. Sentry config is bare-bones — no release/user/replays
**Files:** `web-app/sentry.client.config.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`
Only `dsn`/`tracesSampleRate`/`environment` set. No `release` (every error pinned to "unknown" version, can't track regressions across deploys), no `Sentry.setUser()` post-login (can't pivot per tenant), no `beforeSend` filter (chunk-load reloads handled in `error.tsx` but still ship as noise), `replaysOnErrorSampleRate: 0`.
**Fix:** add `release: process.env.NEXT_PUBLIC_GIT_SHA`, `Sentry.setUser` in AuthProvider on login, `replaysOnErrorSampleRate: 0.1`, filter chunk-load events. **Effort:** 2 hrs.

### 14. Frontend has zero tests
`find web-app -name "*.test.*"` → **0 files**. Backend has 28 test files. ~160K LOC of React verified manually on prod. Every refactor (CCCView 1506→456, hydration sprint) is at the mercy of live verification.
**Fix:** Add Vitest + React Testing Library. Start with `lib/api-client.ts`, `context/AuthContext`, the new `ccc/` modules. Require ≥1 test on net-new components going forward.
**Effort:** ½ day setup. Backfill is multi-sprint.

---

## 🟡 IMPORTANT — plan, but not urgent

### 15. ~6 MB of unoptimized images in `/public`
- `login-background-basketball.jpg` 2.44 MB, `logo-ease.png` 2.23 MB, `logo.png` 2.13 MB, `login-background.jpg` 895 KB
- Logo PNGs are 2 MB each rendered at 22-52 px height ([`Logo.tsx:16`](../../web-app/components/Logo.tsx#L16), [`LogoIcon.tsx:11`](../../web-app/components/LogoIcon.tsx#L11)) via raw `<img>`, not `next/image`
- **Fix:** convert logos to 256px WebP/SVG (~5-15 KB), swap to `next/image`, delete unused `logo.png`/`logo-ease.png`/`logo2.png`. **Effort:** 2 hrs. **Impact:** several seconds off LCP on slow connections.

### 16. `@tanstack/react-query` provider mounted but zero usage
[`lib/query-provider.tsx`](../../web-app/lib/query-provider.tsx) wraps the entire app. `grep -rn "useQuery|useMutation"` returns zero hits. Meanwhile 17+ `useEffect(() => fetch(...))` patterns refetch on every mount with no caching: [`ConsumerComplaintTrackerView.tsx:1287`](../../web-app/components/tools/ConsumerComplaintTrackerView.tsx#L1287), [`VendorManagementView.tsx:197`](../../web-app/components/tools/VendorManagementView.tsx#L197), [`SuspiciousActivityTrackerView.tsx:1818`](../../web-app/components/tools/SuspiciousActivityTrackerView.tsx#L1818), [`ComplianceCalendar.tsx:280`](../../web-app/components/calendar/ComplianceCalendar.tsx#L280), `EliteRABillingTab:176-177`, `FilingServicesTab:189`.
**Fix:** migrate the highest-traffic 5-10 fetches to `useQuery`. Tab switches stop refetching.
**Effort:** 1-2 days. **Impact:** ~30-50% fewer API requests during nav; instant tab switches.

### 17. Backend list endpoints have zero response caching
[`cache.py`](../../backend/app/services/cache.py) exists; only `dashboard.py:53-72` and `health_score.py` use it. `clients.list_clients` runs 6 LATERAL joins on every request, never cached. `audit_log`, `company_licenses` also uncached.
**Fix:** add `_cache_get/_cache_set` (60-120s TTL) on `/clients`, `/company-licenses/all`, audit list, with `cache_invalidate` hooks on POST/PATCH.
**Effort:** 4-6 hrs. **Impact:** sub-50ms repeat requests vs 200-500 ms; major DB load reduction at scale.

### 18. `/clients` endpoint missing index
`support_tickets.status` is not indexed (only `client_id`/`assigned_to`). `client_service.list_clients` partial-scans the entire ticket table per client when computing `open_ticket_count`.
**Fix:** `CREATE INDEX idx_support_tickets_client_status ON support_tickets(client_id, status) WHERE deleted_at IS NULL;`
**Effort:** 30 min migration. **Impact:** 5-10× faster as ticket volume grows.

### 19. Notification polling duplicated across 12+ components
[`NotificationBell.tsx:171`](../../web-app/components/NotificationBell.tsx#L171) (5min), [`NMLSImportHistory:157`](../../web-app/components/client/NMLSImportHistory.tsx#L157) (15s), `InboxSidebar:87` (30s), `RegistrationList:580` (30s), `LicensingOrderDetailPanel:128`, etc. Every authenticated tab fires constant requests.
**Fix:** single SSE endpoint `/api/notifications/stream` (FastAPI `StreamingResponse`); collapse pollers into one event subscription. Keep 5-min fallback poll for SSE drop.
**Effort:** 1-2 days. **Impact:** ~80% reduction in idle API traffic; instant notification delivery.

### 20. Amplify Auth ships eagerly to logged-in users
[`app/layout.tsx:3`](../../web-app/app/layout.tsx#L3) always imports `AmplifyProvider`. `@aws-amplify/auth` + `@aws-amplify/core` are ~80-110 KB gzipped. After login, the SDK is rarely needed except for token refresh.
**Fix:** `dynamic(() => import('@/components/AmplifyProvider'), { ssr: false })`; lazy-init auth on first 401.
**Effort:** 3 hrs. **Impact:** ~80-100 KB saved on every authenticated page load.

### 21. Recharts shipped eagerly inside lazy tabs
After PR #219, the tabs are lazy, but inside each chart-using tab the chart code is still imported statically: [`TrainingTab.tsx:10`](../../web-app/components/client/TrainingTab.tsx#L10), [`SupportActivityChart.tsx:13`](../../web-app/components/client/SupportActivityChart.tsx#L13), [`MetricsChart.tsx:18`](../../web-app/components/loan-audits/MetricsChart.tsx#L18). When the user opens those tabs, recharts (~95 KB gzipped) loads even if the chart is never rendered (e.g. empty-state).
**Fix:** dynamic-import the chart wrapper components inside each tab.
**Effort:** 2 hrs. **Impact:** 95 KB saved on chart-empty paths.

### 22. No virtualization on growing lists
`ClientsList.tsx` 461 LOC paginated client-side at 25, `CCCView` fetches `per_page=500` licenses, complaint/SAR/vendor views render full datasets. `react-window`/`@tanstack/react-virtual` not in package.json.
**Fix:** add `@tanstack/react-virtual`, virtualize tables >50 rows. Critical when clients grow from 49 → 500+.
**Effort:** 4-6 hrs per table. **Impact:** initial render <100 ms regardless of row count.

### 23. `/health` returns 200 with "degraded" on DB failure
[`backend/app/api/v1/endpoints/health.py:16-22`](../../backend/app/api/v1/endpoints/health.py#L16). ALB liveness probes will keep the task in service even when DB is unreachable.
**Fix:** return 503 on DB failure. **Effort:** 5 min.

### 24. NMLS worker single point of failure
[`backend/worker/`](../../backend/worker/) `desiredCount=1`, no autoscaling, no DLQ explicitly configured (only in-app `MAX_RECEIVE_COUNT=3` counter). **Fix:** wire SQS RedrivePolicy → DLQ + CloudWatch alarm on DLQ depth > 0. **Effort:** 1 hr.

### 25. `error.tsx` auto-reloads on ChunkLoadError with no backoff
[`app/error.tsx:18-21`](../../web-app/app/error.tsx#L18). Stale chunk + persistent CDN cache = infinite reload loop. **Fix:** sessionStorage counter, max 1 retry. **Effort:** 15 min.

### 26. `BSARiskAssessmentView.tsx` is 9,427 LOC
20× over the CCCView target we just hit. Plus 7 more files >2,000 LOC: BondAuditView (6,198), ExaminationsView (3,708), BranchesTeamsView (2,535), LicensingView (2,427), TrainingAuditWizard (2,397), ComplaintAuditWizard (2,340), LoCompAuditWizard (2,222), DashboardView (2,181), CompanyLicensingOrdersView (2,138).
**Fix:** repeat the CCCView playbook (extract panel/modal/tab modules into siblings). BSA first.
**Effort:** ~1 week stacked-PR sprint per file.

### 27. 2,292 type-safety escape hatches (`: any`, `as any`, `@ts-ignore`)
Worst: `DashboardView.tsx` (41), [`tickets/domain/ticket.repository.ts`](../../web-app/lib/tickets/domain/ticket.repository.ts) (39 — and `const prisma: any = null`, looks like dead code), `ConsumerComplaintTrackerView.tsx` (31), `AddEditTaskModal.tsx` (30), `ComplaintAuditWizard.tsx` (28).
**Fix:** generate types from FastAPI's OpenAPI schema (kills most structurally). Or define `lib/types/dashboard.ts` shapes manually.
**Effort:** ~1 day per top-10 file; OR ½ day to set up OpenAPI codegen.

### 28. Encryption-key management (deferred F-023 §C)
`CREDENTIAL_ENCRYPTION_KEY` is a single global Fernet key in env. MS OAuth tokens, client_credentials passwords, future SSN encryption all share it. Key rotation = full re-encrypt sweep.
**Fix:** AWS KMS envelope encryption with per-tenant data keys.
**Effort:** 1 sprint.

---

## 🟢 NICE-TO-HAVE — backlog

- **`lucide-react`** has 384 import sites and `optimizePackageImports` isn't in `next.config.js` — 5 min to add. ~30-60 KB saved.
- **`next/font`** not configured. If a brand font is desired, self-host with zero CLS.
- **Duplicated date utils:** `lib/project-utils.ts` and `lib/utils.ts` both export `formatDate`/`formatRelativeTime`/`formatDateTime` with different implementations. Pick one. 2 hrs.
- **Dead Prisma scaffolding:** `lib/tickets/domain/ticket.repository.ts:24 const prisma: any = null` + 4 `convertPrisma*` functions. MEMORY says Prisma migration is done. Audit + delete. ½ day.
- **Deprecated proxy routes:** `app/api/clients/[id]/activities/route.ts:2` and `.../dashboard/route.ts:2` are marked `@deprecated`. Swap callers, delete. 2 hrs.
- **No README, no env.example.** New devs have no entry point — only the AI-targeted CLAUDE.md files. 2 hrs.
- **CloudWatch alarms not wired to Slack/PagerDuty.** Logs are good (structlog JSON, `logger.exception` 90×) but no alerting on error rate. 1 hr.
- **`next` ^14.2.0 — confirm 14.2.21+** to patch CVE-2024-46982 / CVE-2025-29927. 30 min CI change to add `npm audit --audit-level=high`.

---

## What's already good (don't fix)

- DB indexes on the primary access paths (`clients`, `client_credentials`, `company_licenses`, `support_tickets`, `audit_log_entries`) cover client_id/status/state/created_at.
- Dashboard metrics endpoint already Redis-cached ([`dashboard.py:92-135`](../../backend/app/api/v1/endpoints/dashboard.py#L92)).
- F-023 just hardened credential storage (Fernet encryption, admin-gate, audit logging, mask-by-default).
- CI baseline strong: trufflehog secrets scan, syntax-check, deps audit, tsc, build, alembic upgrade, pytest. Only gap is no eslint step.
- Commit/PR hygiene is excellent: conventional commits, scoped, PR-linked, clean squashes.
- 209 `except: pass` looks bad but the SQL-injection scan came back **clean** — all 283 f-string SQL hits are over server-controlled identifiers (table constants, internal column lists). RLS is the second wall.
- Build config tightly enforces typescript + eslint errors (`ignoreBuildErrors: false`, `ignoreDuringBuilds: false`). Healthy.

---

## Recommended execution order

### This week (must-fix critical)
1. **#1 — users PATCH role gate** (2 hr). Active privilege escalation. Stop everything else and fix this.
2. **#3 — Stripe webhook idempotency + transaction** (2 hr). Money handling correctness.
3. **#4 — Sentry on ErrorBoundaries** (30 min). Visibility into all the crashes we don't currently see.
4. **#2 — MS OAuth state signing** (3 hr). Token-grafting risk.
5. **#10 — delete `/billing/subscriptions-debug`** (15 min). Pure debug-route hygiene.

Total: ~8 hours. Closes the actively-exploitable surface.

### Next sprint (high-value plumbing)
6. **#5 + #6 — admin gates on `/users` + `/hr/employees`** (4 hr).
7. **#7 — rate limiting** (3 hr).
8. **#11 — audit log backfill on billing/users** (4 hr).
9. **#13 — Sentry config (release, setUser, replays)** (2 hr).
10. **#9 — CSRF Origin check** (2 hr).
11. **#12 — sweep silent-swallow patterns** (1 day).

Total: ~3 days. Lifts the floor of observability and authz consistency.

### Quarter goal (real perf + scale)
12. **#15 — image diet** (2 hr — disproportionate UX win)
13. **#16 — react-query adoption** (1-2 days — eliminates redundant API traffic)
14. **#17 — backend list caching** (4-6 hr — DB load drops at scale)
15. **#19 — notifications SSE** (1-2 days — collapses 12+ pollers into 1 stream)
16. **#26 — BSA refactor** (~1 week — biggest debt mass)
17. **#28 — encryption key infra** (1 sprint — F-023 §C)
18. **#27 — type generation from OpenAPI** (½ day setup, kills 1000s of `any`s structurally)

### Backlog / opportunistic
- Everything in 🟢 nice-to-have. Ship when you're already in the file for another reason.

---

## Stuff explicitly NOT recommended

- **Don't rewrite anything.** The codebase is healthy at the architecture level. Auth model, RLS, FastAPI structure, App Router patterns, and the recently-introduced `ccc/`-style modular extraction are all correct. The debt is component sprawl + missing tests + a few authz gaps — not framework choices.
- **Don't migrate off Cognito / Stripe / FastAPI / Postgres.** All four are working. Migration risk dwarfs the upside.
- **Don't add a state-management library** (Redux/Zustand/Jotai). Context + react-query (once adopted) is sufficient for this scale.
- **Don't introduce a new ORM.** Raw `text()` SQL with RLS is intentional and well-traveled in this codebase. Going back to ORM-style would re-create the Prisma incident.
- **Don't add full E2E tests right now.** Without the unit-test floor, E2E becomes the only safety net and gets brittle. Vitest + RTL on units first.
- **Don't add per-route audit-logging middleware.** It would log too much. Be intentional about which routes need audit entries (writes on sensitive entities, role changes, exports).
