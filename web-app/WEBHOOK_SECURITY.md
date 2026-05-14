# Webhook Security Best Practices

## Overview

The Mailgun inbound webhook endpoint must be secured to prevent unauthorized access and ensure only legitimate emails are processed.

## Security Measures Implemented

### 1. Webhook Signature Verification

Every webhook request from Mailgun includes:
- `signature`: HMAC-SHA256 signature
- `token`: Random token
- `timestamp`: Request timestamp

**Verification Process**:
```typescript
const encodedToken = crypto
  .createHmac('sha256', MAILGUN_WEBHOOK_SIGNING_KEY)
  .update(timestamp.concat(token))
  .digest('hex');

return encodedToken === signature;
```

**Why this works**:
- Only Mailgun knows the signing key
- Timestamp prevents replay attacks
- Token ensures request authenticity

### 2. Idempotency (Duplicate Prevention)

Each email has a unique Message-ID. Before processing:

```typescript
const existingMessage = await prisma.ticket_messages.findFirst({
  where: { email_message_id: messageId },
});

if (existingMessage) {
  return { status: 'duplicate' }; // Skip processing
}
```

**Benefits**:
- Prevents duplicate ticket creation
- Handles webhook retries gracefully
- Maintains data integrity

### 3. Input Validation

All webhook data is validated:
- Required fields checked
- Type validation
- Sanitization of filenames
- Size limits on attachments

### 4. Error Handling

- Errors are logged but don't expose internal details
- Failed requests return appropriate status codes
- Sensitive information is never logged

## Environment Variables

**Critical**: Never commit these to version control:

```env
MAILGUN_WEBHOOK_SIGNING_KEY=xxx  # Keep secret!
MAILGUN_API_KEY=key-xxx          # Keep secret!
```

## Security Checklist

- [ ] Webhook signing key is set in environment
- [ ] Webhook URL uses HTTPS
- [ ] Signature verification is enabled
- [ ] Idempotency checks are working
- [ ] Error messages don't expose internals
- [ ] Rate limiting is configured (if needed)
- [ ] Webhook endpoint is not publicly listed

## Rate Limiting

Consider adding rate limiting to prevent abuse:

```typescript
// Example: Limit to 100 requests per minute per IP
const rateLimiter = new RateLimiter({
  windowMs: 60 * 1000,
  max: 100,
});
```

## Monitoring

Monitor for:
- Failed signature verifications (potential attacks)
- High error rates
- Unusual email volumes
- Duplicate processing attempts

## Best Practices

1. **Always verify signatures** - Never skip this step
2. **Use HTTPS** - Webhook URL must be HTTPS
3. **Keep signing key secret** - Never expose in logs or code
4. **Implement idempotency** - Prevent duplicate processing
5. **Log security events** - Track failed verifications
6. **Monitor webhook health** - Set up alerts for failures
7. **Regular key rotation** - Rotate signing keys periodically

## Troubleshooting

### Invalid signature errors

- Verify `MAILGUN_WEBHOOK_SIGNING_KEY` is correct
- Check key hasn't been rotated in Mailgun
- Ensure timestamp is within acceptable range

### Webhook not receiving requests

- Verify webhook URL is publicly accessible
- Check firewall rules
- Verify Mailgun route is configured correctly
- Test with Mailgun's webhook testing tool

### Security concerns

- Review webhook logs regularly
- Monitor for suspicious patterns
- Implement additional rate limiting if needed
- Consider IP whitelisting (if Mailgun provides IP ranges)




