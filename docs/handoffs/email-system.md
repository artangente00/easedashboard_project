# Handoff: Email System

## Last Updated
March 21, 2026 — EMAIL-004 reply tracking fix + tests

## Current State
- Mailgun inbound: WORKING — webhooks, 10 inbox routing, threading, auto-ticket creation
- Mailgun outbound (ticket emails): WORKING — send_ticket_email service with full threading headers
- Resend: Still used by frontend email-service.ts (needs frontend migration, see below)
- SendEmailModal: Quick-reply from ticket context (existing)
- ComposeEmailModal: Standalone compose from any page with inbox routing, CC, module linking (NEW)
- Ticket system: Robust — threading headers, ticket_related_records, SLA tracking
- New Ticket page: Has client selection + service order linking
- License drawer: SlideOut with details only — no emails tab yet

## EMAIL-001 — What Was Done (Backend)

### 1. Enhanced `backend/app/services/mailgun_service.py`
- Added `MAILGUN_OUTBOUND_DOMAIN` and `MAILGUN_OUTBOUND_URL` constants for `mail.easecompliance.ai`
- Added `send_ticket_email()` function with full support for:
  - `h:Message-Id`, `h:In-Reply-To`, `h:References` threading headers
  - `cc` recipients (joined as comma-separated string)
  - `h:Reply-To` header
  - Both `text` and `html` body
  - Formatted `to` with optional display name

### 2. Refactored `POST /tickets/{ticket_id}/send-email` in `backend/app/api/v1/endpoints/inbound_email.py`
- Replaced inline httpx Mailgun call with `mailgun_service.send_ticket_email()`
- Added `h:References` header — built from all prior `mailgun_message_id` values in the ticket thread
- Added `h:In-Reply-To` header — set to the most recent message in the thread
- Added `cc` support from request body
- Added `reply_to` support from request body
- Stored `email_in_reply_to` and `email_references` on outbound ticket_messages rows
- All existing functionality preserved (message storage, ticket timestamp update, etc.)

### Request body (POST /tickets/{id}/send-email)
```json
{
  "recipientEmail": "user@example.com",
  "recipientName": "Jane Doe",
  "subject": "Re: License renewal",
  "body_text": "Plain text body",
  "body_html": "<p>HTML body</p>",
  "from_inbox": "licensing",
  "messageId": "optional-existing-message-uuid",
  "cc": ["cc1@example.com", "cc2@example.com"],
  "reply_to": "custom-reply@easecompliance.ai"
}
```

## Needs from Frontend
The frontend `web-app/lib/tickets/integrations/email-service.ts` still imports and uses the Resend SDK directly. It needs to be updated to:
1. Remove the `Resend` import and `getResend()` helper
2. Replace all `getResend().emails.send(...)` calls with `fetch('/api/tickets/${ticketId}/send-email', { method: 'POST', body: ... })` calls to the existing proxy route
3. The proxy route `web-app/app/api/tickets/[id]/send-email/route.ts` is already done and working
4. Keep the HTML template builder methods (`buildReplyEmailHTML`, `buildInitialEmailHTML`, etc.) — pass their output as `body_html` to the backend
5. The backend now handles all threading headers, so the frontend does not need to set Message-ID/In-Reply-To/References — just pass `body_text`, `body_html`, `recipientEmail`, `recipientName`, `subject`, `from_inbox`, and optionally `cc`/`reply_to`

## EMAIL-002 — What Was Done (Frontend)

### Created `web-app/components/tickets/ComposeEmailModal.tsx`
Standalone email compose modal usable from any page (license drawers, obligation details, client pages):
- **Client search** — Searchable dropdown to pick a client, or pre-populated via `clientId`/`clientName` props
- **Recipient picker** — Auto-populated from client contacts, or manual email input
- **CC field** — Optional CC email included in send-email payload
- **Rich text editor** — Reuses existing Tiptap RichTextEditor
- **Module linking** — Shows "Linked to: [name] (License)" info box; passes `relatedType`/`relatedId` to backend for `ticket_related_records`
- **Inbox routing** — Maps `relatedType` to `from_inbox` (license→licensing@, filing→filings@, complaint→complaints@, exam→exams@, default→support@)
- **Category mapping** — Maps `relatedType` to ticket category (LICENSING, FILINGS, COMPLAINTS, EXAMS, HELPDESK)
- **Auto-subject** — Generates subject like "License: ABC Corp" from context props
- **4-step send flow** — Create ticket → create message → upload attachments → send email via Mailgun

### Usage
```tsx
import ComposeEmailModal from '@/components/tickets/ComposeEmailModal'

// From a license drawer:
<ComposeEmailModal
  isOpen={showCompose}
  onClose={() => setShowCompose(false)}
  clientId={license.clientId}
  clientName={license.clientName}
  relatedType="license"
  relatedId={license.id}
  relatedName={license.displayName}
/>
```

