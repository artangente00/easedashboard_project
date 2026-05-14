# Mailgun Setup Walkthrough - Step by Step

This guide walks you through each step of setting up Mailgun for inbound email processing.

---

## Step 1: Create Mailgun Account

### 1.1 Sign Up

1. Go to **https://www.mailgun.com**
2. Click **"Sign Up"** or **"Get Started"**
3. Enter your email address and create a password
4. Complete the signup process

### 1.2 Choose a Plan

You'll be prompted to choose a plan:

- **Foundation Plan**: $35/month
  - 50,000 emails/month
  - Recommended for starting out
  - Can upgrade later if needed

- **Scale Plan**: $90/month
  - 100,000 emails/month
  - Choose if you expect high volume

**Recommendation**: Start with Foundation ($35/mo). You can upgrade anytime.

### 1.3 Verify Your Email

1. Check your email inbox for verification email from Mailgun
2. Click the verification link
3. You'll be redirected to the Mailgun dashboard

### 1.4 Navigate to Receiving Routes

1. In the Mailgun dashboard, look for the left sidebar
2. Click **"Receiving"** → **"Routes"**
   - **Important**: We're using Receiving, NOT Sending
   - We only need Mailgun for inbound emails

---

## Step 2: Get Your Mailgun Credentials

### 2.1 Get API Key

1. In Mailgun dashboard, go to **"Sending"** → **"API Keys"**
2. You'll see your **Private API Key** (starts with `key-`)
3. Click the **eye icon** or **"Show"** to reveal it
4. **Copy this key** - you'll need it for environment variables
   - Example: `key-1234567890abcdef1234567890abcdef`

### 2.2 Get Your Domain

1. Go to **"Receiving"** → **"Routes"**
2. Mailgun will show your domain (or you may need to add one)
3. It will look like: `mg.yourdomain.com` or `sandbox123.mailgun.org` (for testing)
4. **Note this domain** - you'll need it for environment variables

### 2.3 Get Webhook Signing Key

1. Go to **"Settings"** → **"Webhooks"** (or **"API"** → **"Webhooks"**)
2. Find **"Webhook Signing Key"**
3. **Copy this key** - you'll need it for webhook security
   - Example: `1234567890abcdef1234567890abcdef`

**Important**: Keep these credentials secure! Don't commit them to version control.

---

## Step 3: Configure DNS Records

This step tells your domain to route incoming emails to Mailgun.

### 3.1 Find Your DNS Provider

Your DNS is managed by whoever hosts your domain. Common providers:
- **Cloudflare**
- **GoDaddy**
- **Namecheap**
- **Google Domains**
- **AWS Route 53**

### 3.2 Add MX Records

You need to add **2 MX records** to your domain:

#### MX Record 1:
- **Type**: MX
- **Name**: `@` (or your domain name, like `yourdomain.com`)
- **Priority**: `10`
- **Value/Target**: `mxa.mailgun.org`

#### MX Record 2:
- **Type**: MX
- **Name**: `@` (same as above)
- **Priority**: `10`
- **Value/Target**: `mxb.mailgun.org`

### 3.3 Example: Cloudflare

1. Log into Cloudflare
2. Select your domain
3. Go to **"DNS"** → **"Records"**
4. Click **"Add record"**
5. Configure:
   - **Type**: MX
   - **Name**: `@`
   - **Priority**: `10`
   - **Mail server**: `mxa.mailgun.org`
   - **TTL**: Auto
6. Click **"Save"**
7. Repeat for `mxb.mailgun.org`

### 3.4 Example: GoDaddy

1. Log into GoDaddy
2. Go to **"My Products"** → **"DNS"**
3. Scroll to **"MX Records"**
4. Click **"Add"**
5. Configure:
   - **Type**: MX
   - **Name**: `@`
   - **Priority**: `10`
   - **Value**: `mxa.mailgun.org`
6. Click **"Save"**
7. Repeat for `mxb.mailgun.org`

### 3.5 Verify DNS Propagation

After adding MX records, verify they're working:

**Option 1: Online Tool**
1. Go to **https://mxtoolbox.com/SuperTool.aspx**
2. Enter your domain name
3. Select **"MX Lookup"**
4. Click **"MX Lookup"**
5. You should see:
   - `mxa.mailgun.org` (priority 10)
   - `mxb.mailgun.org` (priority 10)

**Option 2: Command Line**
```bash
dig MX yourdomain.com
```

You should see both Mailgun MX records.

**Note**: DNS changes can take 5 minutes to 48 hours to propagate. Usually it's within 1-2 hours.

### 3.6 Optional: Update SPF Record

If you have an SPF record, you can add Mailgun to it:

**Current SPF** (if you have Resend):
```
v=spf1 include:_spf.resend.com ~all
```

**Updated SPF** (with both Resend and Mailgun):
```
v=spf1 include:mailgun.org include:_spf.resend.com ~all
```

**Note**: This is optional. SPF is mainly for outbound email authentication. Since we're only using Mailgun for inbound, you can skip this if you want.

---

