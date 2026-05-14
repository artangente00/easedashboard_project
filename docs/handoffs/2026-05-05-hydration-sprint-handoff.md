# 2026-05-05 — Hydration Sprint Handoff

Same-day follow-up to the [pickup-execution sprint](2026-05-05-pickup-execution-handoff.md) that flagged React #418/#423 hydration errors as the top investigation item. **Closed to zero on prod.** This handoff replaces the previous one's "pickup queue item #1" — the rest of that queue is unchanged.

---

## TL;DR

- **3 PRs shipped, all merged, all deployed.** Final main: `f8997866`.
- **Hydration errors zeroed** on `/dashboard` (27+ → 0) and `/clients/new` (67+ → 0). Verified live on `easecompliance.ai`.
- **Real root cause:** `<Suspense fallback={null}>` around a `useSearchParams()` consumer on dynamic (cookie-gated) routes. The Suspense bailout pattern is for static rendering — on dynamic pages it produces structural hydration mismatches instead of clean handoffs.
- **Two of the three fixes were also real bugs** but weren't the multiplier: `Avatar.tsx` `Date.now()` cache-buster, `NewClientOnboardingWizard` localStorage in `useState` initializer, `ComplianceCalendar` top-level `new Date()`. Worth keeping all three.
- **The middle PR (#211) had no measurable error-count impact** but kept for hygiene — it eliminated a real `localStorage`-in-`useState` anti-pattern in `Layout.tsx` that had been a half-finished mitigation by a previous author (`isMounted` was declared but never read).

---

## What shipped

| # | Type | Title | Squash on main | Error count delta |
|---|---|---|---|---|
| [#210](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/210) | fix(hydration) | non-deterministic render in shell, calendar, wizard | `d6995aeb` | dashboard 27+ → 9, /clients/new 67+ → 10 |
| [#211](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/211) | fix(hydration) | seed sidebar collapse deterministically, apply localStorage in `useLayoutEffect` | `e4b527c0` | no measurable change (the real multiplier was elsewhere) |
| [#212](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/212) | fix(hydration) | drop `<Suspense fallback={null}>` around `SidebarNavigation` | `f8997866` | **9/10 → 0 on both pages** |

All three were authored as `Chloe Brown <chloebrown@Chloes-Mac-mini.local>` from local git config (Tim is the canonical PR author for this session per memory; cosmetic but worth noting).

---

## ⭐ The real root cause + the diagnostic that found it

`SidebarNavigation` transitively calls `useSearchParams()` to highlight the active tab on `/clients/{id}?tab=services`-style routes. In Next.js 14 App Router, `useSearchParams()` defers any client component using it to the closest `<Suspense>` boundary during SSR — that's the "static rendering bailout" pattern.

`Layout.tsx` had `<Suspense fallback={null}>` wrapping `SidebarNavigation`. So:
- **SSR:** Suspense rendered the fallback → empty `<nav>` in HTML
- **Client:** `useSearchParams()` resolved synchronously, `SidebarNavigation` rendered 19 nav items
- **Hydration:** React tried to reconcile empty SSR HTML against populated React tree → 8× #418 + 1× #423 recovery

The Suspense was unnecessary. Every authenticated route in this app is dynamic (cookie-gated by middleware), so `useSearchParams()` resolves synchronously during SSR — no bailout needed. Removing the Suspense wrapper fixed it.

### Diagnostic that nailed it

Prod minified errors hide the offending component. The classic "spawn a Sub-Agent for each suspect file" approach got us to ~85% reduction but missed the real multiplier (Suspense+useSearchParams). What worked:

```js
// Capture SSR HTML from the authenticated browser session
const ssrHtml = await fetch('/dashboard', { cache: 'no-store' }).then(r => r.text())
const ssrDoc = new DOMParser().parseFromString(ssrHtml, 'text/html')

// Diff structural counts against post-hydration DOM
const ssrAside = ssrDoc.querySelector('aside')
const domAside = document.querySelector('aside')

// Pre-fix delta:
//   ssrAside.outerHTML.length:  2021 bytes
//   domAside.outerHTML.length:  22063 bytes
//   ssrAside <nav>.children:    0
//   domAside <nav>.children:    19
// → Single structural delta = single root cause
```

This works through the Chrome MCP (the user is logged in, fetch carries the cookie, server returns the actual SSR'd HTML). Use this approach FIRST next time prod hydration errors are minified.

---

## Other patterns to watch for

These are the "smaller" hydration anti-patterns that #210 caught — useful to know for future code review:

1. **`Date.now()` / `new Date()` in render** — cache-busters, ID generators, default state. Always derive in `useEffect` post-mount. Caught in `Avatar.tsx` (URL cache-buster) and `ComplianceCalendar.tsx` (top-level `new Date()` feeding `useState` initializers).
2. **`localStorage.getItem` in `useState` initializer** — server returns the default, client returns the saved value. Move to `useEffect` (state-only) or `useLayoutEffect` (no flash). Caught in `NewClientOnboardingWizard.tsx` (draft restore IIFE) and `Layout.tsx` (sidebar collapse state).
3. **`<Suspense fallback={null}>` around `useSearchParams()` consumers on dynamic pages** — produces structural mismatches. Drop the Suspense; on dynamic routes `useSearchParams()` resolves synchronously during SSR. The bailout pattern is only needed for statically-rendered pages.

---

## Pickup queue (carried forward from previous handoff)

Item #1 (hydration) is **DONE**. Everything else stays as-is from [the prior handoff](2026-05-05-pickup-execution-handoff.md#pickup-queue-for-the-next-agent):

### 1. ~~Hydration error investigation~~ ✓ Done — see this handoff

### 2. Other N+1 hits I deliberately deferred (low impact)
- [`elite_ra_additional.py:339`](../../backend/app/api/v1/endpoints/elite_ra_additional.py) — `create_service_order` with branching helper calls
- [`contracts.py:177`](../../backend/app/api/v1/endpoints/contracts.py) — sequential `lo_band_pricing` lookup

### 3. Cleanup: drop dead `allClients` prop on `CrossClient*` (1-line)
`CCCCrossClientRegisteredAgents` and `CCCCrossClientDBAs` accept an unused `allClients` prop, preserved during extraction in #208 for byte-equivalence. Drop the prop, drop the parent's pass-through.

### 4. CCCView Phase 4 — final 6 LOC under target (optional)
Extract `AlertsPanel` and KPI cards from `CCCView.tsx`. Tighter coupling to parent state — not pure-extraction. Lands the parent under 500 LOC.

### 5. Real-data verification of perf PRs (when staging is available)
PR #201/#202/#203 batched paths only fire on writes that need real backend triggers. List in the previous handoff.

### 6. Non-admin verification of PR #199's gate
Need a non-admin team-tier account to confirm `DELETE /api/clients/{id}/people/{pid}` returns 403.

### 7. Tim-blocked decisions
- **F-020** — NMLS Status backfill (data fix or admin UI)
- **F-023** — Passwords tab security audit (Tim's encryption + role-gate decision)
- **"Audit Admin"** route name (confirm with Tim what was meant)

### 8. Bundle audit — heavy library variants
`@headlessui/react` and `@radix-ui/*` may be importing eager heavy variants. Run `@next/bundle-analyzer`.

---

## Patterns established / proven this session

### Capturing SSR HTML from the authenticated browser session
The `fetch('/dashboard')` from inside the browser via the Chrome MCP carries the cookie automatically. Server returns the actual SSR'd HTML. Pair with `DOMParser().parseFromString(...)` and structural-diff against the live DOM. This is the **first move** for any unexplained hydration error in prod.

### `useLayoutEffect` for "snap to localStorage state, no flash"
Pattern in `Layout.tsx` after #211:
```tsx
const [isCollapsed, setIsCollapsed] = useState<boolean>(false)  // deterministic seed

useLayoutEffect(() => {
  try {
    const saved = window.localStorage.getItem('sidebarCollapsed')
    if (saved === 'true') {
      setIsCollapsed(true)
    }
  } catch { /* fall back to default */ }
}, [])
```
Server and first client paint both render the default; `useLayoutEffect` runs synchronously after DOM commit but before browser paint, so the user perceives the saved state from the first frame. No expanded → collapsed flash.

### Deterministic seed + post-mount snap (`ComplianceCalendar.tsx` from #210)
For state that depends on `new Date()`:
```tsx
const [currentYear, setCurrentYear] = useState(2024)  // deterministic seed
const [mounted, setMounted] = useState(false)

useEffect(() => {
  const today = new Date()
  setCurrentYear(today.getFullYear())
  setMounted(true)
}, [])

if (!mounted) return <LoadingShell />
```
Brief "Loading…" shell instead of a calendar grid flash. Cleaner UX and TypeScript stays happy (state types remain non-null).

---

## Landmines (none new this sprint)

The prior handoff's two landmines (`--delete-branch` cascade-close on stacked PRs, `migration-validate` runner-pool flake) didn't fire this sprint. All three PRs were independent of each other (each targeted main directly), and `migration-validate` passed cleanly on all three.

---

## Files touched

- [`web-app/components/Avatar.tsx`](../../web-app/components/Avatar.tsx) — dropped `Date.now()` cache-buster (#210)
- [`web-app/components/onboarding/NewClientOnboardingWizard.tsx`](../../web-app/components/onboarding/NewClientOnboardingWizard.tsx) — moved `localStorage` IIFE into `useEffect` (#210)
- [`web-app/components/calendar/ComplianceCalendar.tsx`](../../web-app/components/calendar/ComplianceCalendar.tsx) — deterministic seeds + `mounted` gate (#210)
- [`web-app/components/Layout.tsx`](../../web-app/components/Layout.tsx) — `localStorage` in `useLayoutEffect` (#211); dropped `<Suspense>` around `SidebarNavigation` and unused `Suspense` import (#212)

---

## Key context for the next agent

1. **Hydration is closed.** Don't chase it. If new hydration errors appear in the future, first move is the `fetch('/dashboard')`-from-browser-session diagnostic above.

2. **The pickup queue is now genuinely all greenlit-but-deferred items.** Pick whichever has the most leverage.

3. **`useSearchParams()` + `<Suspense>` in this codebase is now suspect.** Other places using this pattern: search the codebase for `useSearchParams` and check whether each consumer is wrapped in Suspense. On dynamic routes, the Suspense is unnecessary and can be dropped. (Quick `grep -rn 'useSearchParams' web-app/components web-app/app | grep -v node_modules` to find them.)

4. **Memory snapshot** at `~/.claude/projects/-Users-chloebrown-Desktop-EASE-Dashboard-v2/memory/sprint-2026-05-05-hydration.md` captures the same content from this agent's perspective, including the SSR-diff JS snippet.

5. **Final main: `f8997866`.** Spin up the new agent with `git pull && cat docs/handoffs/2026-05-05-hydration-sprint-handoff.md`.