## EMAIL-004 — What Was Done (Reply Tracking Fix)

### Bug Fix: Inbound threading query
**File:** `backend/app/api/v1/endpoints/inbound_email.py` (line 287-293)

The inbound webhook was querying `support_tickets.mailgun_message_id` to find existing threads, but threading info lives on `ticket_messages.mailgun_message_id`. This meant inbound replies were creating new tickets instead of appending to existing threads.

**Fix:** Changed the query to join `ticket_messages` with `support_tickets`:
```sql
SELECT tm.ticket_id FROM ticket_messages tm
JOIN support_tickets st ON st.id = tm.ticket_id
WHERE tm.mailgun_message_id = :mid AND st.deleted_at IS NULL LIMIT 1
```

### Integration Tests
**File:** `backend/tests/test_email_threading.py` (NEW)

6 tests covering:
1. `test_inbound_creates_new_ticket` — no threading headers → new ticket
2. `test_inbound_reply_threads_to_ticket` — In-Reply-To match → appends to ticket
3. `test_inbound_references_fallback` — References-only match → appends to ticket
4. `test_unthreaded_inbound_creates_new_ticket` — baseline new ticket creation
5. `test_outbound_stores_threading_headers` — verify Mailgun called with correct headers
6. `test_outbound_references_chain_grows` — multi-message thread accumulates References

### Manual Verification Steps
1. Send outbound from support center UI to a test address
2. Reply to that email from the test address
3. Verify the reply threads to original ticket (action: "thread_appended")
4. Verify `from` address matches the inbox used

## EMAIL-003 — What Was Done (RelatedEmails + Integrations)

### Backend: `GET /tickets/by-related` endpoint
**File:** `backend/app/api/v1/endpoints/inbound_email.py` (end of file)
- Accepts `type` and `id` query params (e.g. `?type=company_license&id={uuid}`)
- Joins `support_ticket_related_records` with `support_tickets`
- Returns ticket summaries with message_count subquery
- Tenant-scoped via `set_tenant_context_team`

### Frontend: RelatedEmails component
**File (NEW):** `web-app/components/shared/RelatedEmails.tsx`
- Reusable component accepting `relatedType`, `relatedId`, `compact?` props
- Fetches from `/api/tickets/related?type=X&id=Y` (proxy route wired to backend)
- Displays ticket list with subject, StatusBadge, category, message count, timestamp
- Loading skeleton, empty state, error handling
- Click navigates to `/support-center?ticket={id}`

### Frontend: Proxy route updated
**File:** `web-app/app/api/tickets/related/route.ts`
- Previously returned empty array (stub) — now proxies to `serverApi.get('/tickets/by-related')`

### Frontend: License drawer integration
**File:** `web-app/components/client/LicensesTab.tsx`
- Added "Details" / "Emails" tab bar to the SlideOut component
- "Emails" tab renders `<RelatedEmails relatedType="company_license" relatedId={lic.id} compact />`

### Frontend: CCC integration
**File:** `web-app/components/CCCView.tsx`
- Added "Emails" to the TABS array (8th tab)
- Renders `<RelatedEmails relatedType="client" relatedId={clientId} />`

## What's Next
- EMAIL-002 frontend: Migrate email-service.ts from Resend to backend Mailgun proxy

## Key Files
| File | Purpose |
|------|---------|
| web-app/components/tickets/ComposeEmailModal.tsx | Standalone compose modal with inbox routing (NEW) |
| web-app/components/tickets/SendEmailModal.tsx | Quick-reply modal from ticket context |
| web-app/components/tickets/RichTextEditor.tsx | Tiptap rich text editor |
| backend/app/services/mailgun_service.py | Mailgun send_single/send_bulk/send_ticket_email |
| backend/app/api/v1/endpoints/inbound_email.py | Ticket endpoints including send-email |
| web-app/lib/tickets/integrations/email-service.ts | Frontend email service (still Resend, needs migration) |
| web-app/app/api/tickets/[id]/send-email/route.ts | Frontend API proxy route (DONE) |

## Gotchas
- Resend is ONLY used for ticket emails, not transactional (password reset, alerts)
- Mailgun inbound already handles threading via Message-ID/In-Reply-To/References
- 10 inbox addresses already configured (licensing@, support@, etc.)
- The ticket_related_records table already supports flexible module linking
- Map modules to inbox addresses in a shared config for from address
- ComposeEmailModal resets all form state on close (useEffect on isOpen)
- `from_inbox` param in send-email controls which inbox address the email comes from
- The `support_tickets` table does NOT have `mailgun_message_id` — threading info is on `ticket_messages`
- Outbound domain is `mail.easecompliance.ai`, NOT `mg.easecompliance.ai`
- The `ticket_messages` table has `from_email`/`to_email` columns in the DB (used in raw SQL) but they are not in the ORM model
