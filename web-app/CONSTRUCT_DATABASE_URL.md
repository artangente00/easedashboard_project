# Construct DATABASE_URL Manually

Since you can't find the connection string in the UI, we can construct it manually. Here's what we need:

## What We Already Know
- **Project Reference**: `ypkvixtdgvaxjwvjljkg`
- **Project URL**: `https://ypkvixtdgvaxjwvjljkg.supabase.co`

## What We Need

### 1. Database Password
On the Database Settings page you're on:
- Look for **"Database password"** section
- Click **"Reset database password"** if you don't have it
- Copy the password (save it securely!)

### 2. Region
The region is usually in your project URL or can be found:
- Check your Supabase project URL structure
- Common regions: `us-east-1`, `us-west-1`, `eu-west-1`, `ap-southeast-1`
- OR we can try common ones

## Connection String Format

Once you have the password, the format is:

```
postgresql://postgres.ypkvixtdgvaxjwvjljkg:YOUR_PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres?pgbouncer=true
```

## Alternative: Try Common Regions

If you can't find your region, we can try these common ones:
- `us-east-1` (most common for US)
- `us-west-1`
- `eu-west-1`
- `ap-southeast-1`

## Quick Steps

1. **Reset your database password** (if you don't have it):
   - On Database Settings page
   - Click "Reset database password"
   - Copy the new password

2. **Share with me**:
   - The password
   - Your region (if you know it, or we'll try common ones)

3. **I'll construct the full connection string** and add it to your `.env.local`












