# 2026-05-11 — Cleanup + Bug Hunt Sprint Handoff

> Handoff doc for the next agent. Read this first; everything you need to continue is below.

---

## TL;DR

7 PRs merged, deployed, and **live-verified on prod via the Chrome extension**. Main is at `a71633d7`. The standout: found a **7-day-old silent production bug** on `/api/notifications` (every call 500'd from a Postgres syntax error in `DISTINCT ON` SQL), fixed it in 2 characters, then shipped a follow-up so the next bug of similar shape can't hide that long again. Everything is green on live.

**Session arc:** picked up a stale session → reviewed state → shipped quick deploy-concurrency fix → image diet → /api/health cleanup → finished Cognito migration in code → triaged live → found notifications bug → fixed it → shipped error-visibility follow-up → merged batch + verified everything live.

---

## Where we started

- **main HEAD when session began:** `4f6c6912` (#229, May 8 — `fix(reliability): /health 503 on DB failure + chunk-load loop guard`).
- **State of the world:**
  - 2026-05-06 enterprise audit memo had landed (`docs/handoffs/2026-05-06-enterprise-readiness-audit.md`).
  - Most 🟠 "next sprint" items from that memo had been shipped May 7–8 (PRs #222–#229: admin-gating, Sentry, rate-limiting, audit-log backfill, CSRF, /health 503 + chunk-load guard).
  - One uncommitted change in working tree: a `.github/workflows/deploy.yml` edit adding a `concurrency: deploy-prod` block. This was a response to an incident on **2026-05-07** where PR #227 and #228 merged ~2 seconds apart, both deploys built in parallel, and the slower-finishing build (#227) overwrote #228's `:latest` tag in ECR — prod ran #227 image **without** #228's CSRF middleware until the next deploy. That uncommitted change became PR #230.

---

## What shipped (7 PRs, all merged + deployed + live)

| PR | Squash | Title | Outcome |
|---|---|---|---|
| [#230](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/230) | `5997af16` | fix(ci): serialize prod deploys to prevent :latest tag race | Two near-simultaneous merges can't race on `:latest` again. Block proven in this very session — 4 intermediate deploys were correctly cancelled by GitHub Actions concurrency. |
| [#231](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/231) | `9707343a` | perf(images): trim public/ from 9.0 MB → 2.1 MB (-77%) | 6 orphan files deleted (0 source refs), basketball.jpg 2.3M → 680K, mortgagetech-assist 204K → 80K. |
| [#232](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/232) | `89889ae7` | fix(health): drop legacy Clerk check that forced perma-503 on prod | `/api/health` required Clerk env vars that no longer exist (Cognito migration). Was permanently 503. Now 200. |
| [#233](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/233) | `92b70fc9` | refactor(auth): finish clerk_user_id → cognito_sub rename | 16 files. Backend stopped aliasing fake-Clerk fields, frontend now sends `?cognitoSub=`, **caught a silent bug** in `auth-helpers.ts` (camelCase param to snake_case backend → filter silently dropped → returned wrong user), fixed 2 user-facing `"Clerk ID:"` labels. |
| [#234](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/234) | `848de09a` | **fix(notifications): drop stray comma in dedup SELECT** | **7-day-old prod bug.** Two characters. Bell icon now works. |
| [#235](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/235) | `22dfbd4b` | perf(deps): drop react-icons + optimize lucide-react | 83 MB dep with 0 imports anywhere. Plus `optimizePackageImports: ['lucide-react']` for tree-shaking on 323 icon imports. -58 MB on node_modules. |
| [#236](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/236) | `a71633d7` | fix(notifications-proxy): surface backend detail via jsonError | Direct follow-up to #234. Migrates proxy to existing `lib/api-error.ts > jsonError(err, fallback)` so the next 500 of similar shape surfaces `error.body.detail` in the network panel immediately. |

**Final main:** `a71633d7`.

---

## The standout — 7-day silent bug

`GET /api/notifications` had been 500-ing on every call since PR #176 merged on **2026-05-04**. The notification dedup refactor produced:

```sql
SELECT DISTINCT ON (COALESCE(entity_id, id::text), entity_type),
       id, type, title, body, link, read, data,
       entity_type, entity_id, created_at
FROM notifications ...
```

The stray comma after `DISTINCT ON (...)` is a PostgreSQL syntax error. Per the [PG grammar](https://www.postgresql.org/docs/current/sql-select.html), `SELECT DISTINCT ON (expr_list) select_list` doesn't take a comma between the closing paren and the select list.

Two factors hid it for 7 days:
1. **Cron-side `/api/notifications/check-follow-ups` POST kept working** (different code path, no `DISTINCT ON`). Notifications kept being created — just never read.
2. **Proxy at `/api/notifications/route.ts` wrapped every error as** `{ error: error.message }` — `ApiError.message` is always the generic `"API Error: 500 Internal Server Error"`. Every 500 looked identical in the network panel.

**Diagnostic loop** (~15 min):
1. Hit `/api/notifications?limit=20` from authed browser → 500 with proxy wrapper.
2. Fetched fresh idToken via `/api/auth/refresh` and called `https://easecompliance.ai/api/v1/notifications` directly with Bearer auth → 500 with sanitized `{"detail":"Internal server error"}` (confirmed backend-side, not proxy-side). The prod sanitizer in `backend/app/main.py:97` hides SQL details, so this required code inspection.
3. `git blame` on the dedup block → `970abee0` "fix: notification dedup + settings page IA expansion (#176)".
4. Read the f-string output mentally: `SELECT {dedup_distinct}, id, ...` produces `SELECT DISTINCT ON (...), id, ...` — that comma is a parse error.
5. Verified by running Python locally to print the assembled SQL string.

Fix is 2 characters (remove `,` on lines 95 and 113 of `backend/app/api/v1/endpoints/notifications.py`).

**Confirmed on live post-deploy:** returned `array length 2` — two unread notifications had been piling up for 7 days, invisible.

---

## Verified live (this session, after deploy)

All checks ran from the authed Chrome session at `easecompliance.ai`. Last run results:

```
✓ #232 /api/health           200    (was 503)
✓ #234 /api/notifications    200 + array len 2   (was 500 for 7 days)
✓ #231 basketball.jpg        0.66 MB   (was 2.33 MB)
✓ #231 logo.png orphan       404       (was served)
✓ #231 mortgagetech logo     79 KB, renders at 600×439   (was 204 KB)
✓ #233 URL params on wire    ?cognitoSub=...   (was ?clerkUserId=)
✓ #233 "Clerk ID:" label     gone from every page tested
✓ #236 detail field          present in response   (verified via ?limit=not-a-number → returns Pydantic detail array)
✓ #230 concurrency           proven by this very deploy cycle — 4 intermediate runs cancelled
```

Pages smoke-tested with no new errors: `/dashboard`, `/clients`, `/users`, `/partner-directory`, `/hr-team-management`.

---

## Known limits / not pixel-verified

- **#233 "Cognito sub:" label rendering on EmployeeDetailView**: prod HR table has **0 employees** in this tenant, so I couldn't drill into a detail view to see the new "Cognito sub:" replacement label render. The label *removal* of "Clerk ID:" is confirmed across all tested pages (regex'd `Clerk[^a-z]` returned 0 matches). The new label will appear correctly when the first HR employee with a linked user account is created — it's a code change that compiled and deployed cleanly.
- **#235 bundle reduction**: -58 MB on `node_modules` was verified locally before merge; the `optimizePackageImports` effect on per-route bundle size wasn't measured via lighthouse (no before-state to compare). Deploy succeeded with the new config, so the SWC transform works at build time.

---

## Pre-existing bugs flagged for backlog (NOT regressions)

Caught during live triage. Add these to the queue.

### 🟡 `/api/hr/dashboard/metrics` returns 500
- Console shows `HR metrics error: Failed to fetch dashboard metrics` from `components/hr/dashboard/HRDashboard.tsx` on every load of `/hr-team-management`.
- Underlying: Next.js proxy at `web-app/app/api/hr/dashboard/metrics/route.ts` calls backend, backend returns 404 (route not implemented). Proxy wraps 404 as 500.
- Pre-existing — predates today's PRs. Either implement on FastAPI or delete the proxy + UI section.

### 🟡 Prisma runtime stubs in 18 lib files
- All set `const prisma: any = null` as a TODO stub. Every call site throws at runtime (`null.X.findMany()`).
- Memory says: "Prisma→FastAPI migration completed; any remaining `prisma` refs are bugs."
- Hot files: `web-app/lib/tickets/*`, `web-app/lib/loan-audits/*`, `web-app/lib/complaint-audit-helpers.ts`, `web-app/lib/hr-helpers.ts`, `web-app/app/api/webhooks/mailgun/inbound/route.ts`, etc.
- Tight grep to find them: `grep -rEln '^const prisma|prisma\.[a-z_]+\.(find|create|update|delete|count|upsert)|await prisma\.' web-app/app web-app/components web-app/lib --include='*.ts' --include='*.tsx'`
- Multi-day investigation. Triage first (which routes invoke them = live bugs, which are dead = delete, which need a FastAPI migration), then execute.

### 🟡 238 proxy routes still swallow `error.body.detail`
- Only 14/298 routes adopt `jsonError`. Migrating the rest would surface backend errors immediately.
- Hottest targets (dashboard hot path): `/api/dashboard/metrics`, `/api/clients`, `/api/tasks`, `/api/health-score`, `/api/auth/me`, etc.
- Some routes intentionally swallow errors as 200/empty for UX — don't blindly migrate (e.g. `/api/dashboard/metrics` returns `EMPTY` on failure to avoid breaking the dashboard, which is deliberate).
- Recommend: pick 6–10 hot routes, migrate as a focused PR.

---

## What's on deck (prioritized)

1. **🟡 Prisma stub investigation** (~1 day) — biggest leverage. Identify live-vs-dead, then migrate or delete.
2. **🟡 `clerk_org_id` cleanup** — 6 frontend refs in users routes + 2 backend ORM models (`auth.py`, `client.py`). Unlike `clerk_user_id`, this column was never renamed in the DB. **Needs design call**: what's the Cognito-org equivalent — or is `client_id` already the linkage and `clerk_org_id` is vestigial?
3. **🟡 `/api/hr/dashboard/metrics` backend endpoint** — implement on FastAPI or delete the proxy + UI section.
4. **🟢 Extend `jsonError` migration** to 6–10 hottest dashboard-load routes.
5. **🟢 `except: pass` sweep** (~1 day, parallelizable across backend + frontend trees) — 209 silent `except: pass` + 26 `.catch(() => {})` → `logger.exception` + `Sentry.captureException`.
6. **🟢 Docs runbook purge** — 8+ `web-app/RUNBOOK_*.md` still reference "Clerk Dashboard." Multi-day rewrite, low urgency.
7. **🟢 `audit_log.clerk_user_id` column** — DB column rename + SQLAlchemy model update. Needs a migration. Currently no-op (`createUserActivityLog` is a TODO stub).

---

## Methodology notes for the next agent

### Live verification via Chrome extension
Chloe explicitly works this way: "fix and ship fast, verify on live." The Chrome MCP extension gives you an authed browser session against prod. Use it to:
- Confirm a bug exists before fixing (capture BEFORE state).
- Bypass proxies and call FastAPI directly with Bearer auth to see real error bodies.
- Smoke-test pages after deploy.

Pattern:
```js
// Get a fresh token
const refresh = await fetch('/api/auth/refresh', { method: 'POST' });
const { idToken } = await refresh.json();
// Hit backend directly
const r = await fetch('https://easecompliance.ai/api/v1/SOMETHING', {
  headers: { 'Authorization': `Bearer ${idToken}` }
});
```

### Branch protection bypass
Main has `required_approving_review_count: 1`, but `enforce_admins: false`. Chloe is admin; she explicitly authorized using `--admin` on `gh pr merge` for solo work. Pattern: `gh pr merge <N> --squash --delete-branch --admin`.

**Don't** use `--admin` without explicit chat permission per session. Ask first.

### Multi-PR merge + deploy
With #230's concurrency block now on main, merging 6+ PRs back-to-back is **safe**: GitHub Actions cancels intermediate workflow runs, only the latest pending run survives, and it builds the cumulative state of main. End result is two deploys (the one in progress at merge time + the cumulative latest), ~25 min total.

To watch deploys: `gh run watch <run-id> --interval 30 --exit-status` (blocks until completion).

### F-string SQL bug detection
For dynamic SQL built with f-strings, **mentally render the output** before trusting the syntax. The notifications bug was invisible in the Python code but obvious when you printed the assembled string. Quick sanity-check:
```bash
python3 -c "
distinct = 'DISTINCT ON (col_a, col_b)'
sql = f'SELECT {distinct}, id FROM t'
print(sql)
"
```

### Grep with escaped dots
`grep -E 'foo.png'` matches "foo.png", "foo_png", "fooXpng", etc. Always escape: `grep -E 'foo\.png'`. Similarly `grep -E 'clerk_user_id'` will match "Court Clerk" prose — use `\b` boundaries or tighter expressions.

### Pydantic snake_case vs URL camelCase
FastAPI's `Query` params are case-sensitive. `Query(None) clerk_user_id` won't match `?clerkUserId=`. URLSearchParams doesn't case-convert. If `auth-helpers` or similar is "kinda working but the wrong user appears," check whether the URL param spelling matches the backend signature exactly.

---

## Project context the next agent needs

### Repo + deploy pipeline
- **Code**: `~/Ease-Dashboard` (GitHub: `EASE-Compliance-Advisors/EASE-Dashboard_V2`)
- **Spec dir**: `~/Desktop/EASE Dashboard_v2` (not code — that's where launch.json + memory + notes live)
- **Live**: <https://easecompliance.ai>
- **Deploy**: GitHub Actions `Build & Deploy to ECS` → AWS ECS on push to main. ~12 min typical run. Concurrency block (PR #230) now serializes prod deploys.

### Architecture
- **Next.js 14.2** frontend (`web-app/`) proxies to **FastAPI** backend (`backend/`).
- **`serverApi`** (`web-app/lib/api-client.ts`) handles all data flow. NEVER use Prisma.
- **Auth**: AWS Cognito JWT. Tenant middleware sets PostgreSQL RLS context. CurrentUser dataclass has `sub` (Cognito sub), `email`, `groups`, `organization_id` — **no `id` field**.
- **Backend SQL**: raw SQL with `text()` + `result.mappings()` pattern. NOT SQLAlchemy ORM for most queries (models exist but for sparse usage).
- **DB column for Cognito user ID**: `cognito_sub` on `public_users`. Was renamed from `clerk_user_id` in archive migration 011.

### Error visibility
- The prod-side global exception handler (`backend/app/main.py:97`) sanitizes 500s to `{"detail":"Internal server error"}` — actual cause is in CloudWatch.
- Proxies should use `lib/api-error.ts > jsonError(err, fallback)` to surface `error.body.detail` to the network panel. Only ~14/298 do today.

### Branch + merge protocol
- Branch protection on `main`: 1 approving review required, but admins can bypass (`enforce_admins: false`).
- Squash merge with `--delete-branch` (also auto-prunes the local branch).
- Commit message style for squash: `<type>(<scope>): <description> (#<pr>)`.
- After merging a PR via `gh pr merge --admin --squash --delete-branch`, run `git remote prune origin` locally to clean up stale refs.

### Memory + handoff conventions
- Project memory: `~/.claude/projects/-Users-chloebrown-Desktop-EASE-Dashboard-v2/memory/MEMORY.md` (and linked sprint files).
- Today's sprint memory: `sprint-2026-05-11-cleanup-and-bug-hunt.md` (in same dir).
- Handoff docs go in `~/Ease-Dashboard/docs/handoffs/<date>-<topic>-handoff.md` (this file). Past handoffs are committed to the repo (see PR #213 as a template).

### Chloe's preferences
- Fix and ship fast; verify on live.
- Enterprise execution; no nitpicking.
- Uses Chrome extension for live verification (you have access via `mcp__Claude_in_Chrome__*` tools).
- Email: `tpfund@easeca.com` (and works with Tim on this repo).
- When she says "Whatever you think is best" — **decide and ship**, don't loop back for more approval. She trusts engineering judgment.

---

## Final state checklist for the next agent

- ✅ main = `a71633d7` (#236)
- ✅ All 7 PRs of this session merged, deployed, and live-verified
- ✅ Local working tree on main, up to date with origin
- ✅ All local branches from this session deleted (via `--delete-branch` + `git remote prune origin`)
- ✅ Memory file written: `sprint-2026-05-11-cleanup-and-bug-hunt.md`
- ✅ `MEMORY.md` index updated with this sprint
- ✅ Handoff doc (this file) written to `docs/handoffs/2026-05-11-cleanup-and-bug-hunt-handoff.md`
- 🟡 The handoff doc is **untracked** — commit it as a small docs PR if desired (template: PR #213 for the May 5 hydration handoff).
- 🟡 No open PRs from Chloe at session end (all merged).

You're picking up a clean repo. Hit the ground running on the Prisma investigation or the `clerk_org_id` design call — those are the highest-leverage items remaining.
