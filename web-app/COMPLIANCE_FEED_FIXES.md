# Compliance Feed - Deep Dive Fixes

## Issues Identified

### 1. RSS Feed Problems
- **HTML Pages Instead of RSS**: Many URLs point to HTML pages (e.g., `/news`, `/press-releases.html`) instead of actual RSS feeds (`.xml`, `.rss`, `/feed/`)
- **404 Errors**: Some URLs return 404 (e.g., `https://oklahoma.gov/okdocc/press-releases.html`)
- **Invalid Domains**: Some domains don't exist (e.g., `wyomingbanking.wyo.gov`)
- **Malformed XML**: Some feeds have XML parsing errors

### 2. Apify Problems
- **Missing Actor IDs**: All Apify sources in seed data don't have `apify_actor_id` configured
- **Actor Not Found**: Sources are trying to use Apify but the Actor doesn't exist or isn't accessible
- **Wrong Actor ID**: Sources may be using incorrect Actor IDs

### 3. Error Handling
- Errors are caught but not handled gracefully
- No automatic disabling of consistently failing sources
- Error messages could be more helpful

## Fixes Applied

### 1. Improved RSS Scraper (`rss-scraper.ts`)
- ✅ Added URL validation
- ✅ Better error messages (404, ENOTFOUND, timeout, XML errors)
- ✅ Filter out invalid items (missing title/link)
- ✅ Handle empty feeds gracefully

### 2. Improved Apify Client (`apify-client.ts`)
- ✅ Use source's Actor ID if configured, otherwise fall back to default from env
- ✅ Better error messages for Actor not found, auth failures
- ✅ Validate Actor ID before attempting to use it

### 3. Improved Scraper Service (`scraper-service.ts`)
- ✅ Better logging for each source
- ✅ Graceful error handling
- ✅ Reduced delay between sources (1 second instead of 2)
- ✅ Use default Actor ID if source doesn't have one

### 4. SQL Script to Fix Broken Sources
- Created `scripts/fix-broken-sources.sql` to:
  - Disable HTML pages that aren't RSS feeds
  - Disable Apify sources without Actor IDs
  - Mark sources with clear error messages

## Next Steps

### Immediate Actions

1. **Run the fix script** in Supabase SQL Editor:
   ```sql
   -- Copy contents of scripts/fix-broken-sources.sql
   ```

2. **Update Apify sources** to use your Actor ID:
   ```sql
   UPDATE compliance_feed_sources 
   SET apify_actor_id = 'GGNfEQFeMCjKQgca1/compliance-news-scraper'
   WHERE scraping_method = 'apify' 
     AND is_active = true;
   ```

3. **Fix RSS feed URLs** - Many need to be updated to actual RSS feed URLs:
   - Check each source's website
   - Find the actual RSS feed URL (usually ends in `.xml`, `.rss`, or `/feed/`)
   - Update in database

### Long-term Improvements

1. **Add RSS Feed Discovery**: Automatically detect RSS feeds from HTML pages
2. **Add Source Validation**: Check if URLs are valid before scraping
3. **Add Retry Logic**: Retry failed sources with exponential backoff
4. **Add Source Health Monitoring**: Automatically disable sources that fail consistently
5. **Add Manual Source Management UI**: Allow admins to enable/disable sources

## Testing

After applying fixes:
1. Test RSS scraping: Should handle errors gracefully
2. Test Apify scraping: Should use correct Actor ID
3. Check error messages: Should be more helpful
4. Verify broken sources are disabled




