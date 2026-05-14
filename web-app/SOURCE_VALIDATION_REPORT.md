# Compliance Feed Sources - Validation Report

## Summary

**Total Sources Tested:** 57
- ✅ **Working:** 14 sources (25%)
- ❌ **Broken:** 30 sources (53%)
- ⚠️ **Invalid:** 13 sources (22%)

## ✅ WORKING SOURCES (14)

### Federal RSS Feeds (2/4 working)
1. ✅ **CFPB Press Releases** - `https://www.consumerfinance.gov/about-us/newsroom/feed/`
2. ✅ **Federal Reserve Press Releases** - `https://www.federalreserve.gov/feeds/press_all.xml`
3. ❌ **FDIC Press Releases** - `https://www.fdic.gov/news/news/press/rss.xml` (Invalid RSS format)
4. ❌ **OCC News Releases** - `https://www.occ.gov/rss-news-releases.xml` (404 Not Found)

### State RSS Feeds (0/41 working)
**All state RSS sources are broken or invalid** - They point to HTML pages, not RSS feeds.

### Apify Sources (12/22 working)
1. ✅ **Connecticut DOB Enforcement** - HTML page accessible
2. ✅ **Maine PFR Enforcement** - HTML page accessible
3. ✅ **Michigan DIFS Hearings Decisions** - HTML page accessible
4. ✅ **Minnesota Commerce Enforcement** - HTML page accessible
5. ✅ **Mississippi DBCF Enforcement Actions** - HTML page accessible
6. ✅ **Nevada FID Enforcement** - HTML page accessible
7. ✅ **New Jersey DOBI Banking Enforcement** - HTML page accessible
8. ✅ **North Carolina NCOB Enforcement Actions** - HTML page accessible
9. ✅ **Oklahoma DOC Enforcement Actions** - HTML page accessible
10. ✅ **Tennessee TDFI Enforcement Actions** - HTML page accessible
11. ✅ **Washington DFI Enforcement Actions** - HTML page accessible
12. ✅ **West Virginia DFI Administrative Actions** - HTML page accessible

---

## ❌ BROKEN SOURCES (30)

### 404 Not Found (15 sources)
1. ❌ **Hawaii DFI News Releases** - `https://cca.hawaii.gov/dfi/news-release-page-2/`
2. ❌ **Illinois IDFPR Banking Disciplinary** - `https://idfpr.illinois.gov/banking/disciplinary.html`
3. ❌ **Illinois IDFPR Newsroom** - `https://idfpr.illinois.gov/newsroom.html`
4. ❌ **Michigan DIFS Press Releases** - `https://www.michigan.gov/difs/news-and-current-events/press-releases`
5. ❌ **Montana Banking Newsroom** - `https://banking.mt.gov/newsroom`
6. ❌ **Nebraska NDBF Press Releases** - `https://ndbf.ne.gov/press-releases`
7. ❌ **New Jersey DOBI Press Releases** - `https://www.nj.gov/dobi/press/pressrelease2023.html`
8. ❌ **North Carolina NCOB News Room** - `https://nccob.nc.gov/news-room`
9. ❌ **North Dakota DFI News** - `https://www.nd.gov/dfi/news/page-1`
10. ❌ **OCC News Releases** - `https://www.occ.gov/rss-news-releases.xml`
11. ❌ **Oklahoma DOC Press Releases** - `https://oklahoma.gov/okdocc/press-releases.html`
12. ❌ **Pennsylvania Banking News Releases** - `https://www.pa.gov/agencies/banking-and-securities/newsroom/news-releases/`
13. ❌ **Rhode Island DBR Banking News** - `https://dbr.ri.gov/banking-securities-and-charitable-organizations/banking/banking-news`
14. ❌ **Rhode Island DBR Consumer Banking Enforcement** - `https://dbr.ri.gov/banking-securities-and-charitable-organizations/banking/consumer-banking-enforcement-actions`
15. ❌ **Texas SML Consumer Enforcement** - `https://www.sml.texas.gov/consumer-enforcement/`
16. ❌ **Washington DFI News** - `https://dfi.wa.gov/news/consumer-protection-dfi-mortgage-industry-regulatory`
17. ❌ **Wisconsin DFI Enforcement Actions** - `https://dfi.wi.gov/Pages/Securities/InvestorResources/EnforcementActions.aspx`
18. ❌ **Wisconsin DFI News Releases** - `https://dfi.wi.gov/Pages/News/NewsRelease.aspx`
19. ❌ **Oregon DFR Enforcement** - `https://dfr.oregon.gov/business/credit-market-regulation/pages/dfr-enforcement.aspx`

### 403 Forbidden (4 sources)
1. ❌ **Arizona DFI Press Releases** - `https://difi.az.gov/press-releases`
2. ❌ **Massachusetts DOB Enforcement Actions** - `https://www.mass.gov/info-details/enforcement-actions-issued-by-the-division-of-banks`
3. ❌ **Massachusetts DOB News** - `https://www.mass.gov/orgs/division-of-banks/news`
4. ❌ **New Hampshire Banking Enforcement Orders** - `https://www.banking.nh.gov/enforcement-orders`
5. ❌ **New York DFS Mortgage Enforcement** - `https://dfs.ny.gov/industry_guidance/enforcement_actions_mortgage`

