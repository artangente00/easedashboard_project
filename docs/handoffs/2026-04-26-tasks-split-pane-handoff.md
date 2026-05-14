# Handoff: Tasks Split-Pane UI + Workflow Fields Persistence

**Owner:** Whoever picks this up next.
**Date:** 2026-04-26
**Branch state:** `main` is at `5fdbbd20` (PR #143 merged). 0 PRs open.
**Live:** All recent work is deployed and validated. App is healthy.

This handoff covers the next planned chunk of Tasks UX work. The session that produced it shipped PRs #136 through #143 — see [the prior handoff](2026-04-26-session-handoff.md) for that earlier session. This handoff is about what's left.

---

## Read these in order

1. **This file** — what's planned, why, and the implementation playbook
2. [The earlier session handoff](2026-04-26-session-handoff.md) — onboarding rebuild + auth fix that landed this morning
3. [PR #143](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/143) — most recent merge; touches the same files you'll touch
4. The existing components you'll reuse: `web-app/app/tasks/components/TaskDetailDrawer.tsx`, `TaskComments.tsx`, `TaskAttachments.tsx`, `AddEditTaskModal.tsx`

---

## TL;DR

Build a **split-pane Tasks UI** (Linear-style: list on left, detail on right, both visible) used in two places:

- **Global Tasks** (`/tasks` — left sidebar nav) — cross-client queue view
- **Per-client Tasks tab** (`/clients/{id}?tab=tasks`) — single-client view

One shared component, parameterized by `scope: 'global' | 'client'`. Replaces the current "click → side drawer" pattern that Chloe asked be undone.

Plus: there's a real backend schema gap on tasks (~15 workflow fields silently dropped). Tackle in same chunk or a follow-up — your call.

---

## Today's session (PRs #136–#143) — what already shipped

You're walking into a clean prod state. Five rounds of work merged today:

| PR | What |
|---|---|
| [#136](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/136) | Big feature pass: Training KPIs fix, Tasks save bug, Tasks → modal, Legacy onboarding mode, Company Profile UI restyle, Profile Extras (Branding/DBAs/Contacts/Teams CRUD), favicon upload |
| [#137](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/137) | Hotfix: `b.branch_name` → `b.name` in profile-extras teams JOIN |
| [#138](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/138) | Company Profile completeness: Identity card missing fields (NMLS Status / County / Date of Formation / Fiscal Year M+D), selects, EIN/NMLS editable, single Save Changes, Branches CRUD, DBA Teams + Corporate Teams cards |
| [#139](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/139) | Hotfix: `_DemoUser.id` audit-log crash + branches `status`→`is_active` + GET /profile-branches |
| [#140](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/140) | Tasks Service Order dropdown + Ticket Service dropdown use full `allServicesList` (30 entries); SupportCenter "+ New Ticket" opens as modal |
| [#141](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/141) | Backend: global `GET/PATCH/DELETE /tasks/{id}` (didn't exist before — task detail page 404'd) |
| [#142](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/142) | Frontend: `/api/tasks/[id]` proxy normalizes snake_case → camelCase + Comments/Attachments handle `paginated_response` shape |
| [#143](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/143) | Detail page polish: backend GET JOINs clients/projects (no more "Unknown Client"), 2-col layout w/ Comments + Attachments sidebar, TasksView (per-client) opens TaskDetailDrawer |

**The drawer in #143 is what Chloe wants undone.** She wants split-pane instead. She specifically said the per-client Tasks tab should NOT route away to `/tasks/{id}` (so don't go back to that), and she also doesn't want the drawer overlay. Split-pane is the agreed direction.

---

## The vision: split-pane Tasks UI

Reference: Linear, Notion Tasks, Apple Mail, Gmail. Two-pane layout where the list and the detail are both visible at all times.

### Layout

```
┌──────────────────────────────────────────────────────────────────┐
│ Tasks                            + Add Task   Filters            │
├──────────────────────┬───────────────────────────────────────────┤
│ ☐ Test 2  Medium  ●  │  Test 2                            [X]   │
│ ☐ Test    Low     ●  │  Ease Mortgage  · MLO License Order      │
│ ☐ MLO Renew          │  ┌────────────────┐ ┌─────────────────┐  │
│ ☐ Q1 Audit           │  │ Status         │ │ Comments        │  │
│ ☐ I-9 Review         │  │ Due / Assignee │ │ ──────────────  │  │
│                      │  │ Details        │ │ Tim: ...        │  │
│ ↑ ↓ to navigate      │  │ Related Tickets│ │ ┌──────────┐    │  │
│                      │  └────────────────┘ │ │ Reply    │    │  │
│                      │                     │ └──────────┘    │  │
│                      │                     │ Attachments     │  │
│                      │                     │ + Drag/drop     │  │
│                      │                     └─────────────────┘  │
└──────────────────────┴───────────────────────────────────────────┘
   ~33% width                 ~67% width
```

### Two contexts, one component

**Global** (`/tasks`): list shows Client column, filter dropdown for client / status / assignee
**Per-client** (`/clients/{id}?tab=tasks`): list hides Client column (all same client), uses existing tab chips (My / Due Today / Overdue / All Open / Completed / Trash) as the filter strip on the left

### Behavior

- Click row → right pane swaps detail (no overlay, no nav)
- URL sync: `?taskId={id}` — refreshable, shareable
- Selected row highlighted in list
- Empty state when nothing selected: "Select a task to view details" or stats summary
- Click client name in detail header → navigates to `/clients/{id}?tab=tasks&taskId={same}` (preserves selection across the context switch)

### Keyboard shortcuts (the killer feature for compliance triage)

- `j` / `↓` — next task
- `k` / `↑` — previous task
- `e` — mark as done
- `c` — focus comment box
- `Esc` — clear selection (collapse to list-only)
- `Cmd/Ctrl+K` — command palette (already exists?)

This is what makes split-pane shine for queue work. Compliance staff process 10-30 tasks per session; saving a click each adds up.

### Responsive

- ≥1400px: both panes visible, default ratio
- 1024-1400px: list narrower, detail wider
- <1024px: collapse to single-pane (like the current drawer pattern, but full-width)
- Mobile: pure single-pane navigation

### Resizable divider

Drag the vertical divider between panes. Save ratio to localStorage so it persists per-user.

### Bulk actions (nice-to-have v2)

- Cmd/Ctrl+click multi-select rows
- Bulk action bar appears on selection: Mark Done, Reassign, Change Status, Delete
- Detail pane shows "5 tasks selected" summary

### Inline status changes from list

- Status chip in list row is itself a clickable dropdown
- Priority badge is a quick-set
- Drag-to-reorder for priority? (think hard — usually not worth it)

### "Mark as Done" feedback flow

Compliance staff love this:
1. Click "Mark as Done" in detail pane
2. Task fades in list, gets struck through
3. Animates out
4. Auto-selects next task in list
5. Done-bulk-then-next is a real workflow

---

## Why split-pane, not the alternatives

I had a long discussion with Chloe about the trade-offs. For context:

- **Drawer** (overlay from right) — what she had after #143 — she explicitly said no
- **Inline replacement** (replace list with detail, Back button) — simpler but loses list context
- **Full-page nav** (`/tasks/{id}`) — broken on per-client tab; loses client profile context
- **Split-pane** — Linear-style; she agreed this is the gold standard

The reason it fits THIS app: EASE has queue-based work. Compliance officers triage 10-30 tasks per session. They need to see the queue and the work-on-one-thing pane simultaneously. Drawer cramps the work; nav loses the queue.

---

## Implementation plan

### Files to touch

**New components:**

```
web-app/components/tasks/
  TasksSplitPane.tsx            — the main container
  TasksSplitPaneList.tsx        — left list (re-uses table from existing TasksView/TasksPageClient)
  TasksSplitPaneDetail.tsx      — right detail (extracted from TaskDetailClient.tsx)
  TasksSplitPaneEmpty.tsx       — empty state when nothing selected
  useTasksSplitPaneKeyboard.ts  — j/k/e/c/Esc shortcut hook
  useResizableDivider.ts        — drag divider, persist ratio in localStorage
```

**Touch existing:**

```
web-app/app/tasks/page.tsx              — render <TasksSplitPane scope="global" />
web-app/app/tasks/TasksPageClient.tsx   — DELETE or refactor; functionality moves into split-pane
web-app/components/client/TasksView.tsx — render <TasksSplitPane scope="client" clientId={id} />
                                          (remove the TaskDetailDrawer wiring from #143)
web-app/app/tasks/[id]/page.tsx         — redirect to /tasks?taskId={id}
web-app/app/tasks/[id]/TaskDetailClient.tsx — keep for direct-link case
                                              (could route to /tasks?taskId={id} instead)
```

**Reuse as-is:**

```
web-app/app/tasks/components/TaskComments.tsx       — already paginated-shape-safe (#142)
web-app/app/tasks/components/TaskAttachments.tsx    — already paginated-shape-safe (#142)
web-app/app/tasks/components/TaskDetailDrawer.tsx   — keep around for now;
                                                      may delete later if nothing uses it
web-app/app/tasks/components/AddEditTaskModal.tsx   — for + Add Task
web-app/app/tasks/components/AddEditTaskPage.tsx    — for /tasks/{id}/edit (full edit page still works)
web-app/components/tickets/RelatedTicketsCard.tsx   — render in detail pane
```

### Backend — already in place

- `GET /api/v1/tasks/{id}` — returns task with `client_name` + `project_name` (PR #143)
- `GET /api/v1/tasks` — global list
- `GET /api/v1/clients/{id}/tasks` — client-scoped list
- `PATCH/DELETE /tasks/{id}` — global mutations work (PR #141)
- `POST /api/tasks` — create (proxies to `/clients/{id}/tasks`) — works
- `/api/tasks/[id]` proxy normalizes camelCase

You don't need to add any backend routes for the split-pane work. All the data plumbing is there.

### Component contract (proposed)

```tsx
// TasksSplitPane.tsx
interface Props {
  scope: 'global' | 'client'
  clientId?: string  // required when scope='client'
  // tabs / filter chips for the per-client view (My / Due Today / Overdue / etc.)
  initialFilter?: TabType
}

// URL state
// /tasks?taskId={id}&status=open&assignee=me
// /clients/{id}?tab=tasks&taskId={id}

// Internal state
const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
  searchParams.get('taskId')
)
const [tasks, setTasks] = useState<Task[]>([])
const [selectedTask, setSelectedTask] = useState<Task | null>(null)

// Sync URL → state
useEffect(() => {
  const taskId = searchParams.get('taskId')
  setSelectedTaskId(taskId)
}, [searchParams])

// Sync state → URL (replace, not push, so back button doesn't pile up)
const handleSelect = (task: Task) => {
  setSelectedTaskId(task.id)
  const newParams = new URLSearchParams(searchParams)
  newParams.set('taskId', task.id)
  router.replace(`${pathname}?${newParams.toString()}`, { scroll: false })
}

// Fetch detail (with full data including client_name + recent comments/attachments)
useEffect(() => {
  if (!selectedTaskId) return
  fetch(`/api/tasks/${selectedTaskId}`)
    .then(r => r.json())
    .then(setSelectedTask)
}, [selectedTaskId])
```

### Keyboard hook

```tsx
// useTasksSplitPaneKeyboard.ts
useEffect(() => {
  const onKey = (e: KeyboardEvent) => {
    // Don't fire if user is typing in an input
    if (e.target instanceof HTMLInputElement) return
    if (e.target instanceof HTMLTextAreaElement) return
    if ((e.target as HTMLElement)?.contentEditable === 'true') return

    switch (e.key) {
      case 'j':
      case 'ArrowDown':
        selectNext()
        break
      case 'k':
      case 'ArrowUp':
        selectPrev()
        break
      case 'e':
        markDone(selectedTaskId)
        break
      case 'c':
        focusCommentBox()
        break
      case 'Escape':
        clearSelection()
        break
    }
  }
  window.addEventListener('keydown', onKey)
  return () => window.removeEventListener('keydown', onKey)
}, [tasks, selectedTaskId])
```

### Resizable divider

```tsx
// useResizableDivider.ts
const STORAGE_KEY = 'tasks-split-pane-ratio'
const [ratio, setRatio] = useState(() => {
  if (typeof window === 'undefined') return 0.33
  return Number(localStorage.getItem(STORAGE_KEY)) || 0.33
})

const onMouseDown = (e: React.MouseEvent) => {
  const startX = e.clientX
  const startRatio = ratio
  const containerWidth = e.currentTarget.parentElement!.offsetWidth

  const onMove = (e: MouseEvent) => {
    const delta = (e.clientX - startX) / containerWidth
    const newRatio = Math.max(0.2, Math.min(0.6, startRatio + delta))
    setRatio(newRatio)
  }

  const onUp = () => {
    localStorage.setItem(STORAGE_KEY, String(ratio))
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
  }

  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
}
```

---

## Specific things to be aware of

### 1. The `clientName` problem in the drawer (a #143 leftover)

Chloe noticed the drawer showed "Unknown Client". The list array doesn't include `client_name` — only the detail GET does. When you select a task in split-pane, do **two** things:

1. Show the row data immediately (status, priority, name) so the right pane isn't blank
2. Fire `GET /api/tasks/{id}` to fetch the full detail with `client_name`

Race-condition note: if the user clicks task A then quickly clicks task B, cancel the first fetch (or use AbortController) so you don't render task A's response after task B is selected.

### 2. URL replace vs push

Use `router.replace()` not `router.push()` when selection changes. Otherwise back button piles up "I clicked task A then B then C" navigations and is unusable.

### 3. The `/tasks/[id]` standalone page

Keep `/tasks/[id]/page.tsx` working as-is for direct-link sharing (Slack, email links). But consider redirecting to `/tasks?taskId={id}` for consistency. Up to you — both are fine.

### 4. Per-client filters (My / Due Today / Overdue / All Open / Completed / Trash)

These currently exist as tab buttons on TasksView. In split-pane, move them to be a left filter strip in the list pane:

```
┌──── List ────────────┐
│ Filters              │
│ ─ My Tasks       (3) │
│ ─ Due Today      (1) │
│ ─ Overdue        (5) │
│ ─ All Open ◀──  (12) │
│ ─ Completed     (43) │
│ ─ Trash          (2) │
│ ───────────────      │
│ Search...            │
│ ─────────────────    │
│ ☐ Task 1             │
│ ☐ Task 2             │
└──────────────────────┘
```

Or: keep them as horizontal chips above the search bar, like Gmail's labels. Either works; pick what feels cleaner with the column count.

### 5. The "View in Client Profile" cross-link

When in global Tasks view and a task is selected, the detail header should let you click the client name to jump to that client's profile (with the same task selected). This is the #1 navigation flow that makes split-pane feel cohesive.

```tsx
<button
  onClick={() => router.push(`/clients/${task.clientId}?tab=tasks&taskId=${task.id}`)}
  className="text-blue-600 hover:underline"
>
  {task.clientName}
</button>
```

### 6. Workflow fields gap (separate but in the neighborhood)

The AddEditTaskModal collects these fields that the backend silently drops:

- `requestedBy` (varchar)
- `category` (enum: LICENSING / AUDIT / POLICIES / EXAM / INTERNAL_OPS / COMPLIANCE / TRAINING / MARKETING / HR / OTHER)
- `tags` (array of strings)
- `clientImpact` (LOW / MEDIUM / HIGH)
- `estimatedEffort` (QUICK / SHORT / MEDIUM / LONG / EXTENDED)
- `requiresReview` (boolean)
- `reviewerId` (UUID)
- `waitingOn` (NONE / CLIENT / REGULATOR / VENDOR / INTERNAL)
- `waitingSince` (date)
- `nextStep` (text)
- `outcome` (text)
- `resolutionLink` (url)
- `blockedReason` (text)
- `isBlocked` (boolean)
- `reminderAt` (date)

The `tasks` table (per `backend/migrations/baseline.sql:` search for `CREATE TABLE public.tasks`) doesn't have these columns. They're collected by the form, sent in the POST/PATCH payload, and silently stripped by Pydantic's `TaskCreate`/`TaskUpdate` schemas because they're not declared.

**Two options:**

(A) Add a migration that creates these columns on `tasks`, then add them to `TaskCreate` / `TaskUpdate` / `TaskResponse` schemas. Render them on the detail page in a "Workflow Information" section (the AddEditTaskModal already has UI for them).

(B) Drop those fields from the AddEditTaskModal until there's a real persistence layer. Keeps the form honest.

Chloe likely wants (A) since she explicitly asked to see those fields on the detail page in this session. Plan: a migration adding ~15 nullable columns + a schema update. ~2 hours of work, mostly mechanical.

If you do (A), make sure:
- Migration is reversible (`op.add_column` / `op.drop_column`)
- New columns are `NULL`-able with no default (don't backfill — historical tasks just have NULL)
- Pydantic `TaskCreate` / `TaskUpdate` accept the new fields as Optional
- The frontend already sends them; you just need backend to stop discarding

### 7. Tasks INSERT signature (already known from #136)

The current `POST /clients/{id}/tasks` endpoint uses dynamic SQL: it builds `INSERT INTO tasks (id, {dump.keys}, ...)` from `data.model_dump(exclude_unset=True)`. So once you add fields to the Pydantic schema, they automatically flow through to the INSERT. No endpoint change needed beyond schema.

### 8. The audit-log `_DemoUser.id` pattern

Service-key auth returns a `_DemoUser` synthetic principal that has `.sub` (UUID) but NOT `.id`. Multiple endpoints crash if they call `audit_service.log_activity(user_id=current_user.id)`. Fixed in #139 for company-profile, but you may hit it elsewhere. Pattern:

```python
try:
    uid_str = getattr(current_user, "id", None) or getattr(current_user, "sub", None)
    uid = UUID(uid_str) if uid_str else None
    await audit_service.log_activity(db, ..., user_id=uid)
except Exception:
    logger.warning("Audit log failed for ...", exc_info=True)
```

If you're touching the tasks endpoints for the workflow-fields work, consider applying this pattern proactively.

### 9. Deploy reality

`deploy.yml` runs `alembic upgrade head` automatically. Migration 117 (favicon column) ran cleanly today. If you add migration 118 for workflow fields, it'll just run on next merge to main.

`migration-validate` CI check is reliably green now (per the earlier handoff). If it goes red, something real broke — investigate.

### 10. NEXT_PUBLIC_API_BASE caveat

Local dev's Next.js by default points at `https://easecompliance.ai/api/v1` (production). To hit your local FastAPI, add to `web-app/.env.local`:

```
NEXT_PUBLIC_API_BASE=http://localhost:8000/api/v1
```

Otherwise your dev work hits prod backend, which is confusing.

---

## Testing checklist

Before merging:

- [ ] Click any task in `/tasks` (global) → right pane shows detail without page navigation
- [ ] Click any task in `/clients/{id}?tab=tasks` → same UX, no Client column in list
- [ ] URL updates with `?taskId=...` on selection; refresh keeps the selection
- [ ] `j` / `k` navigate to next / prev task
- [ ] `e` marks the selected task done; auto-selects next
- [ ] `c` focuses the comment box
- [ ] `Esc` clears selection (right pane shows empty state)
- [ ] In global view, clicking the client name in detail header navigates to `/clients/{id}?tab=tasks&taskId={same}` — same task still selected
- [ ] Filter chips (My / Due Today / Overdue / All Open / Completed / Trash) work
- [ ] Search filters the list in real-time
- [ ] Resizable divider works; refresh keeps the ratio
- [ ] On narrow viewport (<1024px), list and detail collapse to single-pane (clicking a task slides over)
- [ ] Direct link `/tasks?taskId={X}` opens with task X selected
- [ ] Direct link `/tasks/{X}` (the old route) still works (or redirects)
- [ ] Mark as Done flow: task animates out of list, next selected automatically
- [ ] No regressions in `+ Add Task` modal (already works, don't touch unless needed)
- [ ] No regressions in `/tasks/{X}/edit` page (still routes to AddEditTaskPage)
- [ ] Comments + Attachments still work in the detail pane
- [ ] Related Tickets card still appears in detail
- [ ] Audit log isn't broken on PATCH (the `_DemoUser.id` issue)
- [ ] All existing E2E tests pass (`pytest`, `migration-validate`)

---

## Where to start (suggested order)

1. **Build a static `TasksSplitPane` skeleton** rendering hard-coded "Hello list" / "Hello detail" panels with the resizable divider. Get the layout primitives right first. ~30 min.

2. **Wire the list** to `GET /api/tasks` (global) or `GET /api/clients/{id}/tasks` (client). Re-use the row JSX from `TasksPageClient.tsx` / `TasksView.tsx` as much as possible. Add the empty state. ~1 hour.

3. **Wire selection + URL sync.** Click a row → URL gets `?taskId=X`, right pane swaps. ~30 min.

4. **Wire the detail pane** by extracting most of `TaskDetailClient.tsx`'s render (the part inside the 2-col grid added in #143) into `TasksSplitPaneDetail.tsx`. Pass the task as a prop, fetch fresh on `selectedTaskId` change. ~1 hour.

5. **Mount in both contexts:** `app/tasks/page.tsx` (global) and `components/client/TasksView.tsx` (client). Replace the existing TaskDetailDrawer/list logic. ~1 hour.

6. **Keyboard shortcuts.** ~45 min.

7. **Mark Done animation + auto-select-next.** ~30 min.

8. **Responsive collapse.** ~30 min.

9. **Polish: empty states, transitions, focus management.** ~1 hour.

10. **(Optional) workflow-fields migration + schema** if you're tackling that in the same chunk.

Total: ~6-8 hours for a solid v1; +2-3 hours for the workflow fields persistence work.

---

## Files cheat-sheet

| Path | Purpose | Status |
|---|---|---|
| `web-app/app/tasks/page.tsx` | Global Tasks page entry | Currently renders `TasksPageClient`. Switch to `<TasksSplitPane scope="global" />` |
| `web-app/app/tasks/TasksPageClient.tsx` | 1400-line monolith with list + filters + drawer | Source of reusable list logic; refactor not delete |
| `web-app/app/tasks/[id]/page.tsx` | Direct-link task page | Keep, optionally redirect to `/tasks?taskId={id}` |
| `web-app/app/tasks/[id]/TaskDetailClient.tsx` | Full-page detail (post-#143 has 2-col layout) | Extract render into `TasksSplitPaneDetail` |
| `web-app/app/tasks/components/TaskDetailDrawer.tsx` | Side drawer (used by global page) | Will become unused after this work; can delete or leave |
| `web-app/app/tasks/components/AddEditTaskModal.tsx` | + Add Task modal | Keep as-is; trigger from split-pane header |
| `web-app/app/tasks/components/AddEditTaskPage.tsx` | Full-page edit (`/tasks/{id}/edit`) | Keep as-is |
| `web-app/app/tasks/components/TaskComments.tsx` | Comments component | Reuse, paginated-shape-safe |
| `web-app/app/tasks/components/TaskAttachments.tsx` | Attachments component | Reuse, paginated-shape-safe |
| `web-app/components/client/TasksView.tsx` | Per-client Tasks tab | Replace logic with `<TasksSplitPane scope="client" clientId={id} />` |
| `web-app/components/tickets/RelatedTicketsCard.tsx` | Related tickets in detail | Reuse |
| `backend/app/api/v1/endpoints/tasks.py` | Backend tasks routes | All needed routes already exist |
| `backend/app/schemas/task.py` | TaskCreate / TaskUpdate / TaskResponse | Touch only if doing workflow-fields work |
| `backend/migrations/versions/` | Migrations | Add 118 if doing workflow fields |

---

## What this is NOT

- **Not a redesign of the Add Task modal.** That's already wired and works.
- **Not a backend rewrite.** All data is already exposed.
- **Not changing how tickets work.** Different domain, leave it alone.
- **Not changing the global task stats / KPI cards.** Those still display above the list (or at top of split-pane).

---

## Risk register

| Risk | Mitigation |
|---|---|
| URL state sync feels janky (back button piles up) | Use `router.replace()`, not `push()` |
| Race condition on rapid task selection | AbortController on the detail fetch |
| Keyboard shortcuts fire while typing in inputs | Check `event.target` is not input/textarea/contentEditable before handling |
| Detail pane fetch on every selection is slow | Use SWR or react-query, or cache in local state map |
| Mobile UX feels clunky in split-pane | Collapse to single-pane below 1024px breakpoint |
| Existing 1400-line TasksPageClient has subtle features (saved views, board view, batch actions) | Preserve them — refactor in place rather than rewriting from scratch |

The TasksPageClient has **saved views** functionality (per `app/tasks/components/AddEditTaskModal.tsx` not having it but `TasksPageClient.tsx` does). Don't lose those when refactoring. Search for `savedView` / `saved-views` and make sure it still works in the split-pane wrapper.

---

## Out-of-scope but worth flagging

- **Bulk multi-select with bulk actions** (Cmd+click, bulk Mark Done, bulk Reassign) — would be a v2 feature
- **Drag-to-reorder priority** — usually not worth it for compliance work
- **Subtasks UI** in the detail pane — `TaskAttachments.tsx` shows there's a subtasks concept somewhere; check if it's wired
- **Saved views as bookmarks** (`/tasks?savedView=overdue-licensing`) — already partially exists in TasksPageClient
- **`@-mention` autocomplete in comments** — TaskComments has it; just don't break it

---

## When you're done

1. Open a PR titled `feat(tasks): split-pane UI for Tasks (global + per-client)`
2. Test plan in the PR body matches the checklist above
3. Tag Chloe (@cbrown) for review or admin-merge per her preference
4. After deploy, validate by clicking a few tasks on prod and trying `j/k` navigation

If anything breaks in prod after deploy, the pattern is: check CloudWatch (`/ecs/ease-dashboard-api` log group, filter by error or your task ID), find the traceback, push a hotfix on a `fix/` branch, admin-merge.

---

## Final thought from the previous agent

The drawer pattern in #143 was a stopgap. Chloe explicitly rejected it; the real answer is split-pane. Building it well will save the EASE team hundreds of clicks per week — compliance work is queue-based and triage-heavy. This is the kind of UX investment that pays back quickly.

Don't over-engineer the v1. Ship the layout + selection + URL sync + keyboard nav first. Bulk actions, drag-reorder, saved views polish — those can come later. Get the core flow feeling fast and then iterate.

Good luck.
