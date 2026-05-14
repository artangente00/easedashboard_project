# Role Permissions Matrix

This document defines the permissions for each user role in the system.

## Role Definitions

### EASE Internal Roles

#### Super Administrator (`super_admin`)
- **Purpose**: Highest level access for future internal analytics and economic data
- **Permissions**:
  - ✅ Can delete clients
  - ✅ Can access Super Admin tabs (future economic/analytics features)
  - ✅ Can edit all client data
  - ✅ Can view all client data
  - ✅ Can manage users
  - ✅ Can manage organizations
  - ✅ Full access across all clients

#### Administrator (`admin`)
- **Purpose**: Full operational access except Super Admin-only features
- **Permissions**:
  - ✅ Can delete clients
  - ❌ Cannot access Super Admin tabs
  - ✅ Can edit all client data
  - ✅ Can view all client data
  - ✅ Can manage users
  - ✅ Can manage organizations
  - ✅ Full access across all clients

#### Team Member (`team_member`)
- **Purpose**: Broad access for client-facing work
- **Permissions**:
  - ❌ Cannot delete clients
  - ❌ Cannot access Super Admin tabs
  - ✅ Can edit all client data
  - ✅ Can view all client data
  - ❌ Cannot manage users
  - ❌ Cannot manage organizations
  - ✅ Full access across all clients

### Client Roles

#### Client Administrator (`client_admin`)
- **Purpose**: Full access to their own organization
- **Permissions**:
  - ❌ Cannot delete clients
  - ❌ Cannot access Super Admin tabs
  - ✅ Can edit their own client data
  - ✅ Can view their own client data
  - ✅ Can manage users in their organization (via Clerk)
  - ❌ Cannot manage organizations
  - ❌ Can only access their own client

#### Client Viewer (`client_viewer`)
- **Purpose**: View-only access to their organization
- **Permissions**:
  - ❌ Cannot delete clients
  - ❌ Cannot access Super Admin tabs
  - ❌ Cannot edit client data
  - ✅ Can view their own client data
  - ❌ Cannot manage users
  - ❌ Cannot manage organizations
  - ❌ Can only access their own client

## Permission Matrix Table

| Permission | Super Admin | Admin | Team Member | Client Admin | Client Viewer |
|------------|-------------|-------|-------------|--------------|---------------|
| Delete Clients | ✅ | ✅ | ❌ | ❌ | ❌ |
| Access Super Admin Tabs | ✅ | ❌ | ❌ | ❌ | ❌ |
| Edit Client Data | ✅ | ✅ | ✅ | ✅ (own) | ❌ |
| View Client Data | ✅ | ✅ | ✅ | ✅ (own) | ✅ (own) |
| Manage Users | ✅ | ✅ | ❌ | ✅ (org) | ❌ |
| Manage Organizations | ✅ | ✅ | ❌ | ❌ | ❌ |
| Access All Clients | ✅ | ✅ | ✅ | ❌ | ❌ |

## Implementation

Permissions are enforced in:

1. **Frontend**: `lib/permissions.ts` - Permission helper functions
2. **API Routes**: `lib/api-auth.ts` - Route protection middleware
3. **Database**: RLS policies in Supabase
4. **Components**: Role-based UI rendering

## Edge Cases

### EASE Team Members
- Users with `is_ease_team = true` can access all clients regardless of role
- This is checked in `validateClientAccess()` function

### Organization Membership
- Users can belong to multiple organizations
- Primary organization is stored in `clerk_org_id`
- EASE team members are added to all client organizations

### Role Inheritance
- No role inheritance - each role has explicit permissions
- Roles are stored in both Clerk (for organization membership) and database (for queries)

## Changing Roles

To change a user's role:

1. Update role in Clerk organization membership
2. Update `role` field in database `public_users` table
3. Webhook will sync changes automatically

See `RUNBOOK_ROLE_CHANGES.md` for detailed procedures.