### Network/Fetch Failed (5 sources)
1. ❌ **Alaska DFI Enforcement** - `https://www.commerce.alaska.gov/web/cbpl/EnforcementOrders`
2. ❌ **Alaska DFI News** - `https://www.commerce.alaska.gov/web/cbpl/NewsandAlerts`
3. ❌ **Iowa DFI News** - `https://dfi.iowa.gov/about-us/news`
4. ❌ **Louisiana DFI Administrative Actions** - `https://dfi.la.gov/non-depository-residential-mortgage-lending/administrative-actions`
5. ❌ **Louisiana DFI News Releases** - `https://dfi.la.gov/news-releases/`
6. ❌ **Wyoming Banking News** - `https://wyomingbanking.wyo.gov/news-and-press-releases/general-information`

---

## ⚠️ INVALID SOURCES (13)

These sources are accessible but not valid RSS feeds (they're HTML pages or have malformed XML):

1. ⚠️ **Arkansas Banking News** - `https://banking.arkansas.gov/news` (Invalid XML)
2. ⚠️ **Connecticut DOB News** - `https://portal.ct.gov/dob/news-and-press-releases/index---news-and-press-releases` (Invalid XML)
3. ⚠️ **FDIC Press Releases** - `https://www.fdic.gov/news/news/press/rss.xml` (Not recognized as RSS)
4. ⚠️ **Georgia DBF Press Releases** - `https://dbf.georgia.gov/press-releases` (Invalid XML)
5. ⚠️ **Idaho Finance Press Releases** - `https://www.finance.idaho.gov/about-us/press-releases/` (Not recognized as RSS)
6. ⚠️ **Maine PFR News** - `https://www.maine.gov/pfr/consumercredit/news.shtml` (Not recognized as RSS)
7. ⚠️ **Minnesota Commerce Latest** - `https://mn.gov/commerce/consumers/latest/` (Invalid XML)
8. ⚠️ **Mississippi DBCF Press Releases** - `https://dbcf.ms.gov/press-releases` (Not recognized as RSS)
9. ⚠️ **Missouri Finance News** - `https://finance.mo.gov/news/` (Invalid XML)
10. ⚠️ **Nevada FID Press Releases** - `https://fid.nv.gov/About/Press_Releases/` (Not recognized as RSS)
11. ⚠️ **New Mexico RLD Press Office** - `https://www.rld.nm.gov/about-us/public-information/press-office/` (Invalid XML)
12. ⚠️ **Tennessee TDFI News** - `https://www.tn.gov/tdfi/news.html` (Not recognized as RSS)
13. ⚠️ **Texas SML News** - `https://www.sml.texas.gov/news/` (Invalid XML)

---

## Recommendations

### Immediate Actions

1. **Disable all broken sources** (30 sources with 404/403/fetch failed)
2. **Convert invalid RSS sources to Apify** (13 sources that are HTML pages)
3. **Keep working sources active** (14 sources)

### For Broken Sources

**Option 1: Find Correct URLs**
- Visit each regulator's website
- Find the actual RSS feed URL (usually ends in `.xml`, `.rss`, or `/feed/`)
- Update the URL in the database

**Option 2: Convert to Apify**
- If no RSS feed exists, convert to Apify scraping
- Update `scraping_method` to `'apify'`
- Configure appropriate selectors

### For Invalid Sources (HTML pages marked as RSS)

These should be converted to Apify scraping:
```sql
UPDATE compliance_feed_sources 
SET scraping_method = 'apify',
    selector_config = '{"itemSelector": "article, .news-item, .press-release", "titleSelector": "h2, h3, .title", "linkSelector": "a", "dateSelector": ".date, time"}'
WHERE name IN (
  'Arkansas Banking News',
  'Connecticut DOB News',
  'Georgia DBF Press Releases',
  'Idaho Finance Press Releases',
  'Maine PFR News',
  'Minnesota Commerce Latest',
  'Mississippi DBCF Press Releases',
  'Missouri Finance News',
  'Nevada FID Press Releases',
  'New Mexico RLD Press Office',
  'Tennessee TDFI News',
  'Texas SML News'
);
```

---

## Quick Fix SQL

Run this to disable all broken sources:

```sql
-- Disable all broken sources
UPDATE compliance_feed_sources 
SET is_active = false 
WHERE name IN (
  -- 404 Not Found
  'Hawaii DFI News Releases',
  'Illinois IDFPR Banking Disciplinary',
  'Illinois IDFPR Newsroom',
  'Michigan DIFS Press Releases',
  'Montana Banking Newsroom',
  'Nebraska NDBF Press Releases',
  'New Jersey DOBI Press Releases',
  'North Carolina NCOB News Room',
  'North Dakota DFI News',
  'OCC News Releases',
  'Oklahoma DOC Press Releases',
  'Pennsylvania Banking News Releases',
  'Rhode Island DBR Banking News',
  'Rhode Island DBR Consumer Banking Enforcement',
  'Texas SML Consumer Enforcement',
  'Washington DFI News',
  'Wisconsin DFI Enforcement Actions',
  'Wisconsin DFI News Releases',
  'Oregon DFR Enforcement',
  -- 403 Forbidden
  'Arizona DFI Press Releases',
  'Massachusetts DOB Enforcement Actions',
  'Massachusetts DOB News',
  'New Hampshire Banking Enforcement Orders',
  'New York DFS Mortgage Enforcement',
  -- Network Failed
  'Alaska DFI Enforcement',
  'Alaska DFI News',
  'Iowa DFI News',
  'Louisiana DFI Administrative Actions',
  'Louisiana DFI News Releases',
  'Wyoming Banking News'
);
```

---

## Final Status

**After fixes, you'll have:**
- ✅ 14 working sources (2 federal RSS + 12 Apify)
- ⚠️ 13 sources that need conversion to Apify
- ❌ 30 sources that need URL updates or should be disabled

**Total usable sources: 14-27** (depending on whether you convert the invalid ones)




