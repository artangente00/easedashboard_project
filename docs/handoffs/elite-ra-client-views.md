# ERA-502: Client Profile Tabs + Command Center Elite RA Data Views — Handoff

## Summary
Enhanced Client Profile tabs (Registered Agents, DBA List) and Compliance Command Center tabs (Registered Agents, DBAs, Filings) with live Elite RA data, color-coded renewal/expiration tracking, and bidirectional navigation.

## What Was Done

### Part A — Client Profile Tab Enhancements

#### 1. Registered Agents Tab (`web-app/components/client/CCCRegisteredAgents.tsx`)

**New "Active & Pending Orders" section** below the existing RA table:
- Fetches from `GET /api/service-orders?client_id={id}` via Next.js proxy
- Shows non-completed orders in a table: Filing Type, Jurisdiction, Status (color-coded badge), Speed Tier, Total Cost, Due Date, Created
- Clickable rows navigate to Elite RA Filing Queue (`/elite-registered-agent?tab=queue&order={id}`)
- Empty state with FileCheck icon

**Enhanced Renewal Status column** — now derives status from renewal_date proximity:
- Green "Active" = 30+ days until renewal
- Yellow "Pending Renewal" = 14-30 days
- Red "At Risk" = 0-14 days
- Red "Lapsed" = past renewal date

**Added "Annual Fee" column** to the agents table.

#### 2. DBA List Tab (`web-app/components/client/CCCDBAs.tsx`)

**Color-coded expiration** — Expiration column now shows:
- Green = active, 90+ days remaining
- Yellow "Renewal Due" = within 90 days (with day count)
- Red "Expired" = past expiration (with overdue day count)

**Added columns:** County, Renewal Due (with color-coded day badges)
**StatusBadge** now accepts `expirationDate` prop and auto-derives visual state.

#### 3. Billing Tab — Already complete (ERA-302)
Filing Service Invoices section was already built in ERA-302.

### Part B — Compliance Command Center Cross-Client Views

All three tabs replace the "Coming in Phase 2" / "Select a client" placeholder with live data when no client is selected (global Command Center view).

#### 1. Registered Agents Tab (`CrossClientRegisteredAgents` in CCCView.tsx)
- Fetches `GET /registered-agents?cross_client=true` via `api.get()`
- Table: Client Name, Jurisdiction, RA Provider, Effective Date, Renewal Date, Status
- Filters: Client, Jurisdiction, Status (All / Renewing within 60 days / Lapsed)
- Row color: red bg = lapsed, yellow bg = renewal within 60 days
- Click row → navigate to client profile (`/clients/{id}?tab=ccc`)

#### 2. DBAs Tab (`CrossClientDBAs` in CCCView.tsx)
- Fetches `GET /dbas?cross_client=true` via `api.get()`
- Table: Client Name, DBA Name, Jurisdiction, County, Filing Date, Expiration Date, Status
- Filters: Client, Jurisdiction, Status (All / Expiring within 90 days / Expired)
- Row color: red bg = expired, yellow bg = expiring within 90 days
- Click row → navigate to client profile

#### 3. Filings Tab (`CrossClientFilings` in CCCView.tsx) — NEW TAB
- Added "Filings" to TABS array (between DBA List and Activity Log)
- Fetches `GET /api/service-orders?per_page=200` via Next.js proxy
- Table: Client, Filing Type, Jurisdiction, Status, Due Date, Assigned To, Priority
- Filters: Status, Filing Type, Jurisdiction
- Click row → navigate to Elite RA Filing Queue
- When clientId is set, shows CCCFilingsUnified (existing MCR/State Filings component)

### Part C — Bidirectional Navigation

| From | Click | Navigate To |
|------|-------|-------------|
| Command Center → RA tab | Any row | `/clients/{id}?tab=ccc` |
| Command Center → DBAs tab | Any row | `/clients/{id}?tab=ccc` |
| Command Center → Filings tab | Any row | `/elite-registered-agent?tab=queue&order={id}` |
| Client Profile → RA tab → Orders | Any order row | `/elite-registered-agent?tab=queue&order={id}` |

## Files Changed
- `web-app/components/CCCView.tsx` (MODIFIED — added 3 cross-client sub-components, Filings tab, updated tab rendering)
- `web-app/components/client/CCCRegisteredAgents.tsx` (MODIFIED — orders section, annual fee column, renewal color-coding)
- `web-app/components/client/CCCDBAs.tsx` (MODIFIED — county column, expiration color-coding, StatusBadge enhancement)
- `BACKLOG.md` (MODIFIED — added ERA-502)
- `FILE_OWNERSHIP.md` (MODIFIED — added ERA-502 ownership)
- `docs/handoffs/elite-ra-client-views.md` (NEW — this file)

## Backend API Dependencies

The cross-client views call existing endpoints with `cross_client=true`:
- `GET /api/v1/registered-agents?cross_client=true&per_page=500` — must return `client_name`, `client_id`
- `GET /api/v1/dbas?cross_client=true&per_page=500` — must return `client_name`, `client_id`, `county_or_locality`
- `GET /api/v1/service-orders?per_page=200` — already returns `client_name` via JOIN

If these endpoints don't yet support `cross_client=true`, the cross-client views will show empty tables gracefully (catch blocks return `[]`). The client-scoped views (with clientId) use existing endpoints that are already working.

## What's Next
- Wire "Add Registered Agent Service" button to open NewServiceOrderWizard (ERA-202) instead of the inline add form
- Add pagination to cross-client views (currently fetches up to 500/200 records)
- Add search input to cross-client filter bars
- Real-time badge counts on Command Center tabs (e.g., "Registered Agents (47)")
- Consider Redis caching for cross-client queries (PERF-001)

## Gotchas
- Cross-client RA/DBA endpoints use `api.get()` (direct JWT to FastAPI), while service-orders uses `fetch('/api/service-orders')` (Next.js proxy) — this is intentional to match existing patterns in each component
- The Filings tab in Command Center shows the same data as the Filing Queue in Elite RA but is accessible from a different navigation path
- Color-coding thresholds: RA renewals use 60-day window, DBA expirations use 90-day window, filing due dates use 7-day window
