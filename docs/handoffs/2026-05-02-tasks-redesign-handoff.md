# Handoff: Tasks Detail Pane Redesign

**Owner:** Whoever picks this up next.
**Date:** 2026-05-02
**Branch state:** `main` is at `03f08fe6`. 0 PRs open (excluding pre-existing #135).
**Live:** All 15 PRs deployed and verified end-to-end on https://easecompliance.ai.

This handoff covers the Tasks detail-pane redesign (PRs #145–#159) that took the
old "table of tasks → click → side drawer" pattern and rebuilt it as a
research-backed Linear/Notion-style split-pane with inline editing, an activity
feed, and full compliance-tool semantics (required-field gate, audit trail with
before/after diffs, admin moderation).

---

## Read these in order

1. **This file** — what shipped, why, and how the pieces fit
2. [Original split-pane plan](2026-04-26-tasks-split-pane-handoff.md) — what kicked
   this off; "Build a split-pane, undo the drawer" was the starting prompt
3. The current TasksSplitPaneDetail.tsx (1100+ lines) — most of the new UX lives
   there; comments explain non-obvious decisions
4. [PR #149](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/149) —
   activity feed + backend gate + before/after audit logging — the compliance
   differentiator vs light-PM tools

---

## TL;DR

**Old:** Table view → click row → modal/drawer pop-up. ~25 fields silently
dropped on save (no DB columns). No activity log. No moderation.

**New:** Linear-style split-pane (list left, detail right) with everything
inline-editable, an activity feed merging audit + comments with before/after
diffs and actor names, a required-field gate that blocks status→Done without
Outcome + Resolution Link (UI banner + backend 422), and admin comment
moderation. Subtasks / Checklist / Watchers / Attachments all surfaced with
working backend endpoints.

15 PRs total. Net code change: ~+3000 / −800 lines, plus 2 migrations
(118 + 119). Every feature verified on prod via Chrome.

---

## What shipped (PRs #145–#159)

| PR | Title | What it did |
|---|---|---|
| [#145](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/145) | feat(tasks): split-pane UI for Tasks (global + per-client) | Replaced #143's drawer with split-pane container + list + detail components. URL sync via `?taskId=`. Resizable divider, keyboard nav (j/k/e/c/Esc), responsive collapse below 1024px. |
| [#146](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/146) | feat(tasks): full workflow fields + UI polish | Migration 118 adds 25 NULLable workflow columns. Pydantic + proxies forward all 27 fields camel↔snake. Header restyled to Timeline View pattern. Per-client KPI row removed. |
| [#147](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/147) | feat(tasks): inline editing + required-field gate | Title contenteditable. Chip popovers (Status/Priority/Due/Type/Waiting On) replace modals. Required-field gate on status→Done (UI banner + state-machine fix to handle mixed-case data). |
| [#148](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/148) | fix(tasks): green check is a status badge, not a CTA | Per-row Mark Done button replaced with a small ✓ icon shown only when task is complete. Per Option A research finding. |
| [#149](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/149) | feat(tasks): activity feed + backend gate + kbd-through-gate | New `GET /tasks/{id}/activity` merging audit_log + comments. Backend `_enforce_completion_required_fields` defense-in-depth. Audit logging captures old/new values. `e` keyboard shortcut routed through detail pane's `markDone()` ref. |
| [#150](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/150) | fix(tasks): audit log captures actor display name | All `audit_service.log_activity` calls now derive `user_name` from JWT claims (`name` → `given_name family_name` → email local part). Activity feed stops saying "Someone". |
| [#151](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/151) | feat(tasks): always-on Description editor + attachments backend | Description as Notion-style contenteditable with 700ms debounced autosave. Migration 119 creates `task_attachments` table; 3 backend endpoints (GET/POST/DELETE). |
| [#152](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/152) | fix(tasks): client_name on rows + no emojis + Workflow collapsed + tabs | List endpoints LEFT JOIN clients/projects so global view shows client name. Replaced 📅/⏳/👤/⊕ with Lucide icons. Workflow Information collapsed by default. Comments + Activity moved into a tabbed card. |
| [#153](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/153) | fix(tasks): page header uses shared Header component | `/tasks` page now uses the same `<Header>` component as Dashboard / Clients / Client Support. Single horizontal bar with global search + New Client + bell. |
| [#154](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/154) | feat(tasks): subtasks, checklist, watchers + parent/blocked-by links | New SubtasksPanel / ChecklistPanel / WatchersPanel components. Pydantic accepts `parent_task_id` and `depends_on_task_id`. New proxy routes for individual checklist items + watchers. Pill links for parent task + blocked-by. |
| [#155](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/155) | fix(tasks): list endpoints filter by parent_task_id | Both list endpoints now accept `?parent_task_id=` and apply a WHERE clause. SubtasksPanel was previously getting ALL the user's tasks. |
| [#156](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/156) | fix(tasks): comments proxy normalizes snake→camel | `author_name` / `created_at` from FastAPI now mapped to `authorName` / `createdAt` for the TaskComments component. Fixed "Invalid Date" + missing author in the UI. |
| [#157](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/157) | fix(tasks): tab filtering actually filters | Frontend was sending `?tab=` to backend; backend ignored it; tab clicks had no effect. Now filtered client-side in `filteredAndSortedTasks`. |
| [#158](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/158) | fix(tasks): DELETE proxy doesn't 500 on backend's 204 | `NextResponse.json(undefined)` was throwing because the backend DELETE returns 204. Returns `{deleted: true}` now. The task WAS deleting all along — UI was just showing a misleading 500 error. |
| [#159](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/159) | fix(tasks): super-admins can delete any comment | Comments were strictly author-only; no way to moderate. Super_admin can now delete (not edit — author-attributed words shouldn't change). |

---

## Architecture overview

### Split-pane structure (frontend)

```
web-app/components/tasks-split-pane/
├── TasksSplitPane.tsx          ← container; URL sync, kbd hook, divider, responsive collapse
├── TasksSplitPaneList.tsx      ← left pane; row JSX with priority dot / name / client / due
├── TasksSplitPaneDetail.tsx    ← right pane; the big one (~1100 lines)
├── TasksSplitPaneEmpty.tsx     ← empty-state panel with kbd-shortcut hints
├── TasksSplitPaneActivity.tsx  ← activity feed (filter chips, day groups, coalescing)
├── DescriptionEditor.tsx       ← always-on contenteditable with debounced autosave
├── SubtasksPanel.tsx           ← list child tasks (?parent_task_id=), add new, click navigates
├── ChecklistPanel.tsx          ← list/add/toggle/delete checklist items
├── WatchersPanel.tsx           ← list watchers with avatars, watch/unwatch
├── InlineEditPopover.tsx       ← anchored, click-outside, escape-aware popover wrapper
├── inlineEditors.tsx           ← ChipButton + 6 popover types (Select/Date/Text/Textarea/Tags/Boolean)
├── useResizableDivider.ts      ← drag-to-resize hook with localStorage
├── useTasksKeyboard.ts         ← j/k/e/c/Esc handler; uses refs to avoid stale closures
├── types.ts                    ← SplitPaneTask interface
└── index.ts                    ← barrel export
```

The container is presentational — it takes a `tasks: SplitPaneTask[]` array
from a parent (TasksPageClient or TasksView) and owns selection / detail
fetching / keyboard navigation. The two parents keep their toolbars (KPI cards
on global only, Saved Views, Filters, Sort, +Add Task) and pass tasks down.

### Detail pane mental model

- **Header**: title (contenteditable, blur saves) · client/project pills (with cross-link nav for global scope) · type/category chips · email + delete + close icons
- **Top frame chip row 1**: Status, Priority, Due Date, Assignee chips
- **Top frame chip row 2**: Waiting On + Waiting Since (compliance-first promotion) + Type
- **Validation banner**: shows when status→Done blocked
- **Blocked banner**: shows when isBlocked=true
- **Description**: always-on contenteditable, 700ms debounced autosave, "Saving…/Saved" indicator
- **Workflow Information** (collapsed default): grid of 8 chips + 3 long-text fields, each click-to-edit
- **Subtasks** (collapsed default)
- **Checklist** (collapsed default)
- **Watchers** (collapsed default)
- **Related Tickets** (collapsed default)
- **Comments + Activity tabbed card**: defaults to Comments
- **Attachments**
- **Metadata footer**: Created/Updated/Completed timestamps with attribution

### Backend changes (the compliance differentiator)

**Migration 118** (`tasks_workflow_columns.py`) — adds 25 NULLable columns to
`public.tasks`: `task_type, reminder_at, is_blocked, blocked_reason,
is_internal, internal_task_type, service_type, requested_by, category, tags,
client_impact, estimated_effort, requires_review, reviewer_id, reviewer_name,
waiting_since, next_step, outcome, resolution_link, created_by_id,
created_by_name, modified_by_id, modified_by_name, completed_at, assignee_name`.
All NULLable, no defaults.

**Migration 119** (`task_attachments.py`) — creates `public.task_attachments`
metadata table (id, task_id, file_name, file_url, file_size, mime_type,
uploaded_by_id, uploaded_by_name, created_at, deleted_at).

**Pydantic** (`backend/app/schemas/task.py`) — `_TaskWorkflowFields` mixin
composed into `TaskCreate` / `TaskUpdate` / `TaskResponse`. Plus
`parent_task_id` and `depends_on_task_id` on Create/Update.

**State machine** (`tasks.py`) — `validate_task_transition` is now
**case-insensitive**, **alias-aware** (`done`↔`completed`,
`not_started`↔`pending`), and **permissive for unknown current states**
(legacy mixed-case data passes through). Necessary because prod data has
both `'IN_PROGRESS'` and `'completed'` mixed; without this, no transitions
worked.

**Required-field gate** (`_enforce_completion_required_fields`) — backend
rejects PATCH that transitions status to `completed` without Outcome AND
Resolution Link. 422 with a clear detail. UI gate is the primary; this is
defense-in-depth (closes the API-direct path).

**Audit logging** (`_build_audit_details`) — task PATCH endpoints now SELECT
the full pre-update row before the update so the audit `details` payload is
`{"changes": {field: {old, new}}}`. The activity feed renders these as
"Tim — Status: ~~In Progress~~ → Done". Backwards compatible: legacy entries
with the raw patch payload render as a list of changed field names.

**Activity endpoint** (`GET /tasks/{task_id}/activity`) — merges
`audit_log_entries` (entity_type='task') with `task_comments`, normalizes both
to `{id, type, actor: {id, name}, timestamp, details}`, sorts newest-first.

**Comment moderation** — super_admin can delete any comment (`is_super_admin`
check in `delete_comment`). Edits stay author-only.

---

## Files cheat-sheet

| Path | Purpose | Status after this work |
|---|---|---|
| `web-app/components/tasks-split-pane/` | All new components | New, fully wired |
| `web-app/app/tasks/page.tsx` | `/tasks` entry | `<Layout><TasksPageClient/></Layout>` (unchanged) |
| `web-app/app/tasks/TasksPageClient.tsx` | Global toolbar + filters + saved views + KPI cards | Slimmed by ~700 lines; `<Header>` + tab filter + render `<TasksSplitPane scope="global"/>` |
| `web-app/components/client/TasksView.tsx` | Per-client tasks tab | Slimmed; render `<TasksSplitPane scope="client" clientId={id}/>`; tab filter applied; KPI row removed |
| `web-app/app/tasks/[id]/TaskDetailClient.tsx` | Standalone detail page (deep links) | Untouched; still works as fallback |
| `web-app/app/tasks/components/TaskComments.tsx` | Comments list + composer | Updated for super_admin delete |
| `web-app/app/tasks/components/TaskAttachments.tsx` | Attachments component | Untouched; backend now responds (was 404) |
| `web-app/app/tasks/components/AddEditTaskModal.tsx` | + Add Task modal | Untouched; still used for *create* (not edit — editing is inline now) |
| `web-app/app/tasks/components/TaskDetailDrawer.tsx` | Old drawer | Unused; left in tree, can delete in cleanup PR |
| `web-app/app/api/tasks/route.ts` | List + create proxy | Updated with WORKFLOW_FIELDS map; LEFT JOIN normalizers |
| `web-app/app/api/tasks/[id]/route.ts` | Detail proxy | Updated; DELETE returns `{deleted: true}` |
| `web-app/app/api/tasks/[id]/comments/` | Comment proxies | Snake→camel normalization (was bug source) |
| `web-app/app/api/tasks/[id]/checklist/` | Checklist proxies | New per-item PATCH/DELETE route |
| `web-app/app/api/tasks/[id]/watchers/` | Watcher proxies | New per-user DELETE route |
| `web-app/app/api/tasks/[id]/activity/route.ts` | Activity proxy | New |
| `web-app/app/api/tasks/[id]/attachments/route.ts` | Attachment proxies | Snake↔camel normalization; dead prisma stub removed |
| `backend/app/api/v1/endpoints/tasks.py` | Task CRUD + activity + state-machine | Major changes; canonical-form aware; defense-in-depth gate |
| `backend/app/api/v1/endpoints/tasks_v2.py` | Comments + checklist + watchers + attachments | Added attachments endpoints + admin-delete on comments |
| `backend/app/schemas/task.py` | Pydantic | `_TaskWorkflowFields` mixin + parent/depends-on |
| `backend/migrations/versions/118_tasks_workflow_columns.py` | New | 25 NULLable columns |
| `backend/migrations/versions/119_task_attachments.py` | New | Metadata table for attachments |

---

## How the inline editing works (mental model)

1. Every field in the detail pane is a **chip** or a **contenteditable area**.
2. Click → `setOpen(<openKey>)` → `<SelectPopover>` / `<DatePopover>` /
   `<TextPopover>` etc. opens anchored to the chip.
3. Pick value → `onPick` calls `patch({field: value})` → optimistic merge into
   `task` state → `PATCH /api/tasks/{id}` → on success: replace state with
   server response + bump `activityVersion` (refetches activity); on failure:
   revert.
4. URL state stays in sync via `setSelectedTaskIdState` + `history.replaceState`.

**Why `history.replaceState` instead of `router.replace`:** rapid calls from
the keyboard listener get batched/dropped by Next's router, leaving the URL
stale. `history.replaceState` is synchronous and reliable. We don't need
`useSearchParams` reactivity — local state is the source of truth.

**Why refs for the keyboard hook:** the listener is registered with `deps=[]`
so it's added once. To always read fresh state, the hook stores `options` in
a ref (updated on every render) and reads `ref.current` inside the keypress
handler. Avoids the stale-closure bug we hit in #145.

---

## How the activity feed works

`TasksSplitPaneActivity.tsx`:
- Polls `/api/tasks/{id}/activity` on mount and whenever `reloadKey` changes
  (parent bumps it after PATCH or comment events)
- Filter chips: All / Field changes / Comments
- Day-grouping: Today / Yesterday / dated header
- **Coalescing**: same-user same-type entries within 60 seconds collapse into
  one row (Linear pattern; reduces noise from multi-field PATCHes)
- Field changes render as "Tim — Status: ~~In Progress~~ → Done" with
  strikethrough on old value (when `details.changes` map exists; legacy entries
  with the raw patch payload render as a list of field names without diffs)
- Comments render with body + @-mention highlighting + (edited) marker

Audit-log entries WITHOUT before/after (entries from before #149) gracefully
degrade — the activity row says "updated 3 fields" with the field names listed.

---

## Required-field gate (UI + backend)

**UI** (`handleStatusChange` in TasksSplitPaneDetail):
- If next status is `completed`/`done`: check `task.outcome` + `task.resolutionLink`
- If missing: `setValidationError("Cannot mark as Done. Required first: Outcome + Resolution Link.")`, return without PATCH
- Status pill stays at previous value

**Backend** (`_enforce_completion_required_fields` in tasks.py):
- Same check on PATCH; returns 422 if missing
- Catches API-direct calls that bypass UI

**Visual cues**: `<AlertTriangle>` icons next to Outcome and Resolution Link
in Workflow Information when status is `in_progress` (telegraphs what's needed
before the user tries to mark Done).

---

## Open follow-ups (TBD with Chloe)

| Concern | Status |
|---|---|
| **Setting `depends_on_task_id` from UI** | Backend accepts it. UI shows pill + cross-link when set. Picker for choosing a task to depend on isn't built — needs a task search modal. |
| **Trash tab on per-client view** | Currently falls through to All Open. Backend list endpoints don't accept `?include_deleted=true`. ~30-min fix: add the param + bypass the `deleted_at IS NULL` clause when set. |
| **Mid-task creation of subtask context** | SubtasksPanel uses `clientId` from the parent task. If parent is internal-only (`is_internal=true`, no clientId), subtask creation alerts and refuses. The backend requires client_id; if internal-only tasks need subtasks, that's a Pydantic + endpoint change. |
| **Backend 4xx → 500 wrapping** | Many proxies catch `serverApi.post/patch/delete` errors and return 500 to the client even when the backend gave 422. Loses the helpful detail message. UI gate hides this for the common case but it leaks for direct API mistakes. ~1-hr fix: pass through `e.status` + `e.body` in the proxy catches. |
| **Old `TaskDetailDrawer.tsx`** (1256 lines) | No longer mounted anywhere. Safe to delete in a cleanup PR. |
| **Old `lib/task-audit.ts` prisma stub** | Still imported by some legacy files but no-ops (prisma is null). Cleanup PR. |
| **Search bar on `/tasks`** | Functional (debounced 300ms, filters list locally) but the global `<Header>` already has a "Search clients…" — two search boxes side-by-side is slightly confusing. Could move task search into the toolbar row only, or unify. |
| **Saved Views persistence** | Works (POST /api/saved-views); the dropdown shows saved views and apply works. Tested briefly during the redesign but not a primary focus — worth a deeper look if Chloe uses them daily. |

None of these are blockers. The redesign is fully usable.

---

## Lessons learned (write these down so the next agent doesn't re-learn)

1. **Prod has mixed-case status data.** Some rows have `IN_PROGRESS`, others
   `completed`. The state machine HAS to be case-insensitive AND tolerant of
   unknown source states or transitions silently fail with no UI feedback.
   Don't trust enum invariants on legacy data.

2. **Next.js `router.replace` is unreliable when called rapidly from event
   handlers.** Use `window.history.replaceState` for client-side URL sync that
   has to fire on every keypress. `useSearchParams` won't reflect history-API
   changes — that's fine if you treat the URL as a one-way write target and
   keep authoritative state in `useState`.

3. **`NextResponse.json(undefined)` throws.** Backend 204 responses must be
   normalized to a JSON body before NextResponse.json sees them. Tripped us up
   for the task DELETE (#158); same pattern likely lurks in other proxies.

4. **Local Next.js dev points at prod backend by default.** Test PATCHes from
   localhost mutate prod data. Set `NEXT_PUBLIC_API_BASE=http://localhost:8000/api/v1`
   in `web-app/.env.local` if you don't want that.

5. **Synthesized keyboard events fire window listeners but don't always trigger
   React state updates as expected.** When testing keyboard nav in eval, prefer
   real CDP keyboard input or just verify via aria-selected DOM state changes
   rather than expecting URL params to update.

6. **Comments / attachment audit logging has TWO paths.** `audit_service.log_activity`
   (FastAPI side) and `lib/task-audit.ts` `createAuditLog` (Next.js prisma
   stub, no-op). The prisma stub is dead code; if you see imports of it,
   remove them.

7. **Backend dynamic SQL INSERT/UPDATE picks up Pydantic-declared fields
   automatically** via `model_dump(exclude_unset=True)`. So adding a column
   typically only requires: migration + Pydantic field. Endpoint code stays
   the same.

---

## Quick verification recipe

If you make changes and want to confirm nothing's broken, this is the smoke
test that catches the failure modes we hit during the redesign:

```javascript
// Run in DevTools on https://easecompliance.ai/tasks?taskId={any-task-id}

(async () => {
  const id = new URLSearchParams(location.search).get('taskId')

  // 1. Detail data round-trips
  const t = await fetch(`/api/tasks/${id}`).then(r => r.json())
  console.log('Task loaded:', t.name, 'status=', t.status)

  // 2. Activity feed reachable + has actor names
  const a = await fetch(`/api/tasks/${id}/activity`).then(r => r.json())
  const named = (a.items || []).filter(x => x.actor?.name).length
  console.log(`Activity: ${a.items?.length} items, ${named} with actor names`)

  // 3. Subtasks filter works (should be 0 for this task; 36 means filter is broken again)
  const subs = await fetch(`/api/tasks?parent_task_id=${id}`).then(r => r.json())
  const subCount = (subs.items?.length ?? subs.length)
  console.log(`Subtasks: ${subCount} (should be small)`)

  // 4. Comments have authorName + createdAt
  const c = await fetch(`/api/tasks/${id}/comments`).then(r => r.json())
  const item = (c.items || c)[0]
  console.log('Comment shape:', item ? { authorName: item.authorName, createdAt: item.createdAt } : 'no comments')

  // 5. Required-field gate fires backend-side
  const tryDone = await fetch(`/api/tasks/${id}`, {
    method: 'PATCH', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ status: 'completed' })
  })
  console.log(`Gate: ${tryDone.status === 200 ? 'BROKEN — accepted Done' : 'OK — rejected'}`)
})()
```

If all five log lines look reasonable, the system is fine. If any are off, the
specific PR that's most likely the regression is in this handoff's PR table.

---

## When you're done

1. Open a PR with a clear title; this codebase prefers `feat(tasks): ...` /
   `fix(tasks): ...` style
2. Test plan in the PR body
3. Tag Chloe (@cbrown) for admin-merge per her preference (she ships fast)
4. After deploy, validate by clicking through prod with the recipe above
5. If anything breaks in prod after deploy, the pattern is: check CloudWatch
   (`/ecs/ease-dashboard-api` log group, filter by error or your task ID),
   find the traceback, push a hotfix on a `fix/` branch, admin-merge

---

## Final thought

This redesign deliberately borrowed compliance-tool patterns (ServiceNow /
Workiva) on top of a Linear-style chassis: required-field gates, immutable
audit trail with before/after, super_admin moderation, "Waiting on" as
first-class. The light-PM tools that were the obvious reference points
(Linear, Asana basic) don't have these because their users aren't audited.
EASE's are.

Resist the pull to "simplify" by removing those features. The next product
ask will probably be more of them, not fewer.
