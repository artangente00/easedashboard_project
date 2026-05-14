# Runbook: Error Recovery

This runbook covers recovering from authentication and authorization errors.

## Common Authentication Errors

### Error: "Unauthorized" (401)

**Symptoms**: User cannot access protected routes

**Causes**:
- User not authenticated
- Session expired
- Clerk service outage

**Recovery**:
1. Check user is signed in (Clerk Dashboard)
2. Verify `ClerkProvider` is wrapping app
3. Check `proxy.ts` is configured correctly
4. Clear browser cache/cookies
5. Re-authenticate

### Error: "Forbidden" (403)

**Symptoms**: User authenticated but cannot access resource

**Causes**:
- Insufficient permissions
- Role mismatch
- Client access restriction

**Recovery**:
1. Verify user's role in database:
   ```sql
   SELECT role, is_ease_team, client_id 
   FROM public_users 
   WHERE clerk_user_id = 'user_xxx';
   ```
2. Check organization membership in Clerk
3. Verify permissions in `lib/permissions.ts`
4. Update role if needed (see RUNBOOK_ROLE_CHANGES.md)

### Error: "User not found"

**Symptoms**: User exists in Clerk but not in database

**Causes**:
- Webhook didn't process user creation
- Database sync failure

**Recovery**:
1. Check webhook processed event
2. Manually create user record:
   ```sql
   INSERT INTO public_users (id, email, clerk_user_id, role, ...)
   VALUES (gen_random_uuid(), 'user@example.com', 'user_xxx', 'client_viewer', ...);
   ```
3. Or trigger webhook re-processing

## Clerk Service Outages

### Detection

- Check Clerk status page
- Monitor application errors
- Check health endpoint: `/api/health`

### Recovery Steps

1. **Show User-Friendly Message**:
   - ErrorBoundary should catch errors
   - Display "Authentication service temporarily unavailable"
   - Provide retry option

2. **Graceful Degradation**:
   - Allow read-only access if possible
   - Cache user data locally
   - Queue actions for later

3. **Service Restoration**:
   - Monitor Clerk status
   - Test authentication when service returns
   - Verify webhooks resume processing

## Database Connection Issues

### Symptoms

- API routes return 500 errors
- "Database connection failed" messages
- Prisma errors

### Recovery

1. **Check Database**:
   - Verify Supabase project is active
   - Check `DATABASE_URL` is correct
   - Test connection

2. **Verify Environment**:
   ```bash
   # Check env vars
   echo $DATABASE_URL
   ```

3. **Restart Application**:
   - Restart development server
   - Redeploy if production

## Webhook Failures

### Symptoms

- Users not appearing in database
- Role changes not syncing
- Organization links missing

### Recovery

See `RUNBOOK_SYNC_FAILURES.md` for detailed procedures.

## Permission Errors

### User Can't Access Expected Features

**Diagnosis**:
1. Check user's role:
   ```sql
   SELECT role, is_ease_team FROM public_users WHERE email = 'user@example.com';
   ```
2. Verify permissions in code
3. Check client access if applicable

**Recovery**:
1. Update role if incorrect
2. Verify `is_ease_team` flag
3. Check organization membership
4. Clear cache and re-authenticate

### User Can Access Unauthorized Features

**Critical**: Security issue

**Immediate Actions**:
1. Revoke user access temporarily
2. Investigate permission logic
3. Fix bug in permission checks
4. Audit all affected users

**Recovery**:
1. Review `lib/permissions.ts`
2. Check API route protection
3. Verify RLS policies
4. Test with different roles

## Session Issues

### Session Expired

**Symptoms**: User logged out unexpectedly

**Recovery**:
1. User should re-authenticate
2. Check session timeout settings in Clerk
3. Verify session refresh logic

### Multiple Sessions

**Symptoms**: User logged in on multiple devices

**Handling**:
- This is normal Clerk behavior
- Sessions are independent
- Logout affects all sessions if configured

## Data Corruption

### Orphaned Records

**Symptoms**: Users without Clerk IDs, clients without organizations

**Recovery**:
1. Identify orphaned records:
   ```sql
   SELECT * FROM public_users WHERE clerk_user_id IS NULL AND email IS NOT NULL;
   ```
2. Run migration script to fix
3. Or manually link records

### Inconsistent Data

**Symptoms**: Mismatched roles, wrong client associations

**Recovery**:
1. Identify inconsistencies
2. Determine correct state (Clerk is source of truth)
3. Update database to match Clerk
4. Verify webhooks will maintain sync

## Emergency Procedures

### Complete Auth System Failure

1. **Temporary Bypass** (Development only):
   - Comment out auth checks
   - Document all changes
   - Restore immediately after fix

2. **Rollback**:
   - Revert to previous deployment
   - Restore database backup if needed
   - Verify system works

3. **Contact Support**:
   - Clerk support for auth issues
   - Database provider for DB issues
   - Internal team for application bugs

## Prevention

### Monitoring

1. **Health Checks**:
   - Monitor `/api/health` endpoint
   - Set up alerts for failures
   - Regular status checks

2. **Logging**:
   - Log all auth errors
   - Track permission denials
   - Monitor webhook processing

3. **Testing**:
   - Regular auth flow testing
   - Permission testing
   - Webhook testing

### Best Practices

1. **Error Handling**:
   - Always handle auth errors gracefully
   - Provide user-friendly messages
   - Log errors with context

2. **Validation**:
   - Verify user state before operations
   - Check permissions explicitly
   - Validate client access

3. **Documentation**:
   - Document all error scenarios
   - Keep runbooks updated
   - Share knowledge with team

## Quick Reference

### Diagnostic Commands

```sql
-- Check user state
SELECT email, role, is_ease_team, clerk_user_id, client_id 
FROM public_users 
WHERE email = 'user@example.com';

-- Check client access
SELECT c.name, c.clerk_org_id, u.email, u.role
FROM clients c
JOIN public_users u ON u.client_id = c.id
WHERE c.id = 'client_uuid';

-- Recent webhook events
SELECT * FROM webhook_events 
ORDER BY processed_at DESC 
LIMIT 10;
```

### Common Fixes

- **User can't log in**: Check Clerk user exists, verify email
- **Permission denied**: Check role, verify `is_ease_team` flag
- **Data not syncing**: Check webhooks, verify endpoint
- **Session issues**: Clear cache, re-authenticate



