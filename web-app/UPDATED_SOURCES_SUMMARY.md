# Updated Compliance Feed Sources - Summary

## ✅ All Sources Updated with Correct URLs

I've updated all 17 sources you provided with the correct URLs and configured them properly for Apify scraping.

## Updated Sources

### 1. Alaska DFI Enforcement
- **URL:** `https://www.commerce.alaska.gov/web/dbs/EnforcementOrders`
- **Method:** Apify
- **Config:** Standard enforcement selectors

### 2. Alaska DFI News
- **URL:** `https://www.commerce.alaska.gov/web/dbs/NewsandAlerts`
- **Method:** Apify
- **Config:** Filters for mortgage-related keywords

### 3. Arizona DFI Press Releases
- **URL:** `https://difi.az.gov/content/press-releases`
- **Method:** Apify
- **Config:** Filters for mortgage keywords + clicks into items

### 4. Hawaii DFI News Releases
- **URL:** `https://cca.hawaii.gov/dfi/category/news-releases/`
- **Method:** Apify
- **Config:** Standard news selectors

### 5. Illinois IDFPR Banking Disciplinary
- **URL:** `https://idfpr.illinois.gov/news/newsroom.html`
- **Method:** Apify
- **Config:** Clicks into items for full details

### 6. Iowa DFI News
- **URL:** `https://idob.iowa.gov/about/news`
- **Method:** Apify
- **Config:** Filters for mortgage-related keywords

### 7. Louisiana DFI Administrative Actions
- **URL:** `https://ofi.la.gov/news/`
- **Method:** Apify
- **Config:** Filters for mortgage keywords + clicks into items + separated by year

### 8. Massachusetts DOB Enforcement Actions
- **URL:** `https://www.mass.gov/info-details/enforcement-actions-issued-by-the-division-of-banks#2025`
- **Method:** Apify
- **Config:** Year-based URL (auto-updates to current year) + clicks into items

### 9. Massachusetts DOB News
- **URL:** `https://www.mass.gov/orgs/division-of-banks/news`
- **Method:** Apify
- **Config:** Standard news selectors

### 10. Oklahoma DOC Press Releases
- **URL:** `https://oklahoma.gov/okdocc/resources/press-releases.html`
- **Method:** Apify
- **Config:** Standard press release selectors

### 11. North Dakota DFI News
- **URL:** `https://www.nd.gov/dfi/news`
- **Method:** Apify
- **Config:** Standard news selectors

### 12. North Carolina NCOB News Room
- **URL:** `https://nccob.nc.gov/news-research`
- **Method:** Apify
- **Config:** Standard news/research selectors

### 13. New York DFS Mortgage Enforcement
- **URL:** `https://www.dfs.ny.gov/industry_guidance/enforcement_actions_mortgage`
- **Method:** Apify
- **Config:** Enforcement selectors (user confirmed this works)

### 14. New Jersey DOBI Press Releases
- **URL:** `https://www.nj.gov/dobi/pressreleases/2025.html`
- **Method:** Apify
- **Config:** Year-based URL (auto-updates: 2025 → 2026)

### 15. New Hampshire Banking Enforcement Orders
- **URL:** `https://www.banking.nh.gov/enforcement-orders`
- **Method:** Apify
- **Config:** Filters for mortgage-related keywords

### 16. Nebraska NDBF Press Releases
- **URL:** `https://ndbf.nebraska.gov/about/news-publications`
- **Method:** Apify
- **Config:** Standard news/publication selectors

### 17. Montana Banking Newsroom
- **URL:** `https://banking.mt.gov/Home/newsmenu`
- **Method:** Apify
- **Config:** Standard news selectors

### 18. Michigan DIFS Press Releases
- **URL:** `https://www.michigan.gov/difs/news-and-outreach/press-releases`
- **Method:** Apify
- **Config:** Filters for mortgage-related keywords

## Apify Actor Enhancements

The Apify Actor now supports:

1. ✅ **Keyword Filtering** - Filters items by keywords (mortgage, lending, loan, MLO, loan officer)
2. ✅ **Click Into Items** - Clicks into each item to get full details
3. ✅ **Year-Based URLs** - Automatically updates URLs with current year (2025 → 2026)
4. ✅ **Better Selectors** - Handles various HTML structures
5. ✅ **Error Handling** - Gracefully handles failures

## Next Steps

1. **Run the SQL migration:**
   ```sql
   -- Copy and run: supabase/migrations/074_update_compliance_feed_sources_urls.sql
   ```

2. **Rebuild Apify Actor:**
   - Go to Apify Console
   - Open your Actor
   - Click "Build" to rebuild with new code

3. **Test the scraper:**
   - Go to http://localhost:3000/test-scraper
   - Click "Start Scraping Now"
   - Should see much better results!

## Special Features Configured

### Keyword Filtering (5 sources)
- Alaska DFI News
- Arizona DFI Press Releases
- Iowa DFI News
- Louisiana DFI Administrative Actions
- New Hampshire Banking Enforcement Orders
- Michigan DIFS Press Releases

### Click Into Items (4 sources)
- Arizona DFI Press Releases
- Illinois IDFPR Banking Disciplinary
- Louisiana DFI Administrative Actions
- Massachusetts DOB Enforcement Actions

### Year-Based URLs (2 sources)
- Massachusetts DOB Enforcement Actions (uses #2025, updates to current year)
- New Jersey DOBI Press Releases (uses /2025.html, updates to /2026.html)

All sources now have:
- ✅ Correct URLs
- ✅ Apify Actor ID configured
- ✅ Appropriate selector configs
- ✅ Special features enabled where needed