## Step 4: Set Environment Variables

### 4.1 Local Development (.env.local)

1. Open your project: `/Users/timothypfund/Desktop/BSA Risk Assessment/web-app`
2. Create or edit `.env.local` file
3. Add these variables:

```env
# Mailgun Configuration (Inbound Only)
MAILGUN_API_KEY=key-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
MAILGUN_DOMAIN=mg.yourdomain.com
MAILGUN_WEBHOOK_SIGNING_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
MAILGUN_WEBHOOK_URL=http://localhost:3000/api/webhooks/mailgun/inbound

# Resend Configuration (Outbound - Keep Existing)
RESEND_API_KEY=re_xxx
RESEND_FROM_EMAIL=support@yourdomain.com

# Email Configuration
EMAIL_FROM=support@yourdomain.com
EMAIL_DOMAIN=yourdomain.com
SUPPORT_EMAIL_PATTERN=support+{ticketId}@yourdomain.com
```

**Replace**:
- `key-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` with your actual Mailgun API key
- `mg.yourdomain.com` with your Mailgun domain
- `xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` with your webhook signing key
- `http://localhost:3000` with your local dev URL (or use ngrok for testing)
- Keep your existing Resend values

### 4.2 Production (Vercel)

1. Go to **https://vercel.com**
2. Select your project
3. Go to **"Settings"** → **"Environment Variables"**
4. Add each variable:

**For Production, Preview, and Development environments:**

1. Click **"Add New"**
2. Add `MAILGUN_API_KEY`:
   - **Name**: `MAILGUN_API_KEY`
   - **Value**: `key-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` (your actual key)
   - **Environments**: Production, Preview, Development
   - Click **"Save"**

3. Add `MAILGUN_DOMAIN`:
   - **Name**: `MAILGUN_DOMAIN`
   - **Value**: `mg.yourdomain.com` (your Mailgun domain)
   - **Environments**: Production, Preview, Development
   - Click **"Save"**

4. Add `MAILGUN_WEBHOOK_SIGNING_KEY`:
   - **Name**: `MAILGUN_WEBHOOK_SIGNING_KEY`
   - **Value**: `xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` (your signing key)
   - **Environments**: Production, Preview, Development
   - Click **"Save"**

5. Add `MAILGUN_WEBHOOK_URL`:
   - **Name**: `MAILGUN_WEBHOOK_URL`
   - **Value**: `https://yourapp.vercel.app/api/webhooks/mailgun/inbound` (your production URL)
   - **Environments**: Production, Preview, Development
   - Click **"Save"**

6. Verify existing Resend variables are set:
   - `RESEND_API_KEY`
   - `RESEND_FROM_EMAIL`
   - `EMAIL_FROM`
   - `EMAIL_DOMAIN`

### 4.3 Restart Your Application

After adding environment variables:

**Local**:
```bash
# Stop your dev server (Ctrl+C)
# Restart it
npm run dev
```

**Vercel**:
- Environment variables are automatically applied
- You may need to redeploy:
  ```bash
  vercel --prod
  ```

---

## Step 5: Configure Mailgun Inbound Route

This tells Mailgun where to forward incoming emails.

### 5.1 Create Inbound Route

1. In Mailgun dashboard, go to **"Receiving"** → **"Routes"**
2. Click **"Create Route"** or **"Add Route"**

### 5.2 Configure Route Filter

**Option 1: Single Email Address** (Recommended for start)
- **Filter Expression**: `match_recipient("support@yourdomain.com")`
- This will catch emails sent to `support@yourdomain.com`

**Option 2: Pattern Matching** (For ticket-specific emails)
- **Filter Expression**: `match_recipient("support+*@yourdomain.com")`
- This will catch emails like `support+{ticketId}@yourdomain.com`

**Option 3: All Emails** (For testing)
- **Filter Expression**: `match_recipient("@yourdomain.com")`
- This will catch ALL emails to your domain (use carefully!)

**Recommendation**: Start with Option 1 (`support@yourdomain.com`)

### 5.3 Configure Route Action

1. In the **"Actions"** section, select **"Forward"**
2. Enter your webhook URL:
   - **Local testing**: Use ngrok URL (see Step 6)
   - **Production**: `https://yourapp.vercel.app/api/webhooks/mailgun/inbound`

**Example**:
```
https://yourapp.vercel.app/api/webhooks/mailgun/inbound
```

### 5.4 Enable Spam Checking (Optional but Recommended)

1. Check **"Enable spam checking"** or **"Spam filter"**
2. This will help filter out spam emails

### 5.5 Save the Route

1. Click **"Create Route"** or **"Save"**
2. You should see the route listed in your routes

### 5.6 Test the Route

Mailgun provides a testing tool:

1. In the route you just created, look for **"Test"** or **"Send Test"**
2. Or go to **"Receiving"** → **"Logs"**
3. Send a test email to `support@yourdomain.com`
4. Check the logs to see if Mailgun received it

---

## Step 6: Test the Integration

### 6.1 Local Testing with Ngrok

