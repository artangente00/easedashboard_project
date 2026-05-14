-- Fix broken compliance feed sources
-- This script disables sources that consistently fail or have invalid configurations

-- Disable sources with invalid URLs (HTML pages instead of RSS, broken domains, etc.)
UPDATE compliance_feed_sources 
SET is_active = false 
WHERE scraping_method = 'rss' 
  AND (
    -- URLs that are HTML pages, not RSS feeds
    url LIKE '%/news%' 
    OR url LIKE '%/press-releases%'
    OR url LIKE '%/newsroom%'
    OR url LIKE '%/press%'
    OR url LIKE '%.html'
    OR url LIKE '%.shtml'
    -- Specific broken URLs
    OR url = 'https://oklahoma.gov/okdocc/press-releases.html'
    OR url = 'https://www.sml.texas.gov/news/'
    OR url = 'https://wyomingbanking.wyo.gov/news-and-press-releases/general-information'
  )
  AND url NOT LIKE '%.xml'
  AND url NOT LIKE '%.rss'
  AND url NOT LIKE '%/feed%'
  AND url NOT LIKE '%/rss%';

-- Set default Actor ID for Apify sources that don't have one configured
-- Replace 'GGNfEQFeMCjKQgca1/compliance-news-scraper' with your actual Actor ID if different
UPDATE compliance_feed_sources 
SET apify_actor_id = 'GGNfEQFeMCjKQgca1/compliance-news-scraper'
WHERE scraping_method = 'apify' 
  AND (apify_actor_id IS NULL OR apify_actor_id = '');

