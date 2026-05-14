# ERA-403: Service Order ↔ Task Integration

## Status: COMPLETE
**Branch:** `feat/ERA-301-stripe-service-order-billing`
**Date:** 2026-03-21

## What Was Built

Bidirectional sync between service orders and the existing Tasks system (`tasks` table). When a service order reaches "assigned" or "ready_to_file" status, a task is auto-created with a linked reference in both directions.

### Key Files
- `backend/app/services/service_order_task_sync.py` — Core sync service
- `backend/app/api/v1/endpoints/service_orders.py` — Hooks + link/unlink/settings endpoints
- `backend/app/api/v1/endpoints/tasks.py` — Reverse sync hook on task update
- `backend/migrations/versions/093_tasks_service_order_link.py` — Migration
- `backend/tests/test_service_order_task_sync.py` — 29 tests

### Architecture Decision

**Used the simple `tasks` table** (not `"ProjectTask"` v2 system) because:
1. UUID-based IDs match `service_orders.task_id` column type
2. The `projects.py` endpoint already counts from `tasks` table
3. Simpler integration with fewer moving parts
4. ProjectTask uses string/cuid IDs incompatible with the existing UUID `task_id` column

### How It Works

**Task Auto-Creation:**
- Triggered when order status → `assigned` or `ready_to_file`
- Title format: `"{Filing Type} — {Jurisdiction} for {Client Name}"`
- Description includes order ID, filing type, speed tier, due date
- Assigned to same user, same due date, mapped priority

**Status Mapping (Order → Task):**
| Service Order | Task |
|---|---|
| assigned | open |
| in_progress | in_progress |
| submitted_to_state | in_progress |
| completed | completed |
| on_hold | blocked |

**Status Mapping (Task → Order):**
| Task | Service Order |
|---|---|
| in_progress | in_progress |
| completed | completed |
| blocked | on_hold |

**Loop Prevention:**
- `sync_order_status_to_task` accepts `_from_task_sync=True` flag to skip
- `sync_task_status_to_order` validates transition is allowed before applying
- Both functions skip if target entity is already in a terminal state

**Config Flag:**
- `auto_create_tasks_for_orders` stored in `tenant_settings` table
- Defaults to `true` if no setting exists
- Toggle via `PUT /api/v1/service-orders/settings/task-sync`
- Read via `GET /api/v1/service-orders/settings/task-sync`

### New Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/service-orders/{id}/link-task` | Manually link existing task |
| DELETE | `/service-orders/{id}/link-task` | Remove task link |
| GET | `/service-orders/{id}/task` | Get linked task details |
| PUT | `/service-orders/settings/task-sync` | Toggle auto-creation |
| GET | `/service-orders/settings/task-sync` | Read setting |

### Migration (093)
- Adds `service_order_id` (UUID, nullable, indexed) to `tasks` table
- Creates `tenant_settings` table for key-value config

### Bidirectional Links
- `service_orders.task_id` → UUID of linked task
- `tasks.service_order_id` → UUID of linked service order

## What's Next
- Frontend: Show linked task on service order detail view
- Frontend: Show linked service order on task detail view
- Consider adding webhook/event system if more integrations needed

## Gotchas
- The `tenant_settings` table is new — first usage. Future settings should use same table.
- Task status transitions are validated on both sides. If a sync fails validation, it logs a warning and skips silently.
- The integration hooks run after `db.commit()` in the order endpoints, followed by a second commit for the task creation/sync. This is intentional to avoid partial order updates.
