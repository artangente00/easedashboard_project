# Mailgun Inbound Email Setup Guide

This guide will help you set up Mailgun for receiving inbound emails for the ticket system.

## Overview

Mailgun handles **inbound emails only**. Outbound emails continue to use Resend (no changes needed).

## Step 1: Create Mailgun Account

1. Go to [mailgun.com](https://www.mailgun.com) and sign up
2. Choose plan:
   - **Foundation**: $35/mo (50k emails) - Recommended for start
   - **Scale**: $90/mo (100k emails) - For high volume
3. Verify your email address
4. Navigate to **Receiving → Routes** (not Sending → Domains)

## Step 2: Configure DNS Records

You need to add MX records to your domain to receive emails via Mailgun.

### MX Records (Required)

Add these MX records to your domain's DNS:

```
Priority: 10, Host: mxa.mailgun.org
Priority: 10, Host: mxb.mailgun.org
```

**Where to add**: Your domain registrar or DNS provider (e.g., Cloudflare, GoDaddy, Namecheap)

**Example** (Cloudflare):
1. Go to DNS settings
2. Add MX record:
   - Name: `@` (or your domain)
   - Priority: `10`
   - Mail server: `mxa.mailgun.org`
3. Add second MX record:
   - Name: `@`
   - Priority: `10`
   - Mail server: `mxb.mailgun.org`

### SPF Record (Optional, for spam checking)

You can add Mailgun to your existing SPF record. If you already have Resend in your SPF:

```
v=spf1 include:mailgun.org include:_spf.resend.com ~all
```

Or if you don't have an SPF record yet:

```
v=spf1 include:mailgun.org ~all
```

**Note**: This is separate from Resend's SPF record. Both can coexist.

## Step 3: Get Mailgun Credentials

1. In Mailgun dashboard, go to **Sending → API Keys**
2. Copy your **Private API Key** (starts with `key-`)
3. Go to **Receiving → Routes**
4. Note your **Domain** (e.g., `mg.yourdomain.com`)
5. Go to **Settings → Webhooks**
6. Copy your **Webhook Signing Key**

## Step 4: Configure Environment Variables

Add to your `.env.local` and production environment:

```env
# Mailgun Configuration (Inbound Only)
MAILGUN_API_KEY=key-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
MAILGUN_DOMAIN=mg.yourdomain.com
MAILGUN_WEBHOOK_SIGNING_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
MAILGUN_WEBHOOK_URL=https://yourapp.com/api/webhooks/mailgun/inbound

# Resend Configuration (Outbound - Keep Existing)
RESEND_API_KEY=re_xxx
RESEND_FROM_EMAIL=support@yourdomain.com

# Email Configuration
EMAIL_FROM=support@yourdomain.com
EMAIL_DOMAIN=yourdomain.com
SUPPORT_EMAIL_PATTERN=support+{ticketId}@yourdomain.com
```

## Step 5: Configure Mailgun Inbound Route

1. In Mailgun dashboard, go to **Receiving → Routes**
2. Click **Create Route**
3. Configure the route:
   - **Filter**: `match_recipient("support@yourdomain.com")`
     - Or use a pattern: `match_recipient("support+*@yourdomain.com")` to catch all support+ emails
   - **Action**: `forward("https://yourapp.com/api/webhooks/mailgun/inbound")`
   - **Spam Check**: Enable (optional, recommended)
4. Click **Create Route**

## Step 6: Test the Setup

1. Send a test email to `support@yourdomain.com` (or your configured email)
2. Check Mailgun logs: **Receiving → Logs**
3. Check your application logs for webhook processing
4. Verify a ticket was created or message was added

## Troubleshooting

### Emails not being received

- Check MX records are correctly configured (use `dig MX yourdomain.com` or online MX checker)
- Verify DNS propagation (can take up to 48 hours, usually much faster)
- Check Mailgun logs for delivery errors

### Webhook not receiving emails

- Verify webhook URL is publicly accessible
- Check webhook signature verification is working
- Review application logs for errors
- Test webhook with Mailgun's webhook testing tool

### Threading not working

- Verify Resend is sending emails with proper Message-ID headers
- Check that Message-IDs are being stored in database
- Review email headers in Mailgun logs

## Important Notes

- **Resend continues handling outbound** - No changes needed to outbound email flow
- **Mailgun only handles inbound** - MX records point to Mailgun
- **Both services can coexist** - They use different DNS records (MX for inbound, SPF for outbound)
- **Threading works across both** - Standard email headers (Message-ID, In-Reply-To, References) work with both services

## Next Steps

After setup:
1. Test sending an email to support@yourdomain.com
2. Verify ticket creation works
3. Test replying to a ticket email
4. Verify threading works correctly
5. Monitor Mailgun logs for any issues




