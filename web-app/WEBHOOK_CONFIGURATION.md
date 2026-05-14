# Webhook Configuration Steps

## Your Tunnel URL
✅ **Localtunnel URL:** `https://itchy-taxes-hang.loca.lt`

## Step-by-Step: Configure Webhook in Clerk

### 1. Go to Clerk Webhooks
- Visit: https://dashboard.clerk.com/last-active?path=webhooks
- Or: Clerk Dashboard → **Webhooks** in left sidebar

### 2. Create New Endpoint
- Click **"Add Endpoint"** button (purple button, top right)

### 3. Enter Webhook URL
- **URL:** `https://itchy-taxes-hang.loca.lt/api/webhooks/clerk`
- Paste this exact URL (make sure `/api/webhooks/clerk` is at the end)

### 4. Select Events
Check these 8 events:
- ✅ `user.created`
- ✅ `user.updated`
- ✅ `user.deleted`
- ✅ `organization.created`
- ✅ `organization.updated`
- ✅ `organization.deleted`
- ✅ `organizationMembership.created`
- ✅ `organizationMembership.deleted`

### 5. Save
- Click **"Save"** or **"Create"** button

### 6. Copy Signing Secret
- After creating, you'll see a **"Signing Secret"**
- It starts with `whsec_`
- Click the **copy icon** or **"Copy"** button
- **IMPORTANT:** We'll add this to `.env.local` next

---

## Next: Add Signing Secret to .env.local

After you copy the signing secret, I'll help you add it to your `.env.local` file.

---

## Important Notes

- **Keep localtunnel running** - Don't close the terminal where `npm run tunnel` is running
- **Keep dev server running** - In another terminal, keep `npm run dev` running
- **URL changes** - If you restart localtunnel, you'll get a new URL and need to update the webhook in Clerk

---

## After Configuration

Once the webhook is configured and the signing secret is added:
1. ✅ Restart dev server
2. ✅ Test webhook by creating a user in Clerk
3. ✅ Verify user appears in database



