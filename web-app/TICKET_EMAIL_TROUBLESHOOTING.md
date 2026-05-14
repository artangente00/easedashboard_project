# Ticket Email System Troubleshooting

## Common Issues and Solutions

### Issue 1: Emails Not Being Received

**Symptoms**:
- Emails sent to support@yourdomain.com are not creating tickets
- No webhook calls in application logs

**Diagnosis**:
1. Check Mailgun logs: **Receiving → Logs**
2. Verify MX records: `dig MX yourdomain.com`
3. Check DNS propagation: Use online MX checker
4. Verify webhook URL is accessible

**Solutions**:
- Verify MX records point to `mxa.mailgun.org` and `mxb.mailgun.org`
- Check DNS propagation (can take up to 48 hours)
- Verify Mailgun inbound route is configured
- Test webhook URL manually: `curl https://yourapp.com/api/webhooks/mailgun/inbound`

### Issue 2: Webhook Signature Verification Failing

**Symptoms**:
- 401 errors in webhook logs
- "Invalid webhook signature" errors

**Diagnosis**:
1. Check `MAILGUN_WEBHOOK_SIGNING_KEY` is set
2. Verify key matches Mailgun dashboard
3. Check key hasn't been rotated

**Solutions**:
- Get correct signing key from Mailgun: **Settings → Webhooks**
- Update environment variable
- Restart application
- Test with Mailgun's webhook testing tool

### Issue 3: Messages Not Threading Correctly

**Symptoms**:
- Replies creating new tickets instead of adding to existing
- Messages in wrong ticket threads

**Diagnosis**:
1. Check Message-IDs are being stored:
   ```sql
   SELECT email_message_id, ticket_id FROM ticket_messages 
   WHERE email_message_id IS NOT NULL 
   ORDER BY created_at DESC LIMIT 10;
   ```
2. Check email headers in Mailgun logs
3. Verify Resend is sending with proper headers

**Solutions**:
- Verify Resend email service is setting Message-ID headers
- Check `email_message_id` is being stored in database
- Review threading logic in `EmailThreadingService`
- Check In-Reply-To and References headers are correct

### Issue 4: Duplicate Messages

**Symptoms**:
- Same email processed multiple times
- Duplicate messages in tickets

**Diagnosis**:
1. Check idempotency logic
2. Review webhook retry logs
3. Check Message-ID uniqueness

**Solutions**:
- Verify Message-ID check is working
- Review Mailgun retry settings
- Check for webhook retries in logs
- Ensure Message-ID is unique per email

### Issue 5: Attachments Not Working

**Symptoms**:
- Attachments not appearing in tickets
- Errors when processing attachments

**Diagnosis**:
1. Check Supabase storage bucket exists: `ticket-attachments`
2. Verify storage policies are set
3. Check attachment file size limits
4. Review attachment handler logs

**Solutions**:
- Verify `ticket-attachments` bucket exists in Supabase
- Check storage policies allow uploads
- Verify file size limits (50MB default)
- Check MIME type restrictions
- Review attachment handler error logs

### Issue 6: Client Not Found Errors

**Symptoms**:
- "No client found for sender email" errors
- Emails not creating tickets

**Diagnosis**:
1. Check if sender email exists in `clients` table
2. Check if sender email exists in `client_contacts` table
3. Verify email matching logic

**Solutions**:
- Add client email to `clients.email` field
- Add contact email to `client_contacts` table
- Update email matching logic if needed
- Consider auto-creating clients for unknown emails (future enhancement)

### Issue 7: Spam Emails Creating Tickets

**Symptoms**:
- Spam emails creating unwanted tickets
- Low-quality tickets from spam

**Diagnosis**:
1. Check spam score in Mailgun logs
2. Review spam filtering settings
3. Check spam score threshold

**Solutions**:
- Enable spam checking in Mailgun route
- Filter by spam score (e.g., reject if > 5)
- Implement additional spam filtering
- Review and adjust spam score threshold

### Issue 8: Outbound Emails Not Sending

**Symptoms**:
- Ticket replies not being sent
- No emails from Resend

**Diagnosis**:
1. Check Resend API key is set
2. Verify Resend account status
3. Check email service logs
4. Review Resend dashboard for errors

**Solutions**:
- Verify `RESEND_API_KEY` is correct
- Check Resend account is active
- Review Resend sending logs
- Verify `EMAIL_FROM` is set correctly
- Check domain verification in Resend

## Debugging Steps

### 1. Check Webhook is Receiving Requests

```bash
# Check application logs
tail -f logs/application.log | grep mailgun

# Or check Vercel logs
vercel logs --follow
```

### 2. Test Webhook Manually

```bash
# Use Mailgun's webhook testing tool
# Or send test webhook:
curl -X POST https://yourapp.com/api/webhooks/mailgun/inbound \
  -F "signature=xxx" \
  -F "token=xxx" \
  -F "timestamp=xxx" \
  -F "from=test@example.com" \
  -F "to=support@yourdomain.com" \
  -F "subject=Test" \
  -F "body-plain=Test message"
```

### 3. Check Database

```sql
-- Check recent ticket messages
SELECT id, ticket_id, direction, source, email_message_id, created_at
FROM ticket_messages
ORDER BY created_at DESC
LIMIT 20;

-- Check threading
SELECT email_message_id, email_in_reply_to, email_references
FROM ticket_messages
WHERE email_message_id IS NOT NULL
ORDER BY created_at DESC
LIMIT 10;
```

### 4. Check Mailgun Logs

1. Go to Mailgun dashboard
2. Navigate to **Receiving → Logs**
3. Filter by recipient email
4. Check delivery status and webhook responses

### 5. Check Resend Logs

1. Go to Resend dashboard
2. Navigate to **Logs**
3. Check email delivery status
4. Review any bounce or error messages

## Monitoring

### Key Metrics to Monitor

1. **Webhook success rate**: Should be > 99%
2. **Email processing time**: Should be < 2 seconds
3. **Threading accuracy**: Should be > 95%
4. **Duplicate rate**: Should be 0%
5. **Attachment processing success**: Should be > 99%

### Alerts to Set Up

- Webhook error rate > 5%
- Email processing time > 5 seconds
- Duplicate messages detected
- High spam score emails
- Attachment processing failures

## Getting Help

If issues persist:

1. Check Mailgun status: https://status.mailgun.com
2. Check Resend status: https://status.resend.com
3. Review application logs
4. Check database for data integrity
5. Test with Mailgun's webhook testing tool
6. Contact support with:
   - Error messages
   - Webhook payload (sanitized)
   - Mailgun log entries
   - Application logs




