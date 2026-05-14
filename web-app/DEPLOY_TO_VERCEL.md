# Deploy to Vercel with easedashboard.com - Step by Step Guide

## Prerequisites
- ✅ GitHub repository: `EASE-Compliance-Advisors/Compliance-Hub`
- ✅ Vercel account (Pro plan recommended)
- ✅ Domain: `easedashboard.com` and `www.easedashboard.com`

## Step 1: Connect GitHub Repository to Vercel

1. **Go to Vercel Dashboard**
   - Visit: https://vercel.com/dashboard
   - Make sure you're logged in

2. **Import Your Project**
   - Click **"Add New..."** → **"Project"**
   - Click **"Import Git Repository"**
   - If you haven't connected GitHub:
     - Click **"Connect GitHub"**
     - Authorize Vercel to access your repositories
     - Select the **"EASE-Compliance-Advisors"** organization
   - Find and select **"Compliance-Hub"** repository
   - Click **"Import"**

## Step 2: Configure Project Settings

### 2.1 Framework Preset
- **Set to**: `Next.js` (should auto-detect, but verify)
- If it shows "Other", manually select "Next.js"

### 2.2 Root Directory (CRITICAL)
- **Current**: `./` (root of repo)
- **Change to**: `web-app`
- Click **"Edit"** next to Root Directory
- Enter: `web-app`
- This tells Vercel your Next.js app is in the `web-app` subdirectory

### 2.3 Build and Output Settings
Expand "Build and Output Settings" and verify:
- **Build Command**: `npm run build` ✅
- **Output Directory**: `.next` ✅
- **Install Command**: `npm install` ✅
- **Node.js Version**: `20.x` (auto-detected)

## Step 3: Set Environment Variables

**CRITICAL**: Add ALL of these before deploying!

Click **"Environment Variables"** and add:

### Required Variables:

1. **NEXT_PUBLIC_SUPABASE_URL**
   - Value: Your Supabase project URL (e.g., `https://ypkvixtdgvaxjwvjljkg.supabase.co`)
   - Environments: ✅ Production, ✅ Preview, ✅ Development

2. **NEXT_PUBLIC_SUPABASE_ANON_KEY**
   - Value: Your Supabase anonymous key
   - Environments: ✅ Production, ✅ Preview, ✅ Development

3. **DATABASE_URL**
   - Value: Your Supabase connection pooling URL
   - Format: `postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:6543/postgres?pgbouncer=true`
   - **IMPORTANT**: Must use port **6543** with `?pgbouncer=true`
   - Environments: ✅ Production, ✅ Preview, ✅ Development

4. **NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY**
   - Value: Your Clerk publishable key (starts with `pk_`)
   - Environments: ✅ Production, ✅ Preview, ✅ Development

5. **CLERK_SECRET_KEY**
   - Value: Your Clerk secret key (starts with `sk_`)
   - Environments: ✅ Production, ✅ Preview, ✅ Development

6. **CLERK_WEBHOOK_SECRET**
   - Value: Your Clerk webhook secret (starts with `whsec_`)
   - Environments: ✅ Production, ✅ Preview, ✅ Development

### Optional (but recommended):

7. **SUPABASE_SERVICE_ROLE_KEY**
   - Value: Your Supabase service role key
   - Environments: ✅ Production, ✅ Preview, ✅ Development
   - **WARNING**: Never expose this to client-side code

8. **NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN**
   - Value: Your Mapbox access token
   - Environments: ✅ Production, ✅ Preview, ✅ Development

9. **RESEND_API_KEY**
   - Value: Your Resend API key (if using email)
   - Environments: ✅ Production, ✅ Preview, ✅ Development

10. **STRIPE_SECRET_KEY**
    - Value: Your Stripe secret key (if using Stripe)
    - Environments: ✅ Production, ✅ Preview, ✅ Development

## Step 4: Deploy

1. **Review all settings** one more time
2. **Click "Deploy"**
3. **Monitor the build logs**:
   - Should see: `Running "prisma generate"`
   - Should see: `Running "next build"`
   - Should complete successfully
4. **First deployment** may take 3-5 minutes

## Step 5: Configure Domain (Fix Invalid Configuration)

After deployment succeeds:

1. **Go to Project Settings** → **Domains**

