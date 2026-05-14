# Compliance News Feed - Step-by-Step Setup Guide

## Step 1: Run Database Migrations in Supabase

### 1.1 Open Supabase SQL Editor

1. Go to your Supabase project dashboard: https://app.supabase.com
2. Select your project
3. Click on **SQL Editor** in the left sidebar
4. Click **New Query**

### 1.2 Run the Table Migration

1. Open the file: `web-app/supabase/migrations/072_add_compliance_feed_tables.sql`
2. Copy the entire contents
3. Paste into the Supabase SQL Editor
4. Click **Run** (or press Cmd/Ctrl + Enter)
5. You should see: "Success. No rows returned"

**What this does:** Creates the `compliance_feed_sources` and `compliance_feed_items` tables with all indexes and constraints.

### 1.3 Run the Seed Migration (Optional but Recommended)

1. Open the file: `web-app/supabase/migrations/073_seed_compliance_feed_sources.sql`
2. Copy the entire contents
3. Paste into a new query in Supabase SQL Editor
4. Click **Run**
5. You should see: "Success. No rows returned"

**What this does:** Populates initial feed sources (federal RSS feeds + state sources).

### 1.4 Verify Tables Were Created

1. In Supabase, go to **Table Editor** in the left sidebar
2. You should see two new tables:
   - `compliance_feed_sources`
   - `compliance_feed_items`
3. Click on `compliance_feed_sources` to see the seeded data

---

## Step 2: Set Up Apify Account and Deploy Actor

### 2.1 Create Apify Account

1. Go to https://apify.com
2. Click **Sign Up** (or **Log In** if you have an account)
3. Complete the registration
4. Verify your email if required

### 2.2 Get Your API Token

1. Once logged in, click your profile icon (top right)
2. Go to **Settings** → **Integrations**
3. Find **Personal API tokens**
4. Click **Create token** or copy your existing token
5. **Save this token** - you'll need it for `.env.local`

### 2.3 Create New Actor

1. Go to https://apify.com/console/actors
2. Click **Create** → **Create new Actor**
3. Choose **Empty Actor** or **Blank**
4. Name it: `compliance-news-scraper`
5. Click **Create**

### 2.4 Upload Actor Code

1. In your new Actor, you'll see a code editor
2. You need to upload these files from `web-app/apify-actors/compliance-news-scraper/`:

**File 1: main.js**
- Click on the file tree (or look for "Source files")
- Create/select `main.js`
- Copy contents from `web-app/apify-actors/compliance-news-scraper/main.js`
- Paste into the editor
- Save

**File 2: INPUT_SCHEMA.json**
- Create new file `INPUT_SCHEMA.json`
- Copy contents from `web-app/apify-actors/compliance-news-scraper/INPUT_SCHEMA.json`
- Paste into the editor
- Save

**File 3: package.json**
- Create new file `package.json`
- Copy contents from `web-app/apify-actors/compliance-news-scraper/package.json`
- Paste into the editor
- Save

### 2.5 Build and Test Actor

1. Click **Build** button (or **Save & Build**)
2. Wait for the build to complete (may take 1-2 minutes)
3. Once built, click **Test** to test with sample input
4. Use this test input:
   ```json
   {
     "url": "https://www.consumerfinance.gov/about-us/newsroom/feed/",
     "sourceName": "CFPB Test",
     "sourceType": "news"
   }
   ```

### 2.6 Note Your Actor ID

1. After the Actor is created, look at the URL or Actor details
2. The Actor ID format is: `your-username/compliance-news-scraper`
3. **Save this** - you'll need it for `.env.local`

**Example:** If your username is `john_doe`, the Actor ID would be:
```
john_doe/compliance-news-scraper
```

---

## Step 3: Add Environment Variables

### 3.1 Locate or Create .env.local

1. Navigate to: `web-app/.env.local`
2. If it doesn't exist, create it in the `web-app` directory

### 3.2 Generate CRON_SECRET

Open your terminal and run:
```bash
openssl rand -hex 32
```

Copy the output (it will be a long random string).

### 3.3 Add All Environment Variables

Add these lines to your `.env.local` file:

```bash
# Apify Configuration
APIFY_TOKEN=your-actual-apify-token-here
APIFY_ACTOR_ID=your-username/compliance-news-scraper

# Cron Secret (for securing cron endpoints)
CRON_SECRET=your-generated-secret-here
```

**Replace:**
- `your-actual-apify-token-here` with the token from Step 2.2
- `your-username/compliance-news-scraper` with your actual Actor ID from Step 2.6
- `your-generated-secret-here` with the output from Step 3.2

