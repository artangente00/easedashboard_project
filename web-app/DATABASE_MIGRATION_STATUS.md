# Database Migration Status

This document tracks which client profile sections are currently using local storage/mock data vs. database persistence.

## ✅ Already Using Database (Good to Go!)

1. **Projects** ✅
   - Uses: `/api/projects`
   - Status: Fully persisted to database

2. **Tasks** ✅
   - Uses: `/api/tasks`
   - Status: Fully persisted to database

3. **Documents** ✅
   - Uses: `/api/clients/[id]/documents`
   - Status: Fully persisted to database + Supabase Storage

4. **Contacts** ✅
   - Uses: `/api/clients/[id]/contacts`
   - Status: Fully persisted to database

5. **Activity Feed** ✅
   - Uses: `/api/clients/[id]/activities`
   - Status: Aggregates data from multiple database tables

---

## ❌ Needs Migration to Database

### High Priority (User-Entered Data)

1. **Notes** ❌
   - **Current State**: Using `useState` with hardcoded sample data
   - **Location**: `web-app/components/client/NotesView.tsx` (lines 34-65)
   - **Action Needed**: 
     - Create `client_notes` table in Prisma schema
     - Create API endpoints: `/api/clients/[id]/notes`
     - Update component to fetch/save via API

2. **People** ❌
   - **Current State**: Using `useState` with hardcoded sample data
   - **Location**: `web-app/components/client/PeopleView.tsx` (lines 245-282)
   - **Action Needed**:
     - Create `client_people` table in Prisma schema (or extend existing people table)
     - Create API endpoints: `/api/clients/[id]/people`
     - Update component to fetch/save via API

3. **Credentials & Access (Logins)** ❌
   - **Current State**: Using `localStorage` (`client_credentials_${clientId}`)
   - **Location**: `web-app/components/client/LoginsView.tsx` (lines 32-43, 46-49)
   - **Action Needed**:
     - Create `client_credentials` table in Prisma schema
     - Create API endpoints: `/api/clients/[id]/credentials`
     - Update component to fetch/save via API
     - ⚠️ **Security Note**: Passwords should be encrypted at rest!

4. **Services Selection** ❌
   - **Current State**: Using `localStorage` (`client_services_${clientId}`)
   - **Location**: `web-app/components/client/servicesData.ts`, `OverviewView.tsx`, `ServicesView.tsx`
   - **Action Needed**:
     - Create `client_services` table (many-to-many relationship)
     - Create API endpoints: `/api/clients/[id]/services`
     - Update components to fetch/save via API

### Medium Priority (Configuration Data)

5. **Licensing** ⚠️
   - **Current State**: Using `useState` with hardcoded sample data, BUT database tables exist
   - **Location**: `web-app/components/client/LicensingView.tsx` (lines 146-198)
   - **Database Tables**: `company_license_orders`, `mlo_licensing_order_activities` (already exist)
   - **Action Needed**:
     - Connect LicensingView to existing API endpoints
     - Remove sample data, fetch from database
     - Ensure API endpoints exist for CRUD operations

### Low Priority (Not Yet Implemented)

6. **Branding & DBAs** ❌
   - **Current State**: Placeholder component ("coming soon")
   - **Location**: `web-app/components/client/BrandingDBAsView.tsx`
   - **Action Needed**:
     - Design database schema
     - Create `client_branding_dbas` table
     - Implement full CRUD interface

7. **Branches & Teams** ❌
   - **Current State**: Placeholder component ("coming soon")
   - **Location**: `web-app/components/client/BranchesTeamsView.tsx`
   - **Action Needed**:
     - Design database schema
     - Create `client_branches` and `client_teams` tables
     - Implement full CRUD interface

---

## Summary

**Total Sections**: 12

- ✅ **Using Database**: 5 sections (Projects, Tasks, Documents, Contacts, Activity)
- ❌ **Needs Migration**: 4 sections (Notes, People, Credentials, Services)
- ⚠️ **Partially Implemented**: 1 section (Licensing - has tables, not connected)
- 📝 **Not Implemented**: 2 sections (Branding & DBAs, Branches & Teams)

---

## Recommended Migration Order

1. **Notes** (easiest - simple CRUD)
2. **People** (complex but well-defined schema)
3. **Services Selection** (important for core functionality)
4. **Credentials & Access** (requires encryption, security-critical)
5. **Licensing** (connect to existing tables)
6. **Branding & DBAs** (new feature)
7. **Branches & Teams** (new feature)

---

## Quick Check Commands

To find all localStorage usage:
```bash
grep -r "localStorage" web-app/components/client/
```

To find all sample/mock data:
```bash
grep -r "useState.*\[" web-app/components/client/ | grep -i "sample\|mock\|fallback"
```

---

## Notes

- All user-entered data should be persisted to the database in a production application
- localStorage should only be used for temporary UI state (like filters, UI preferences)
- Sample data should be removed once database integration is complete
- Consider adding activity logging for all data changes (like we did for contacts)