For local development, you need to expose your local server:

1. **Install ngrok** (if not already):
   ```bash
   npm install -g ngrok
   # Or download from https://ngrok.com
   ```

2. **Start your local server**:
   ```bash
   cd "/Users/timothypfund/Desktop/BSA Risk Assessment/web-app"
   npm run dev
   ```

3. **Start ngrok** (in a new terminal):
   ```bash
   ngrok http 3000
   ```

4. **Copy the ngrok URL**:
   - You'll see something like: `https://abc123.ngrok.io`
   - Copy this URL

5. **Update Mailgun route**:
   - Go to Mailgun → Receiving → Routes
   - Edit your route
   - Update the webhook URL to: `https://abc123.ngrok.io/api/webhooks/mailgun/inbound`
   - Save

6. **Update local .env.local**:
   ```env
   MAILGUN_WEBHOOK_URL=https://abc123.ngrok.io/api/webhooks/mailgun/inbound
   ```

### 6.2 Send Test Email

1. **Send an email** to `support@yourdomain.com` from any email client
2. **Subject**: "Test Ticket"
3. **Body**: "This is a test email for ticket system"

### 6.3 Check Mailgun Logs

1. Go to Mailgun dashboard → **"Receiving"** → **"Logs"**
2. You should see:
   - Email received
   - Webhook called
   - Response status (should be 200)

### 6.4 Check Application Logs

**Local**:
- Check your terminal where `npm run dev` is running
- Look for webhook processing logs

**Production**:
```bash
vercel logs --follow
```

Or check Vercel dashboard → **"Deployments"** → **"Functions"** → **"Logs"**

### 6.5 Verify Ticket Creation

1. **Check your database**:
   ```sql
   SELECT * FROM tickets ORDER BY created_at DESC LIMIT 5;
   ```

2. **Or check your application**:
   - Go to `/portal/tickets` or your tickets page
   - You should see the new ticket created from the email

### 6.6 Test Threading

1. **Create a ticket via portal** (or use the email you just sent)
2. **Reply to the email** that was sent (from Resend)
3. **Check the ticket** - your reply should appear as a new message in the same ticket
4. **Verify threading** - all messages should be in the same ticket thread

### 6.7 Test Attachments

1. **Send an email with an attachment** to `support@yourdomain.com`
2. **Check the ticket** - attachment should appear
3. **Verify in Supabase Storage** - file should be in `ticket-attachments` bucket

---

## Step 7: Verify Everything Works

### 7.1 Checklist

- [ ] Mailgun account created and verified
- [ ] MX records added and propagated
- [ ] Environment variables set (local and production)
- [ ] Mailgun inbound route configured
- [ ] Webhook URL is accessible (tested with ngrok or production)
- [ ] Test email creates a ticket
- [ ] Reply to email adds message to existing ticket
- [ ] Threading works correctly
- [ ] Attachments are processed (if tested)

### 7.2 Common Issues

**Emails not received**:
- Check MX records: `dig MX yourdomain.com`
- Verify DNS propagation (can take up to 48 hours)
- Check Mailgun logs for delivery errors

**Webhook not called**:
- Verify webhook URL is publicly accessible
- Check webhook signature verification
- Review application logs for errors

**Threading not working**:
- Verify Resend is sending with Message-ID headers
- Check database: `SELECT email_message_id FROM ticket_messages WHERE email_message_id IS NOT NULL;`
- Review email headers in Mailgun logs

**See `TICKET_EMAIL_TROUBLESHOOTING.md` for more help**

---

## Step 8: Production Deployment

### 8.1 Final Checks

Before going live:

1. **Verify production environment variables** are set in Vercel
2. **Update Mailgun route** to use production webhook URL
3. **Test with production URL** (not just local)
4. **Monitor Mailgun logs** for first few emails
5. **Check application logs** for any errors

### 8.2 Go Live

1. **Update Mailgun route** webhook URL to production:
   ```
   https://yourapp.vercel.app/api/webhooks/mailgun/inbound
   ```

2. **Send a test email** to production
3. **Verify ticket is created**
4. **Monitor for 24 hours** to ensure everything works

### 8.3 Monitoring

Set up monitoring for:
- Webhook success rate (should be > 99%)
- Email processing time (should be < 2 seconds)
- Error rates (should be minimal)
- Threading accuracy (should be > 95%)

---

## Next Steps After Setup

1. **Train your team** on the new email ticket system
2. **Set up email templates** (if needed)
3. **Configure spam filtering** thresholds
4. **Set up alerts** for webhook failures
5. **Document your email addresses** (support@yourdomain.com, etc.)

---

## Need Help?

- **Mailgun Status**: https://status.mailgun.com
- **Mailgun Docs**: https://documentation.mailgun.com
- **Troubleshooting Guide**: See `TICKET_EMAIL_TROUBLESHOOTING.md`
- **Email Threading**: See `EMAIL_THREADING.md`
- **Security**: See `WEBHOOK_SECURITY.md`

---

**Congratulations!** Your Mailgun inbound email system is now set up! 🎉




