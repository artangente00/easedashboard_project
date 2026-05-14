# Email Threading System

## Overview

The ticket system uses **standard email headers** to maintain perfect threading across both Resend (outbound) and Mailgun (inbound). This ensures all email conversations stay organized in the correct ticket thread.

## How Threading Works

### Email Headers Used

1. **Message-ID**: Unique identifier for each email message
2. **In-Reply-To**: References the Message-ID of the message being replied to
3. **References**: Contains all Message-IDs in the conversation thread

### Threading Flow

#### Outbound Flow (Resend)

1. When sending a ticket reply via Resend:
   - Generate Message-ID: `<ticket-{ticketId}-{timestamp}-{random}@domain.com>`
   - Set In-Reply-To: Last message's Message-ID in the thread
   - Build References: All previous Message-IDs in the thread
   - Store Message-ID in `ticket_messages.email_message_id`
   - Send email via Resend with these headers

#### Inbound Flow (Mailgun)

1. When receiving an email via Mailgun:
   - Extract Message-ID, In-Reply-To, and References from email headers
   - Query database for matching Message-ID in `ticket_messages.email_message_id`
   - Match strategies (in order):
     - **Strategy 1**: In-Reply-To matches existing `email_message_id` → Find ticket
     - **Strategy 2**: Message-ID matches existing `email_message_id` → Find ticket (duplicate check)
     - **Strategy 3**: References header contains any existing `email_message_id` → Find ticket
     - **Strategy 4**: Extract ticket ID from email address pattern (`support+{ticketId}@domain`)
     - **Strategy 5**: Subject-based matching (fallback)
   - If match found: Add message to existing ticket
   - If no match: Create new ticket

## Thread Matching Strategies

### Strategy 1: In-Reply-To Matching (Primary)

Most reliable method. When a user replies to an email:

```
In-Reply-To: <ticket-abc123-1234567890-xyz@domain.com>
```

The system searches for this Message-ID in `ticket_messages.email_message_id` and finds the associated ticket.

### Strategy 2: Message-ID Matching

Used for duplicate detection and exact matching:

```
Message-ID: <ticket-abc123-1234567890-xyz@domain.com>
```

### Strategy 3: References Header Matching

The References header contains all Message-IDs in the thread:

```
References: <msg1@domain.com> <msg2@domain.com> <msg3@domain.com>
```

The system checks each Message-ID in the References header to find a match.

### Strategy 4: Email Address Pattern Matching

For emails sent to `support+{ticketId}@domain.com`:

```
To: support+abc123-def456-ghi789@domain.com
```

The system extracts the ticket ID from the email address.

### Strategy 5: Subject-Based Matching (Fallback)

If threading headers are missing, the system tries:

1. Extract ticket ID from subject: `[Ticket #abc123-def456-ghi789]`
2. Fuzzy match by subject and sender (within 24 hours)

## Database Schema

Threading information is stored in `ticket_messages`:

```sql
email_message_id      TEXT    -- Message-ID from email
email_in_reply_to     TEXT    -- In-Reply-To header
email_references      TEXT    -- References header
```

## Thread Integrity

### Duplicate Prevention

- Check Message-ID before processing
- If Message-ID already exists in database, skip processing
- Prevents duplicate messages from webhook retries

### Out-of-Order Emails

- Messages are stored with their original Message-ID
- Threading works even if emails arrive out of order
- References header ensures all messages link correctly

### Email Loops

- System detects potential loops
- Prevents infinite email chains
- Logs warnings for suspicious patterns

## Testing Threading

### Test Scenario 1: Basic Threading

1. Create ticket via portal → Resend sends email with Message-ID
2. Reply via email → Mailgun receives, matches by In-Reply-To
3. Reply via portal → Resend sends, matches by References
4. Reply via email again → Mailgun receives, matches by In-Reply-To

**Expected**: All messages appear in the same ticket thread

### Test Scenario 2: Email Address Pattern

1. Create ticket → Get ticket ID
2. Send email to `support+{ticketId}@domain.com`
3. **Expected**: Message added to correct ticket

### Test Scenario 3: Subject Fallback

1. Create ticket with subject "Help with login"
2. Send email with subject "Re: Help with login" (no threading headers)
3. **Expected**: Message matched by subject and added to ticket

## Troubleshooting

### Messages not threading correctly

1. Check Message-IDs are being stored:
   ```sql
   SELECT email_message_id, ticket_id FROM ticket_messages WHERE email_message_id IS NOT NULL;
   ```

2. Check email headers in Mailgun logs
3. Verify Resend is sending with proper headers
4. Review application logs for threading decisions

### Duplicate messages

- Check idempotency: Message-ID should prevent duplicates
- Review webhook logs for retries
- Check Mailgun retry settings

### Messages going to wrong ticket

- Verify In-Reply-To header is correct
- Check References header contains correct Message-IDs
- Review subject-based matching logic
- Check email address pattern matching

## Best Practices

1. **Always generate Message-ID** for outbound emails
2. **Store Message-ID** in database immediately after sending
3. **Build References header** with all previous Message-IDs
4. **Set In-Reply-To** to the last message's Message-ID
5. **Verify webhook signature** to prevent spoofing
6. **Log threading decisions** for debugging

## Architecture

```
Outbound (Resend):
Ticket → Generate Message-ID → Store in DB → Send with headers

Inbound (Mailgun):
Email → Extract headers → Query DB by Message-ID → Match ticket → Store message
```

Both services use the same database table (`ticket_messages`) to maintain thread continuity.




