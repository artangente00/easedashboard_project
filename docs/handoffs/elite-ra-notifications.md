# ERA-503: Elite RA Notification System

## What Was Built

Notification service for 7 Elite RA event types with in-app notifications, email delivery via Mailgun, user preferences (opt-out model), and deduplication.

### Files Created/Modified

| File | Action |
|------|--------|
| `backend/app/services/notification_service.py` | **Created** — Core service with 7 event functions |
| `backend/app/api/v1/endpoints/notifications.py` | **Modified** — Added read-all, preferences, pagination, user scoping |
| `backend/migrations/versions/095_elite_ra_notifications.py` | **Created** — `data` JSONB on notifications + `user_notification_preferences` table |
| `backend/tests/test_notification_service.py` | **Created** — 32 tests, all passing |

### Event Types

| Event | Trigger | Recipients | Channels |
|-------|---------|------------|----------|
| `ASSIGNMENT` | `assigned_to` changes | Assigned user | in-app + email |
| `PAYMENT_RECEIVED` | Stripe `invoice.paid` | Admins + order creator | in-app |
| `FILING_COMPLETED` | Status → completed | Admins + client (opt-in) | in-app + email to client |
| `RA_RENEWAL` | Renewal within 60 days | Admins | in-app |
| `OVERDUE_INVOICE` | Billing detects overdue | Admins | in-app + email |
| `APPROVAL_NEEDED` | `requires_approval=true` | Manager/director role users | in-app |
| `UPCOMING_DEADLINE` | Daily check, ≤30 days | Assigned user (or admins if unassigned) | in-app |

### API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/v1/notifications` | List (paginated, filterable by read/unread/type, user-scoped) |
| `POST` | `/api/v1/notifications/{id}/read` | Mark single as read |
| `POST` | `/api/v1/notifications/{id}/dismiss` | Dismiss |
| `PUT` | `/api/v1/notifications/read-all` | Mark all read for user |
| `GET` | `/api/v1/notifications/preferences` | Get user's event preferences |
| `PUT` | `/api/v1/notifications/preferences` | Update preferences (upsert) |

### Design Decisions

1. **Opt-out model**: All notifications enabled by default. Users can disable via preferences.
2. **Non-blocking**: Every notify function wraps in try/except. If notification fails, the underlying action (status change, payment, etc.) still succeeds.
3. **Deduplication**: Same entity_type + entity_id + type won't create duplicate within 24 hours.
4. **User scoping**: Notifications filtered to `user_id = current_user OR user_id IS NULL` (global).
5. **Raw SQL**: Follows existing notification_generator.py pattern — no ORM model needed.
6. **Existing table extended**: Added `data` JSONB column to migration 081's `notifications` table rather than creating a new table.

### Integration Points

To trigger notifications from other services, import and call:

```python
from app.services.notification_service import notify_assignment, notify_payment_received, ...

# Example in service_orders endpoint after assignment:
await notify_assignment(db, service_order_id=..., assigned_to_user_id=..., ...)
```

For nightly deadline scanning, call from `nightly_scheduler.py`:
```python
from app.services.notification_service import notify_upcoming_deadlines
await notify_upcoming_deadlines(db)
```

### What's Next

1. **Wire triggers**: Integrate `notify_*` calls into:
   - `service_orders.py` assign endpoint → `notify_assignment`
   - `service_order_billing.py` webhook handler → `notify_payment_received`
   - `service_orders.py` status update (→ completed) → `notify_filing_completed`
   - `elite_ra_stripe_service.py` renewal detection → `notify_ra_renewal_approaching`
   - Billing overdue check → `notify_overdue_invoice`
   - `service_orders.py` create (requires_approval) → `notify_approval_needed`
   - `nightly_scheduler.py` → `notify_upcoming_deadlines`
2. **Frontend notification bell**: Build UI component to poll `GET /notifications` and show dropdown
3. **Notification preferences UI**: Settings page calling preferences endpoints

### Gotchas

- `user_notification_preferences` has a unique constraint on `(tenant_id, user_id, event_type)` — tenant_id can be NULL for non-tenant-scoped users
- The `data` JSONB column stores structured metadata (service_order_id, client_name, amounts, etc.) for frontend rendering
- Email delivery requires Mailgun API key in AWS Secrets Manager — will silently fail in local dev without it
- The `public_users` table is queried for admin lists and email lookups — ensure `is_ease_team` flag is set correctly
