# Fireflies.ai Integration Setup Guide

This guide will help you set up the Fireflies.ai integration to automatically import Teams meeting transcripts into Compliance Huddle meetings.

## Overview

The Fireflies.ai integration automatically:
- Receives webhooks when Fireflies processes Teams meetings
- Matches meetings to clients by participant email addresses
- Creates Compliance Huddle meetings with transcripts, action items, and agenda topics
- Stores unmatched meetings for manual review and assignment

## Prerequisites

1. A Fireflies.ai account with API access
2. Microsoft Teams integration configured in Fireflies
3. Access to your application's environment variables

## Step 1: Get Fireflies API Credentials

1. Log in to your Fireflies.ai account
2. Navigate to **Settings** → **Integrations** → **API**
3. Generate or copy your **API Key**
4. Note the **Webhook Secret** (if available for signature verification)

## Step 2: Configure Environment Variables

### Local Development (.env.local)

Add to your `web-app/.env.local` file:

```env
# Fireflies.ai Configuration
FIREFLIES_API_KEY=your_fireflies_api_key_here
FIREFLIES_WEBHOOK_SECRET=your_webhook_secret_here
FIREFLIES_WEBHOOK_URL=http://localhost:3000/api/webhooks/fireflies
```

**Replace**:
- `your_fireflies_api_key_here` with your actual Fireflies API key
- `your_webhook_secret_here` with your webhook secret (if available)
- `http://localhost:3000` with your local development URL (or use ngrok for testing)

### Production (Vercel)

1. Go to **https://vercel.com**
2. Select your project
3. Go to **"Settings"** → **"Environment Variables"**
4. Add each variable for **Production**, **Preview**, and **Development** environments:

   - `FIREFLIES_API_KEY`: Your Fireflies API key
   - `FIREFLIES_WEBHOOK_SECRET`: Your webhook secret
   - `FIREFLIES_WEBHOOK_URL`: Your production webhook URL (e.g., `https://yourdomain.com/api/webhooks/fireflies`)

## Step 3: Configure Fireflies Webhook

1. Log in to your Fireflies.ai account
2. Navigate to **Settings** → **Integrations** → **Webhooks**
3. Click **"Add Webhook"** or **"Create Webhook"**
4. Configure the webhook:
   - **URL**: `https://yourdomain.com/api/webhooks/fireflies` (or your local URL for testing)
   - **Events**: Select "transcription_ready" or "meeting_completed" (check Fireflies documentation for exact event names)
   - **Secret**: Use the same secret you set in `FIREFLIES_WEBHOOK_SECRET`
5. Save the webhook configuration

### Testing Webhook (Local Development)

For local testing, use a tool like [ngrok](https://ngrok.com/) to expose your local server:

```bash
ngrok http 3000
```

Then use the ngrok URL in Fireflies webhook configuration:
```
https://your-ngrok-url.ngrok.io/api/webhooks/fireflies
```

## Step 4: Run Database Migrations

The integration requires database tables for Compliance Huddle meetings and unmatched meetings.

1. Run the migrations in Supabase SQL Editor:

   - Migration 084: `web-app/supabase/migrations/084_add_compliance_huddle_tables.sql`
   - Migration 085: `web-app/supabase/migrations/085_add_fireflies_unmatched_meetings.sql`

2. Regenerate Prisma Client:

   ```bash
   cd web-app
   npx prisma generate
   ```

3. Restart your development server:

   ```bash
   npm run dev
   ```

## Step 5: Verify Integration

### Test Webhook Endpoint

1. Visit `https://yourdomain.com/api/webhooks/fireflies` (should return a status message)
2. Check Fireflies webhook logs to verify webhook delivery

### Test Meeting Import

1. Have a Teams meeting with Fireflies recording enabled
2. Wait for Fireflies to process the meeting
3. Check Compliance Huddle for the client to see if the meeting was automatically imported

### Test Manual Processing

1. If a meeting couldn't be matched, it will appear in `/fireflies/unmatched`
2. Navigate to the Unmatched Meetings page
3. Review and assign meetings to clients manually

## How It Works

### Automatic Matching

When Fireflies processes a meeting:

1. **Webhook Received**: Fireflies sends a webhook to `/api/webhooks/fireflies`
2. **Extract Participants**: System extracts participant email addresses from the meeting
3. **Match Client**: System matches participants to clients by:
   - `client_contacts.email`
   - `clients.primary_contact_email`
   - `clients.email`
4. **Create Meeting**: If a match is found, creates a Compliance Huddle meeting with:
   - Full transcript/summary
   - Action items (if extracted by Fireflies)
   - Agenda topics (if available)
   - Meeting metadata (date, participants, Fireflies link)

### Manual Processing

If no client match is found:

1. Meeting is stored in `fireflies_unmatched_meetings` table
2. Admin can view unmatched meetings at `/fireflies/unmatched`
3. Admin can assign meetings to clients manually
4. System creates Compliance Huddle meeting upon assignment

## Accessing Unmatched Meetings

Navigate to: **`/fireflies/unmatched`**

From this page you can:
- View all unmatched meetings
- Filter by date range
- Search meetings
- Assign meetings to clients
- Dismiss meetings (mark as processed without importing)

## Accessing Imported Meetings

Imported meetings appear in the **Compliance Huddle** tool for each client:

1. Navigate to a client profile
2. Go to the Compliance Huddle tab/tool
3. View imported meetings with full transcripts and action items

## Troubleshooting

### Meetings Not Importing

1. **Check Webhook Delivery**:
   - Check Fireflies webhook logs for delivery status
   - Verify webhook URL is correct and accessible

2. **Check Client Matching**:
   - Ensure client contacts have email addresses
   - Verify participant emails match client contact emails
   - Check unmatched meetings page for meetings that couldn't be matched

3. **Check Logs**:
   - Review server logs for webhook processing errors
   - Check browser console for frontend errors

### Duplicate Meetings

The system prevents duplicates by checking `fireflies_meeting_id` before creating meetings. If you see duplicates:

1. Check for multiple webhook deliveries in Fireflies logs
2. Verify idempotency check is working in webhook handler

### Signature Verification Errors

If webhook signature verification fails:

1. Verify `FIREFLIES_WEBHOOK_SECRET` matches the secret in Fireflies
2. Check Fireflies documentation for signature verification method
3. Temporarily disable verification for testing (not recommended for production)

## API Endpoints

- `POST /api/webhooks/fireflies` - Webhook endpoint for Fireflies
- `GET /api/clients/[id]/compliance-huddle/meetings` - Get Compliance Huddle meetings for a client
- `POST /api/clients/[id]/compliance-huddle/meetings` - Create a Compliance Huddle meeting
- `GET /api/fireflies/unmatched` - Get unmatched meetings
- `POST /api/fireflies/unmatched` - Assign unmatched meeting to client
- `GET /api/fireflies/unmatched/[meetingId]` - Get unmatched meeting details
- `DELETE /api/fireflies/unmatched/[meetingId]` - Dismiss unmatched meeting

## Future Enhancements

- Content analysis for auto-linking compliance items
- Auto-extract agenda topics from transcript using NLP
- Bulk processing of unmatched meetings
- Meeting search/filtering by Fireflies meeting ID
- Bi-directional sync (edits in Compliance Huddle sync back to Fireflies)

## Support

For issues or questions:
1. Check Fireflies.ai documentation: https://docs.fireflies.ai
2. Review application logs
3. Contact your system administrator

