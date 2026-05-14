# Projects Service Order Integration - Complete ✅

## Overview

Projects for clients (non-internal) are now required to be linked to an active service order. The Project Type field dynamically changes based on whether the project is internal or for a client.

## Implementation Details

### Database Schema Changes

**Updated `Project` model in `prisma/schema.prisma`:**
- Added `serviceOrderId` (String?) - ID of the linked service order
- Added `serviceOrderType` (String?) - "COMPANY_LICENSE" or "MLO_LICENSE"
- Added `serviceOrderName` (String?) - Display name of the service order

These fields are optional but will be populated for client projects linked to service orders.

### API Routes

**New Route:**
- `GET /api/clients/[id]/service-orders` - Returns all active service orders for a client (use `?includeLicensingOrders=true` to include licensing orders)
  - Combines Company License Orders and MLO Licensing Orders
  - Filters out closed/completed orders by default
  - Returns formatted list with display names and types

**Updated Routes:**
- `POST /api/projects` - Now accepts and validates service order fields
  - Validates that service order is required for client projects
- `PATCH /api/projects/[id]` - Supports updating service order fields

### Frontend Changes

#### AddProjectModal (`app/projects/components/AddProjectModal.tsx`)

**Dynamic Project Type Field:**
- When **Internal Project** is checked:
  - Shows standard Project Type dropdown (SOFTWARE_BUILDOUT, BSA_AML_AUDIT, etc.)
  
- When **Client is selected** (not internal):
  - Fetches active service orders for that client
  - Replaces Project Type dropdown with Service Order dropdown
  - Shows: `{State} - {License Name}` for Company License Orders
  - Shows: `{State} - {Order Type} ({Loan Officer})` for MLO License Orders
  - Displays type indicator: "(Company)" or "(MLO)"
  - **Required field** for client projects

**Behavior:**
- Automatically fetches service orders when client is selected
- Resets service order selection when switching to internal
- Shows loading state while fetching service orders
- Validates service order selection before submission

#### Project Detail Page (`app/projects/[id]/ProjectDetailClient.tsx`)

**Updated Linked Orders Section:**
- Shows service order name instead of project type for client projects
- Displays service order type badge (Company License / MLO License)
- Shows service order ID in read-only format
- For internal projects, still shows Project Type dropdown

#### Projects List & Board Views

**List View:**
- "Project Type" column shows:
  - Service order name for client projects
  - Project type for internal projects
  - "No service order" if client project has no link

**Board View:**
- Cards display service order information when available

### Service Order Data Structure

Service orders are fetched from two sources:
1. **Company License Orders** (`company_license_orders` table)
   - Format: `{State} - {License Name}`
   - Type: `COMPANY_LICENSE`
   
2. **MLO Licensing Orders** (`mlo_licensing_orders` table)
   - Format: `{State} - {Order Type} ({Loan Officer Name})`
   - Type: `MLO_LICENSE`

**Active Orders:**
- Company License Orders: `overall_status != 'Closed'`
- MLO Licensing Orders: `is_closed = false`

### Validation Rules

1. **Client Projects (not internal):**
   - ✅ Service order is **required**
   - ✅ Must select from active service orders for that client
   - ❌ Cannot save without service order selection

2. **Internal Projects:**
   - ✅ Use standard Project Type enum
   - ✅ No service order required
   - ✅ Service order fields are cleared when switching to internal

### Data Flow

```
User selects client
  ↓
Modal fetches /api/clients/[id]/service-orders?includeLicensingOrders=true
  ↓
Service orders dropdown populates
  ↓
User selects service order
  ↓
Form stores:
  - serviceOrderId
  - serviceOrderType
  - serviceOrderName
  - linkedServiceOrderIds (array includes serviceOrderId)
  ↓
Project saved with service order link
```

## User Experience

### Creating a Client Project

1. User fills in project name
2. User selects a client (not internal)
3. **Service Order dropdown appears** (replaces Project Type)
4. User selects from active service orders for that client
5. Service order is required - cannot submit without it
6. Project is created with service order link

### Creating an Internal Project

1. User fills in project name
2. User checks "Internal Project" checkbox
3. Standard Project Type dropdown appears
4. No service order required
5. Project is created as internal

### Editing a Project

- If editing a client project, service orders are loaded automatically
- Service order dropdown shows current selection
- Can change service order if needed
- If switching to internal, service order fields are cleared

## Next Steps - Database Migration

**⚠️ IMPORTANT:** After updating the Prisma schema, you must run:

```bash
cd web-app
npx prisma migrate dev --name add_service_order_fields_to_projects
npx prisma generate
```

This will:
- Add the three new fields to the Project table
- Update the Prisma client
- Maintain backward compatibility (fields are optional)

## Testing Checklist

- [ ] Create internal project - should use Project Type dropdown
- [ ] Create client project - should require service order
- [ ] Service orders load when client is selected
- [ ] Cannot save client project without service order
- [ ] Service order appears in project detail page
- [ ] Service order name appears in list/board views
- [ ] Switching to internal clears service order
- [ ] Editing project loads existing service order
- [ ] Validation errors show properly

## Notes

- Service orders are fetched client-side for real-time updates
- The `linkedServiceOrderIds` array also includes the primary service order ID
- Both Company License Orders and MLO Licensing Orders are treated as "service orders"
- Closed/completed orders are filtered out by default
- Service order display names are formatted for readability