**Example:**
```bash
APIFY_TOKEN=apify_api_abc123xyz789...
APIFY_ACTOR_ID=john_doe/compliance-news-scraper
CRON_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6
```

### 3.4 Restart Your Dev Server

If your Next.js dev server is running:
1. Stop it (Ctrl+C)
2. Start it again: `npm run dev`

This ensures the new environment variables are loaded.

---

## Step 4: Test the System

### 4.1 Test RSS Scraping (No Apify Needed)

First, let's test with RSS sources only (these don't require Apify):

1. **Start your dev server** (if not running):
   ```bash
   cd web-app
   npm run dev
   ```

2. **Manually trigger the cron job:**
   
   Open a new terminal and run:
   ```bash
   curl -H "Authorization: Bearer YOUR_CRON_SECRET" http://localhost:3000/api/cron/scrape-compliance-feeds
   ```
   
   Replace `YOUR_CRON_SECRET` with the secret from your `.env.local`

3. **Check the response:**
   You should see JSON like:
   ```json
   {
     "success": true,
     "totalSources": 4,
     "totalProcessed": 20,
     "totalNew": 15,
     "totalDuplicate": 5,
     ...
   }
   ```

### 4.2 Verify Items in Database

1. Go to Supabase → **Table Editor**
2. Click on `compliance_feed_items`
3. You should see new items that were scraped
4. Check that:
   - Items have titles and links
   - Dates are populated
   - Status is "new"

### 4.3 Test the Frontend

1. Open your browser: http://localhost:3000/compliance-news-feed
2. You should see:
   - A table with compliance news items
   - Search bar at the top
   - Filter dropdowns (Status, Type)
   - Items displayed with dates, titles, states, regulators

3. **Test filtering:**
   - Type in the search box
   - Change status filter to "new"
   - Change type filter to "news"

4. **Test "Mark as Reviewed":**
   - Find an item with status "new"
   - Click the checkmark icon
   - The item should update to "reviewed" status

### 4.4 Test Apify Scraping (Optional)

To test Apify scraping, you need at least one source with `scraping_method = 'apify'`:

1. In Supabase, check `compliance_feed_sources` table
2. Find a source with `scraping_method = 'apify'`
3. Make sure `is_active = true`
4. Run the cron job again (Step 4.1)
5. Check if items were scraped from that source

**Note:** Apify scraping may take longer and costs money based on usage.

---

## Troubleshooting

### Issue: "APIFY_TOKEN environment variable is required"

**Solution:** Make sure:
- `.env.local` exists in the `web-app` directory
- The variable is named exactly `APIFY_TOKEN`
- You restarted your dev server after adding it

### Issue: "Unauthorized" when calling cron endpoint

**Solution:** 
- Make sure you're using the correct `CRON_SECRET`
- The Authorization header format is: `Bearer YOUR_SECRET`
- Check for extra spaces or quotes

### Issue: No items appearing in frontend

**Solution:**
1. Check if items exist in database (Supabase Table Editor)
2. Check browser console for errors
3. Check network tab to see if API calls are failing
4. Verify the API endpoint is working: http://localhost:3000/api/compliance-feed-items

### Issue: Apify Actor fails

**Solution:**
1. Check Apify console for error logs
2. Verify Actor ID is correct in `.env.local`
3. Test the Actor directly in Apify console
4. Check that selector configs are correct for the source

### Issue: RSS feeds not working

**Solution:**
1. Test the RSS URL directly in a browser
2. Some RSS feeds may require specific headers
3. Check the RSS scraper logs in the terminal

---

## Next Steps After Setup

1. **Monitor the cron job:** It runs daily at 8 AM UTC
2. **Adjust selector configs:** Some Apify sources may need CSS selector adjustments
3. **Add more sources:** You can add more sources via SQL or create an admin UI
4. **Set up alerts:** Consider adding email notifications for new items
5. **Optimize performance:** Monitor database query performance as items accumulate

---

## Quick Reference

**Database Tables:**
- `compliance_feed_sources` - Source configuration
- `compliance_feed_items` - Scraped news items

**API Endpoints:**
- `GET /api/compliance-feed-items` - List items (with filters)
- `PATCH /api/compliance-feed-items` - Update item status
- `GET /api/cron/scrape-compliance-feeds` - Trigger scraping (requires auth)

**Frontend:**
- `/compliance-news-feed` - Main feed page

**Environment Variables:**
- `APIFY_TOKEN` - Your Apify API token
- `APIFY_ACTOR_ID` - Your Actor ID (username/actor-name)
- `CRON_SECRET` - Random secret for cron authentication




