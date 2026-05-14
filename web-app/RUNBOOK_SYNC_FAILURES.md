# Runbook: Sync Failures

This runbook covers handling synchronization failures between Clerk and the database.

## Identifying Sync Failures

### Symptoms

- User exists in Clerk but not in database
- User exists in database but not in Clerk
- Role mismatch between Clerk and database
- Organization not linked to client
- `clerk_user_id` is null for active users

### Diagnostic Queries

```sql
-- Users in database without Clerk ID
SELECT id, email, username 
FROM public_users 
WHERE clerk_user_id IS NULL 
AND email IS NOT NULL;

-- Check for orphaned records
SELECT u.email, u.clerk_user_id, c.name, c.clerk_org_id
FROM public_users u
LEFT JOIN clients c ON u.client_id = c.id
WHERE u.clerk_user_id IS NOT NULL
AND (u.clerk_org_id IS NULL OR c.clerk_org_id IS NULL);
```

## Common Sync Issues

### Issue 1: User Created in Clerk, Not in Database

**Cause**: Webhook not processed or failed

**Solution**:
1. Check webhook logs in Clerk Dashboard
2. Verify webhook endpoint is accessible
3. Manually trigger webhook or create user:
   ```sql
   -- Get user from Clerk API, then insert
   INSERT INTO public_users (id, email, clerk_user_id, role, ...)
   VALUES (gen_random_uuid(), 'user@example.com', 'user_xxx', 'client_viewer', ...);
   ```

### Issue 2: User Updated in Clerk, Database Not Updated

**Cause**: Webhook processing failed or idempotency check prevented update

**Solution**:
1. Check `webhook_events` table for duplicate events
2. Manually update database:
   ```sql
   UPDATE public_users 
   SET email = 'new@example.com',
       first_name = 'New',
       last_name = 'Name'
   WHERE clerk_user_id = 'user_xxx';
   ```

### Issue 3: Organization Not Linked to Client

**Cause**: Organization created but webhook didn't link it

**Solution**:
1. Find organization ID in Clerk Dashboard
2. Link manually:
   ```sql
   UPDATE clients 
   SET clerk_org_id = 'org_xxx'
   WHERE id = 'client_uuid';
   ```

### Issue 4: Role Mismatch

**Cause**: Role changed in Clerk but database not updated

**Solution**:
1. Check organization membership in Clerk
2. Update database:
   ```sql
   UPDATE public_users 
   SET role = 'correct_role'
   WHERE clerk_user_id = 'user_xxx';
   ```

## Manual Sync Procedures

### Sync Single User

1. **Get User from Clerk**:
   ```typescript
   const user = await clerkClient.users.getUser('user_xxx');
   ```

2. **Update Database**:
   ```sql
   UPDATE public_users 
   SET email = :email,
       first_name = :firstName,
       last_name = :lastName
   WHERE clerk_user_id = 'user_xxx';
   ```

### Sync Organization

1. **Get Organization from Clerk**:
   ```typescript
   const org = await clerkClient.organizations.getOrganization('org_xxx');
   ```

2. **Link to Client**:
   ```sql
   UPDATE clients 
   SET clerk_org_id = 'org_xxx',
       name = :orgName
   WHERE id = 'client_uuid';
   ```

### Bulk Sync

Use the migration script pattern to sync multiple users:

```typescript
// See scripts/migrate-to-clerk.ts for pattern
```

## Webhook Troubleshooting

### Webhook Not Receiving Events

1. **Check Webhook Configuration**:
   - Verify URL is correct
   - Check webhook is enabled
   - Verify signing secret matches

2. **Test Webhook**:
   - Use Clerk's "Send Test Event"
   - Check endpoint logs
   - Verify response is 200

3. **Check Endpoint Accessibility**:
   - Use ngrok for local development
   - Verify production URL is accessible
   - Check firewall/security settings

### Webhook Processing Errors

1. **Check Logs**:
   - Review application logs
   - Check Clerk webhook logs
   - Look for error messages

2. **Common Errors**:
   - Signature verification failed → Check `CLERK_WEBHOOK_SECRET`
   - Database connection error → Check `DATABASE_URL`
   - Duplicate event → Check idempotency logic

### Resetting Webhook Processing

If webhook events are stuck:

1. **Clear Processed Events** (use with caution):
   ```sql
   DELETE FROM webhook_events 
   WHERE clerk_event_id = 'event_xxx';
   ```

2. **Re-process Event**:
   - Use Clerk's "Resend" feature
   - Or manually trigger action

## Prevention

### Best Practices

1. **Monitor Webhooks**:
   - Set up alerts for webhook failures
   - Regular checks of sync status
   - Log all webhook events

2. **Idempotency**:
   - Always check `webhook_events` table
   - Prevent duplicate processing
   - Handle retries gracefully

3. **Error Handling**:
   - Log all errors with context
   - Return appropriate HTTP status
   - Don't fail silently

### Monitoring Queries

```sql
-- Check for sync issues
SELECT 
  COUNT(*) as total_users,
  COUNT(clerk_user_id) as users_with_clerk_id,
  COUNT(*) - COUNT(clerk_user_id) as missing_clerk_ids
FROM public_users
WHERE email IS NOT NULL;

-- Recent webhook events
SELECT event_type, COUNT(*), MAX(processed_at)
FROM webhook_events
GROUP BY event_type
ORDER BY MAX(processed_at) DESC;
```

## Recovery Procedures

### Full Resync

If major sync failure:

1. **Backup Database**
2. **Run Migration Script**:
   ```bash
   npx tsx scripts/migrate-to-clerk.ts
   ```
3. **Verify All Users**:
   ```sql
   SELECT COUNT(*) FROM public_users WHERE clerk_user_id IS NOT NULL;
   ```

### Partial Resync

For specific users or organizations:

1. Identify affected records
2. Use manual sync procedures above
3. Verify changes

## Support

If sync issues persist:

1. Check Clerk status page
2. Review application logs
3. Check database connectivity
4. Verify environment variables
5. Consult Clerk support if needed



