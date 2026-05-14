# How to Test the Cron Endpoint - Simple Guide

## What is a "Cron Endpoint"?

A cron endpoint is a special URL that triggers the scraping job. Think of it like pressing a button that says "Go scrape all the compliance news sources right now!"

## Why Test It?

Testing it will:
1. Scrape all your RSS feeds (CFPB, FDIC, etc.)
2. Save the news items to your database
3. Show you how many items were found

## How to Test It (3 Easy Ways)

### Method 1: Using Your Browser (Easiest!)

1. **Open your browser**
2. **Type this URL in the address bar:**
   ```
   http://localhost:3000/api/cron/scrape-compliance-feeds?secret=a19779d378b3ba04581fbdd4b572c5790d3e9c54dde0b43aaf87c61d6f5a2366
   ```
3. **Press Enter**
4. **You should see a JSON response** showing how many items were scraped

**Note:** This method might not work if the endpoint requires the Authorization header. If it doesn't work, use Method 2.

### Method 2: Using a Simple Test Page (Recommended!)

I'll create a simple test page you can click a button on.

### Method 3: Using Terminal/Command Line

If you're comfortable with the terminal:

1. **Open Terminal** (or Command Prompt on Windows)
2. **Type this command:**
   ```bash
   curl -H "Authorization: Bearer a19779d378b3ba04581fbdd4b572c5790d3e9c54dde0b43aaf87c61d6f5a2366" http://localhost:3000/api/cron/scrape-compliance-feeds
   ```
3. **Press Enter**
4. **You'll see a response** showing the results

## What Should Happen?

After testing, you should see something like:

```json
{
  "success": true,
  "totalSources": 57,
  "totalProcessed": 150,
  "totalNew": 120,
  "totalDuplicate": 30,
  "sourcesWithErrors": 0
}
```

This means:
- ✅ It worked!
- Found 57 sources
- Processed 150 items total
- 120 were new (added to database)
- 30 were duplicates (already existed)

## Then What?

After the test succeeds:
1. Go to your Supabase database
2. Check the `compliance_feed_items` table
3. You should see new items!
4. Visit http://localhost:3000/compliance-news-feed to see them in the UI

## Troubleshooting

**If you get an error:**
- Make sure your dev server is running (`npm run dev`)
- Make sure the server restarted after we added the environment variables
- Check the server terminal for error messages

**If it says "Unauthorized":**
- The secret might be wrong
- Make sure you're using the correct CRON_SECRET




