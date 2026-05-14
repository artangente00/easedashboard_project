# Vercel Deployment Checklist

## Before Clicking "Deploy" - Configure These Settings

### 1. Framework Preset
- **Current**: "Other" ❌
- **Change to**: "Next.js" ✅
- Click the dropdown and select "Next.js"

### 2. Root Directory
- **Current**: "./" ❌
- **Change to**: "web-app" ✅
- Click "Edit" button next to Root Directory
- Enter: `web-app`
- This tells Vercel your Next.js app is in the `web-app` subdirectory

### 3. Build and Output Settings (Expand this section)
Click the arrow to expand "Build and Output Settings" and verify:

- **Build Command**: `npm run build` ✅
- **Output Directory**: `.next` ✅
- **Install Command**: `npm install` ✅
- **Node.js Version**: `18.x` or `20.x` (auto-detected)

### 4. Environment Variables (CRITICAL - Expand this section)
Click the arrow to expand "Environment Variables" and add ALL of these:

#### Required Variables:

1. **NEXT_PUBLIC_SUPABASE_URL**
   - Value: `https://ypkvixtdgvaxjwvjljkg.supabase.co`
   - Set for: Production, Preview, Development

2. **NEXT_PUBLIC_SUPABASE_ANON_KEY**
   - Value: Your Supabase anon key (from Supabase dashboard)
   - Set for: Production, Preview, Development

3. **DATABASE_URL**
   - Value: Your Supabase connection pooling URL
   - Format: `postgresql://postgres:[PASSWORD]@db.ypkvixtdgvaxjwvjljkg.supabase.co:6543/postgres?pgbouncer=true`
   - **IMPORTANT**: Use Connection Pooling mode (port 6543 with `?pgbouncer=true`)
   - Set for: Production, Preview, Development

#### Optional Variables:

4. **SUPABASE_SERVICE_ROLE_KEY** (if needed for server-side operations)
   - Value: Your Supabase service role key
   - Set for: Production, Preview, Development
   - **WARNING**: Never expose this to client-side code

### 5. Project Name
- Current: "compliance-hub" ✅
- This is fine, or change to your preferred name

### 6. Vercel Team
- Current: "Primacry" (Pro) ✅
- This is correct

## After Configuration

1. **Review all settings** one more time
2. **Click "Deploy"**
3. **Monitor the build logs** for any errors
4. **First deployment** may take 3-5 minutes

## Post-Deployment Steps

1. **Check build logs**:
   - Should see: `Running "prisma generate"`
   - Should see: `Running "next build"`
   - Should complete successfully

2. **Test your deployment**:
   - Visit the deployment URL
   - Test database connections
   - Test Supabase features

3. **If build fails**:
   - Check environment variables are set correctly
   - Verify `DATABASE_URL` uses connection pooling format
   - Check that Root Directory is set to `web-app`

## Troubleshooting

### Build fails with "Cannot find module '@prisma/client'"
- **Solution**: Ensure `postinstall` script is in package.json (already added)
- The build should run `prisma generate` automatically

### Build fails with "DATABASE_URL not found"
- **Solution**: Add `DATABASE_URL` to Environment Variables
- Make sure it's set for the correct environment (Production/Preview)

### Database connection errors
- **Solution**: Verify `DATABASE_URL` uses connection pooling format
- Format: `postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:6543/postgres?pgbouncer=true`
- Port must be **6543** (not 5432)

### "Framework not detected" warning
- **Solution**: Manually set Framework Preset to "Next.js"
- Set Root Directory to "web-app"

## Quick Reference

**Root Directory**: `web-app`
**Framework**: `Next.js`
**Build Command**: `npm run build` (includes `prisma generate`)
**Environment Variables**: 3 required (see above)








