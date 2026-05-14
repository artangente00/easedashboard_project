# Quick Fix Instructions - Compliance Feed

## The Problem

55 out of 57 sources are failing because:
1. **RSS sources**: Many URLs are HTML pages, not RSS feeds
2. **Apify sources**: Don't have Actor IDs configured
3. **Broken URLs**: Some URLs return 404 or don't exist

## Quick Fix (5 minutes)

### Step 1: Run SQL Fix Script

1. Go to **Supabase SQL Editor**
2. Copy and paste the contents of `scripts/fix-broken-sources.sql`
3. Click **Run**

This will:
- ✅ Disable broken RSS sources (HTML pages, 404s, invalid domains)
- ✅ Set default Actor ID for all Apify sources

### Step 2: Test Again

1. Go to http://localhost:3000/test-scraper
2. Click "🚀 Start Scraping Now"
3. You should see **much fewer errors** now!

## Expected Results

**Before Fix:**
- 55 sources with errors
- 2 sources working

**After Fix:**
- ~10-15 sources with errors (only truly broken ones)
- ~40-45 sources working (RSS feeds + Apify sources with Actor ID)

## What Sources Will Work

✅ **Federal RSS Feeds** (CFPB, FDIC, OCC, Fed) - These should all work
✅ **State RSS Feeds** - Only the ones with actual `.xml` or `/feed/` URLs
✅ **Apify Sources** - All enforcement sources will use your Actor ID

## What Sources Will Be Disabled

❌ HTML pages that aren't RSS feeds
❌ Broken URLs (404, invalid domains)
❌ Sources that need manual RSS feed URL discovery

## Next Steps (Optional)

1. **Find RSS Feed URLs**: For disabled sources, visit their websites and find the actual RSS feed URL
2. **Update URLs**: Update the `url` field in `compliance_feed_sources` table
3. **Re-enable**: Set `is_active = true` for fixed sources

## Need Help?

Check `COMPLIANCE_FEED_FIXES.md` for detailed information about what was fixed.




