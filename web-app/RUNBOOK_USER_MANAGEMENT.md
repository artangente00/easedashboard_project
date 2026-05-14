# Runbook: User Management

This runbook covers adding new users and managing user access in the Clerk-based authentication system.

## Adding a New EASE Team Member

### Steps

1. **Create User in Clerk**:
   - Go to Clerk Dashboard > Users
   - Click "Create User"
   - Enter email, first name, last name
   - User will receive invitation email

2. **Add to EASE Organization** (if using internal org):
   - Go to Organizations in Clerk
   - Find or create EASE internal organization
   - Add user with appropriate role: `super_admin`, `admin`, or `team_member`

3. **Verify in Database**:
   - Webhook should automatically create user record
   - Check `public_users` table for new user
   - Verify `is_ease_team = true`
   - Verify `role` matches Clerk organization role

### Manual Database Update (if webhook fails)

```sql
-- Find user by email
SELECT * FROM public_users WHERE email = 'user@example.com';

-- Update if needed
UPDATE public_users 
SET is_ease_team = true, 
    role = 'admin'  -- or appropriate role
WHERE email = 'user@example.com';
```

## Adding a New Client User

### Steps

1. **Ensure Client Organization Exists**:
   - Check if client has `clerk_org_id` in database
   - If not, create organization (see Organization Management)

2. **Create User in Clerk**:
   - Go to Clerk Dashboard > Users
   - Click "Create User"
   - Enter email, first name, last name

3. **Add to Client Organization**:
   - Go to Organizations in Clerk
   - Find client's organization
   - Add user with role: `client_admin` or `client_viewer`

4. **Verify in Database**:
   - Webhook should automatically:
     - Create user record
     - Set `clerk_org_id` to client's organization
     - Set `client_id` to client's ID
     - Set `is_ease_team = false`
     - Set `role` from organization membership

## Inviting Users to Organizations

### Via Clerk Dashboard

1. Go to Organization > Members
2. Click "Invite Member"
3. Enter email address
4. Select role
5. User receives invitation email

### Via API (Programmatic)

Use Clerk API or the `addUserToOrganization` function in `lib/clerk-org-sync.ts`.

## Removing Users

### Steps

1. **Remove from Organization**:
   - Go to Organization > Members in Clerk
   - Remove user from organization
   - Webhook will update database

2. **Delete User** (if needed):
   - Go to Users in Clerk Dashboard
   - Delete user
   - Webhook will soft-delete (clear `clerk_user_id`)

### Manual Database Update

```sql
-- Soft delete (clear Clerk ID)
UPDATE public_users 
SET clerk_user_id = NULL, clerk_org_id = NULL
WHERE email = 'user@example.com';
```

## Changing User Roles

### Steps

1. **Update in Clerk**:
   - Go to Organization > Members
   - Change user's role
   - Webhook will sync to database

2. **Manual Update** (if needed):
   ```sql
   UPDATE public_users 
   SET role = 'new_role'
   WHERE clerk_user_id = 'user_xxx';
   ```

## Bulk User Operations

### Adding Multiple Users

1. Use Clerk's bulk import feature (if available)
2. Or use migration script pattern for bulk operations
3. Verify webhooks process all events

### Common Issues

**User not appearing in database**:
- Check webhook is processing events
- Verify webhook endpoint is accessible
- Check webhook logs in Clerk Dashboard

**User has wrong role**:
- Verify organization membership role in Clerk
- Check database `role` field
- Re-sync if needed

**User can't access client**:
- Verify `client_id` is set correctly
- Check `is_ease_team` flag
- Verify organization membership

## Verification Commands

```sql
-- Check user exists and is linked
SELECT id, email, clerk_user_id, role, is_ease_team, client_id 
FROM public_users 
WHERE email = 'user@example.com';

-- Check organization membership
SELECT c.name, c.clerk_org_id, u.email, u.role
FROM clients c
JOIN public_users u ON u.client_id = c.id
WHERE c.clerk_org_id IS NOT NULL;
```



