# Webhook Setup Guide for Clerk

## Step 2: Set Up Webhook Endpoint

### Prerequisites

1. **Your dev server must be running** on port 3000
2. **ngrok installed** (for local development)

---

## Option A: Using ngrok (Local Development)

### Step 1: Install ngrok (if not installed)

**macOS:**
```bash
brew install ngrok
```

**Or download from:** https://ngrok.com/download

**Or sign up for free account:** https://dashboard.ngrok.com/signup
- Free account gives you a persistent URL
- After signup, get your authtoken and run: `ngrok config add-authtoken YOUR_TOKEN`

### Step 2: Start ngrok Tunnel

1. **Make sure your dev server is running:**
   ```bash
   cd web-app
   npm run dev
   ```
   Should be running on http://localhost:3000

2. **In a new terminal, start ngrok:**
   ```bash
   ngrok http 3000
   ```

3. **Copy the Forwarding URL:**
   - You'll see something like: `https://abc123.ngrok.io`
   - Copy this URL (it's your public URL)

### Step 3: Configure Webhook in Clerk Dashboard

1. **Go to Clerk Dashboard:**
   - Visit: https://dashboard.clerk.com
   - Select your application
   - Click **"Webhooks"** in the left sidebar
   - Or go to: https://dashboard.clerk.com/last-active?path=webhooks

2. **Create New Endpoint:**
   - Click **"Add Endpoint"** button
   - Enter your webhook URL:
     ```
     https://your-ngrok-url.ngrok.io/api/webhooks/clerk
     ```
     Replace `your-ngrok-url.ngrok.io` with your actual ngrok URL

3. **Select Events:**
   - Check these 8 events:
     - ✅ `user.created`
     - ✅ `user.updated`
     - ✅ `user.deleted`
     - ✅ `organization.created`
     - ✅ `organization.updated`
     - ✅ `organization.deleted`
     - ✅ `organizationMembership.created`
     - ✅ `organizationMembership.deleted`

4. **Save:**
   - Click **"Save"** or **"Create"**

5. **Copy Signing Secret:**
   - After creating, you'll see a **"Signing Secret"**
   - It starts with `whsec_`
   - Click the **copy icon** or **"Copy"** button
   - **IMPORTANT:** Add this to your `.env.local` file:
     ```env
     CLERK_WEBHOOK_SECRET=whsec_...
     ```

6. **Restart Dev Server:**
   - Stop your dev server (Ctrl+C)
   - Restart it: `npm run dev`
   - This ensures the new env variable is loaded

### Step 4: Test Webhook

1. **Check Webhook Status:**
   - In Clerk Dashboard → Webhooks
   - You should see your endpoint listed
   - Status should show as active/healthy

2. **Test by Creating a User:**
   - Go to Clerk Dashboard → Users
   - Create a test user
   - Check webhook logs in Clerk Dashboard
   - Should show successful delivery

---

## Option B: Production Setup (When Deployed)

1. Go to Clerk Dashboard → Webhooks
2. Click **"Add Endpoint"**
3. Enter production URL: `https://yourdomain.com/api/webhooks/clerk`
4. Select the same 8 events
5. Copy signing secret and add to production environment variables

---

## Troubleshooting

### ngrok URL changes every time?
- **Free ngrok:** URL changes each time you restart
- **Solution:** Sign up for free ngrok account to get persistent URL
- Or use ngrok authtoken for longer sessions

### Webhook not receiving events?
1. Check ngrok is running: `ngrok http 3000`
2. Verify webhook URL in Clerk matches your ngrok URL
3. Check `CLERK_WEBHOOK_SECRET` is in `.env.local`
4. Restart dev server after adding secret
5. Check webhook logs in Clerk Dashboard for errors

### "Webhook verification failed" error?
- Make sure `CLERK_WEBHOOK_SECRET` is correct
- Check for extra spaces or quotes in `.env.local`
- Restart dev server

### Can't access webhook endpoint?
- Make sure your dev server is running
- Check ngrok is forwarding to port 3000
- Test the endpoint: `https://your-ngrok-url.ngrok.io/api/webhooks/clerk`
- Should return 200 or 405 (method not allowed is okay for GET)

---

## Verification

After setup, verify:

- [ ] ngrok is running and forwarding to port 3000
- [ ] Webhook endpoint created in Clerk Dashboard
- [ ] All 8 events selected
- [ ] Signing secret copied to `.env.local`
- [ ] Dev server restarted
- [ ] Webhook shows as active in Clerk Dashboard

---

## Next Steps

After webhook is set up:

1. ✅ Test by creating a user in Clerk Dashboard
2. ✅ Check webhook logs show successful delivery
3. ✅ Verify user appears in your database
4. ✅ Move to Step 3: Create EASE Internal Organization (optional)



