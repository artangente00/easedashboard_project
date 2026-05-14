# Ticket Loading Performance Fix

## Problem
The ticket detail panel was stuck on "Loading ticket..." and API calls were returning 404s or timing out. The user wanted to fix this without limiting any data.

## Root Causes
1. **No error state display**: Errors were silently caught and showed "Ticket not found" instead of actual error messages
2. **No individual query timeouts**: One slow database query could block the entire ticket load
3. **Missing performance indexes**: Foreign key queries were slow without proper indexes
4. **Next.js route caching**: 404s could be caused by stale route cache

## Solutions Implemented

### 1. Enhanced Error Handling (`TicketDetailPanel.tsx`)
- Added `error` state to display actual error messages
- Shows helpful error messages with retry button
- Distinguishes between timeout errors and other errors
- Provides guidance for 404 errors (suggests restarting dev server)

### 2. Individual Query Timeouts (`ticket.repository.ts`)
- Added `withTimeout` helper function to add 5-second timeouts to each parallel query
- Each relation query (messages, attachments, feed items, etc.) now has its own timeout
- Failed queries log warnings but don't block the entire ticket load
- Uses `Promise.allSettled` to handle individual failures gracefully

### 3. Performance Indexes (`071_add_ticket_performance_indexes.sql`)
- Added indexes on all foreign keys used in ticket queries:
  - `ticket_messages.ticket_id` + `created_at` (for timeline queries)
  - `ticket_attachments.ticket_id` and `message_id`
  - `ticket_feed_items.ticket_id` + `created_at`
  - `ticket_team_members.ticket_id` and `user_id`
  - `ticket_document_anchors.ticket_id`
  - `ticket_knowledge_links.ticket_id`
  - `ticket_sla.ticket_id`
  - `tickets.client_id` + `status` + `last_activity_at` (for client ticket lists)
  - `tickets.related_type` + `related_id` (for related ticket queries)

### 4. Enhanced Logging (`app/api/tickets/[id]/route.ts`)
- Added detailed logging to track query progress
- Logs message and attachment counts after successful load
- Better error details in development mode

## How to Apply

### 1. Run the Performance Indexes Migration
```sql
-- Run this in Supabase SQL Editor:
-- Copy and paste contents of: supabase/migrations/071_add_ticket_performance_indexes.sql
```

### 2. Clear Next.js Cache (if experiencing 404s)
```bash
# Option 1: Clean cache and restart
npm run dev:clean

# Option 2: Full reset (clears cache and node_modules cache)
npm run dev:reset

# Option 3: Fresh start (full clean + reinstall)
npm run fresh
```

### 3. Restart Development Server
After running migrations and clearing cache:
```bash
npm run dev
```

## Expected Results

1. **Faster Load Times**: Indexes should significantly speed up queries
2. **Better Error Messages**: Users see actual error messages instead of "Ticket not found"
3. **Graceful Degradation**: If one relation query fails, others still load
4. **No Timeouts**: Individual query timeouts prevent one slow query from blocking everything
5. **No Data Limits**: All data is still fetched, just with better error handling

## Monitoring

Check browser console and server logs for:
- `[TicketRepository]` logs showing query progress
- `[GET /api/tickets/${id}]` logs showing API request flow
- Warning messages for failed relation queries (these are expected if tables don't exist yet)

## Troubleshooting

### If tickets still timeout:
1. Check if migration `071_add_ticket_performance_indexes.sql` was run
2. Verify indexes exist in Supabase: `\d+ ticket_messages` (in psql)
3. Check database connection pool size
4. Review slow query logs in Supabase

### If 404 errors persist:
1. Clear Next.js cache: `rm -rf .next`
2. Restart dev server
3. Check that route files exist: `app/api/tickets/[id]/route.ts`
4. Verify Next.js version compatibility

### If specific relations fail to load:
- Check if the corresponding tables exist (e.g., `ticket_feed_items`, `ticket_team_members`)
- These are optional features - the ticket will still load without them
- Warnings in console are expected if tables don't exist yet




