# Runbook: Role Changes

This runbook covers changing user roles in both Clerk and the database.

## Changing a User's Role

### Process Overview

Roles are stored in two places:
1. **Clerk**: Organization membership role
2. **Database**: `public_users.role` field

Webhooks should keep them in sync, but manual updates may be needed.

### Steps

1. **Update in Clerk**:
   - Go to Organization > Members
   - Find the user
   - Change their role
   - Webhook should sync to database

2. **Verify in Database**:
   ```sql
   SELECT email, role, clerk_user_id 
   FROM public_users 
   WHERE email = 'user@example.com';
   ```

3. **Manual Update** (if webhook didn't sync):
   ```sql
   UPDATE public_users 
   SET role = 'new_role'
   WHERE clerk_user_id = 'user_xxx';
   ```

## Role Change Scenarios

### EASE Team Member to Client User

1. Remove from EASE organization in Clerk
2. Add to client organization with appropriate role
3. Update database:
   ```sql
   UPDATE public_users 
   SET is_ease_team = false,
       client_id = 'client_uuid',
       clerk_org_id = 'org_xxx',
       role = 'client_admin'  -- or client_viewer
   WHERE clerk_user_id = 'user_xxx';
   ```

### Client User to EASE Team Member

1. Add to EASE organization in Clerk with role
2. Keep in client organization (EASE members can be in multiple orgs)
3. Update database:
   ```sql
   UPDATE public_users 
   SET is_ease_team = true,
       role = 'team_member'  -- or admin, super_admin
   WHERE clerk_user_id = 'user_xxx';
   ```

### Promoting Client Viewer to Client Admin

1. Update organization membership role in Clerk
2. Database will sync via webhook
3. Or manually:
   ```sql
   UPDATE public_users 
   SET role = 'client_admin'
   WHERE clerk_user_id = 'user_xxx' 
   AND role = 'client_viewer';
   ```

## Verifying Role Changes

### Check Clerk

1. Go to Organization > Members
2. Verify role is correct
3. Check user is in correct organization

### Check Database

```sql
-- Verify role and permissions
SELECT 
  email,
  role,
  is_ease_team,
  client_id,
  clerk_org_id
FROM public_users
WHERE clerk_user_id = 'user_xxx';
```

### Test Permissions

1. Log in as the user
2. Verify they can/cannot access expected features
3. Check client access restrictions work

## Common Issues

### Role Not Updating

**Symptoms**: Role changed in Clerk but database not updated

**Solution**:
1. Check webhook is processing events
2. Manually update database
3. Verify webhook endpoint is accessible

### User Has Multiple Roles

**Symptoms**: User appears in multiple organizations with different roles

**Solution**:
- This is expected for EASE team members
- Primary role is stored in `public_users.role`
- Organization-specific roles are in Clerk

### Permission Denied After Role Change

**Symptoms**: User can't access features after role change

**Solution**:
1. Verify `role` field in database
2. Check `is_ease_team` flag
3. Clear browser cache/session
4. Re-authenticate

## Bulk Role Changes

### Changing Multiple Users

1. Use Clerk's bulk operations (if available)
2. Or update database directly:
   ```sql
   UPDATE public_users 
   SET role = 'new_role'
   WHERE role = 'old_role'
   AND is_ease_team = true;  -- or other conditions
   ```
3. Verify changes in Clerk Dashboard

## Rollback

If role change causes issues:

1. **Revert in Clerk**:
   - Change role back in organization
   - Webhook will sync

2. **Revert in Database**:
   ```sql
   UPDATE public_users 
   SET role = 'previous_role'
   WHERE clerk_user_id = 'user_xxx';
   ```

## Best Practices

1. **Always update Clerk first** - Let webhooks sync to database
2. **Verify changes** - Check both Clerk and database
3. **Test permissions** - Log in and verify access
4. **Document changes** - Note why role was changed
5. **Notify users** - Inform users of role changes



