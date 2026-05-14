# Email Setup Guide

## Email Service Configuration

The application uses **Resend** for sending transactional emails (password delivery, password resets, etc.).

## Step 1: Get Resend API Key

1. Go to [resend.com](https://resend.com) and sign up for a free account
2. Navigate to **API Keys** in your dashboard
3. Click **Create API Key**
4. Give it a name (e.g., "Audit Suite Production")
5. Copy the API key (starts with `re_`)

## Step 2: Add Environment Variables

### Local Development (.env.local)

Add to your `web-app/.env.local` file:

```env
# Resend Email Service
RESEND_API_KEY=re_your_api_key_here
RESEND_FROM_EMAIL=noreply@yourdomain.com

# Optional: Custom app URL (defaults to Vercel URL)
NEXT_PUBLIC_APP_URL=http://localhost:3003
```

### Vercel Production

1. Go to your Vercel project dashboard
2. Navigate to **Settings** → **Environment Variables**
3. Add these variables for **Production**, **Preview**, and **Development**:
   - `RESEND_API_KEY` → Your Resend API key
   - `RESEND_FROM_EMAIL` → Your verified sender email (e.g., `noreply@yourdomain.com`)
   - `NEXT_PUBLIC_APP_URL` → Your production URL (e.g., `https://compliance-jowpixjb8-ease-compliance-advisors.vercel.app`)

## Step 3: Verify Your Domain (Optional but Recommended)

1. In Resend dashboard, go to **Domains**
2. Add your domain (e.g., `yourdomain.com`)
3. Add the DNS records Resend provides
4. Wait for verification (usually a few minutes)
5. Use your verified domain in `RESEND_FROM_EMAIL`

**Note:** You can use `onboarding@resend.dev` for testing without domain verification, but it's limited.

## Step 4: Test Email Sending

1. Create a new user in the app
2. Check if the password email is sent
3. Check Resend dashboard → **Logs** to see email status

## Email Features

### ✅ Implemented

- **Welcome Email with Password**: Sent when creating a new user
- **Password Reset Email**: Sent when admin resets a user's password
- **Professional HTML Templates**: Branded email templates
- **Fallback to Manual Sharing**: If email fails, password is shown in UI

### Email Templates

1. **Welcome Email** (`sendPasswordEmail`)
   - Includes temporary password
   - Login link
   - Security notice
   - Professional branding

2. **Password Reset Email** (`sendPasswordResetEmail`)
   - Password reset link
   - Expiration notice
   - Security warnings

## How It Works

### User Creation Flow

1. Admin creates user → System generates password
2. **Email sent automatically** (if `RESEND_API_KEY` is set)
3. If email succeeds → User receives password via email
4. If email fails → Password shown in modal for admin to share

### Password Reset Flow

1. Admin clicks reset password → System generates new password
2. **Email sent automatically** with new password
3. If email succeeds → User receives new password via email
4. If email fails → Password shown in modal for admin to share

## Troubleshooting

**Emails not sending:**
- Check `RESEND_API_KEY` is set correctly
- Verify API key is active in Resend dashboard
- Check Resend logs for error messages
- Ensure `RESEND_FROM_EMAIL` is verified (or use `onboarding@resend.dev` for testing)

**"Email failed" message:**
- Check browser console for detailed errors
- Verify Resend API key has correct permissions
- Check Resend dashboard for rate limits or issues

**Email goes to spam:**
- Verify your domain in Resend
- Use a verified sender email
- Add SPF/DKIM records (Resend provides these)

## Alternative Email Services

If you prefer a different email service, you can modify `lib/email.ts`:

- **SendGrid**: Popular, good free tier
- **Mailgun**: Developer-friendly
- **AWS SES**: Cost-effective at scale
- **Postmark**: Great for transactional emails

## Free Tier Limits

**Resend Free Tier:**
- 3,000 emails/month
- 100 emails/day
- Perfect for small to medium teams

**Upgrade when needed:**
- Resend Pro: $20/month for 50,000 emails
- Scales automatically as you grow








