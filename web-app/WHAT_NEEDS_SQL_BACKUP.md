# What Needs SQL Backup - Status Report

## ✅ Already Backed Up to SQL

### Client Profile Sections:
1. **Services** ✅ - `client_services` table
2. **Projects** ✅ - `Project` table
3. **Tasks** ✅ - `ProjectTask` table (part of Projects)
4. **Licensing** ✅ - `company_licenses`, `registered_agents` tables
5. **Documents** ✅ - `client_documents` table
6. **Contacts** ✅ - `client_contacts` table
7. **People** ✅ - `people` table
8. **Credentials & Access** ✅ - `client_credentials` table (encrypted)
9. **Notes** ✅ - `client_notes` table
10. **Activity** ✅ - Aggregated from all above sections

### Other App Sections:
11. **Clients** ✅ - `clients` table
12. **Leads** ✅ - `Lead`, `LeadNote`, `LeadActivity`, `LeadAttachment` tables
13. **Client Compliance Alerts** ✅ - `Alert`, `AlertTemplate`, `AlertRecipient` tables

---

## ❌ NOT Backed Up (Need SQL Migration)

### Client Profile Sections:

1. **Branding & DBAs** ❌
   - **Status**: Placeholder component only ("coming soon")
   - **Location**: `web-app/components/client/BrandingDBAsView.tsx`
   - **What's Needed**:
     - Design database schema for branding/DBA information
     - Create migration for `client_branding_dbas` table
     - Build full CRUD interface
     - Create API endpoints

2. **Branches & Teams** ❌
   - **Status**: Placeholder component only ("coming soon")
   - **Location**: `web-app/components/client/BranchesTeamsView.tsx`
   - **Note**: There is a `client_team_assignments` model in Prisma, but no full implementation
   - **What's Needed**:
     - Design database schema for branches and teams
     - Create migrations for `client_branches` and `client_teams` tables
     - Build full CRUD interface
     - Create API endpoints

### Other Sections (Views Only - No Backup Needed):

3. **Overview** - Just displays data from other sections (no separate data)
4. **Activity** - Aggregates data from other tables (no separate data)

---

## Summary

### Total Sections: 13

**✅ Backed Up**: 11 sections
**❌ Not Backed Up**: 2 sections (Branding & DBAs, Branches & Teams)

### Priority for Migration

1. **Branding & DBAs** - High priority if you're using it
2. **Branches & Teams** - High priority if you're using it

Both are currently placeholders, so they may not be in use yet.

---

## Recommended Next Steps

1. **If using Branding & DBAs**: Create database schema and migration
2. **If using Branches & Teams**: Create database schema and migration
3. **If not using them yet**: Can wait until needed

---

## Migration Status by Section

| Section | Status | Database Tables | API Endpoints | Frontend |
|---------|--------|----------------|---------------|----------|
| Services | ✅ Complete | `client_services` | `/api/clients/[id]/services` | ✅ |
| Projects | ✅ Complete | `Project`, etc. | `/api/projects` | ✅ |
| Tasks | ✅ Complete | `ProjectTask`, etc. | `/api/tasks` | ✅ |
| Licensing | ✅ Complete | `company_licenses`, etc. | `/api/clients/[id]/licenses` | ✅ |
| Documents | ✅ Complete | `client_documents` | `/api/clients/[id]/documents` | ✅ |
| Contacts | ✅ Complete | `client_contacts` | `/api/clients/[id]/contacts` | ✅ |
| People | ✅ Complete | `people` | `/api/clients/[id]/people` | ✅ |
| Credentials | ✅ Complete | `client_credentials` | `/api/clients/[id]/credentials` | ✅ |
| Notes | ✅ Complete | `client_notes` | `/api/clients/[id]/notes` | ✅ |
| Activity | ✅ Complete | (aggregated) | `/api/clients/[id]/activities` | ✅ |
| Leads | ✅ Complete | `Lead`, etc. | `/api/leads` | ✅ |
| Alerts | ✅ Complete | `Alert`, etc. | `/api/client-compliance-alerts` | ✅ |
| Branding & DBAs | ❌ Placeholder | None | None | Placeholder |
| Branches & Teams | ❌ Placeholder | None | None | Placeholder |