2. **For `www.easedashboard.com`**:
   - Click **"Edit"** next to `www.easedashboard.com`
   - Verify it's pointing to **Production** environment
   - Click **"Save"**

3. **For `easedashboard.com`** (root domain):
   - Click **"Edit"** next to `easedashboard.com`
   - Configure as:
     - **Type**: Redirect
     - **Redirect to**: `www.easedashboard.com`
     - **Status Code**: `307` (Temporary Redirect) or `308` (Permanent Redirect)
   - Click **"Save"**

4. **Add DNS Records** (if not already configured):
   
   Go to your domain registrar (where you bought `easedashboard.com`) and add:

   **For `www.easedashboard.com`:**
   - Type: `CNAME`
   - Name: `www`
   - Value: `cname.vercel-dns.com` (or the CNAME value Vercel provides)
   - TTL: `3600` (or default)

   **For `easedashboard.com` (root domain):**
   - Type: `A` (or `ALIAS` if supported)
   - Name: `@` (or blank)
   - Value: `76.76.21.21` (Vercel's IP - check Vercel dashboard for current IP)
   - OR use `ALIAS` pointing to: `cname.vercel-dns.com`
   - TTL: `3600` (or default)

5. **Verify DNS Configuration**:
   - In Vercel, click **"Refresh"** next to each domain
   - Wait for DNS propagation (can take up to 48 hours, usually 1-2 hours)
   - Status should change from "Invalid Configuration" to "Valid"

## Step 6: Verify Deployment

1. **Test the deployment URL**:
   - Visit: `https://your-project.vercel.app`
   - Should load your application

2. **Test custom domain**:
   - Visit: `https://www.easedashboard.com`
   - Should load your application
   - Visit: `https://easedashboard.com`
   - Should redirect to `www.easedashboard.com`

3. **Check for errors**:
   - Open browser console (F12)
   - Look for any errors
   - Test authentication (Clerk login)
   - Test database connections

## Troubleshooting

### "Invalid Configuration" for Domains

**Common causes:**
1. **DNS not configured**: Add DNS records at your domain registrar
2. **DNS not propagated**: Wait 1-2 hours, then click "Refresh" in Vercel
3. **Wrong DNS values**: Verify CNAME/A records match Vercel's requirements
4. **SSL certificate pending**: Vercel automatically provisions SSL, wait a few minutes

**Fix:**
- Click **"Edit"** on the domain in Vercel
- Verify DNS records match Vercel's instructions
- Click **"Refresh"** after updating DNS
- Check DNS propagation: https://dnschecker.org

### Build Fails

**"Cannot find module '@prisma/client'"**
- ✅ Already fixed: `postinstall` script runs `prisma generate`
- Verify `package.json` has: `"postinstall": "prisma generate"`

**"DATABASE_URL not found"**
- Add `DATABASE_URL` to Environment Variables
- Make sure it's set for Production environment
- Verify format uses port 6543 with `?pgbouncer=true`

**"Framework not detected"**
- Manually set Framework Preset to "Next.js"
- Verify Root Directory is set to `web-app`

### Database Connection Errors

- Verify `DATABASE_URL` uses connection pooling format
- Format: `postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:6543/postgres?pgbouncer=true`
- Port must be **6543** (not 5432)
- Test connection string locally first

### Authentication Not Working

- Verify `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` is set
- Verify `CLERK_SECRET_KEY` is set
- Check Clerk Dashboard for webhook configuration
- Verify webhook URL: `https://www.easedashboard.com/api/webhooks/clerk`

## Quick Checklist

Before deploying:
- [ ] GitHub repository connected
- [ ] Root Directory set to `web-app`
- [ ] Framework Preset set to `Next.js`
- [ ] All environment variables added (at least 6 required)
- [ ] `DATABASE_URL` uses connection pooling (port 6543)

After deploying:
- [ ] Build completed successfully
- [ ] Deployment URL works
- [ ] DNS records added at domain registrar
- [ ] Domains configured in Vercel
- [ ] Clicked "Refresh" on domains
- [ ] Tested `www.easedashboard.com`
- [ ] Tested `easedashboard.com` redirect

## Need Help?

- **Vercel Docs**: https://vercel.com/docs
- **Domain Setup**: https://vercel.com/docs/concepts/projects/domains
- **Environment Variables**: https://vercel.com/docs/concepts/projects/environment-variables
