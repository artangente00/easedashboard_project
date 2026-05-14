# Critical Fix: Apify Actor package.json Missing Playwright

## ✅ Local File Fixed
The local `package.json` file has been updated to include `playwright`. You now need to update it in the Apify Console.

## Problem
The Apify Actor is failing because `playwright` is not in the dependencies. The Actor code uses `PlaywrightCrawler` which requires `playwright` to be installed.

## Solution
You need to update the `package.json` file in your Apify Actor Console.

## Steps to Fix

1. **Go to Apify Console**
   - Navigate to: https://console.apify.com
   - Open your Actor: `tpfund/compliance-news-scraper`
   - Click "Source" tab

2. **Update package.json**
   - Click `package.json` in the file explorer
   - Replace the entire file with this:

```json
{
  "name": "compliance-news-scraper",
  "version": "1.0.0",
  "description": "Apify Actor for scraping compliance news from regulatory sources",
  "type": "module",
  "main": "main.js",
  "scripts": {
    "start": "node main.js"
  },
  "dependencies": {
    "apify": "^3.0.0",
    "crawlee": "^3.0.0",
    "playwright": "^1.40.0"
  }
}
```

3. **Save and Build**
   - Click "Save"
   - Click "Build" (green button at bottom)
   - Wait for build to complete (1-2 minutes)

4. **Test the Actor**
   - Go to "Input" tab
   - Use this test input:
   ```json
   {
     "url": "https://banking.arkansas.gov/news",
     "sourceName": "Arkansas Banking News",
     "sourceType": "news",
     "selectorConfig": {
       "itemSelector": "article, .news-item",
       "titleSelector": "h2, h3, h4",
       "linkSelector": "a",
       "dateSelector": ".date, time"
     },
     "maxItems": 5
   }
   ```
   - Click "Start"
   - Check "Logs" tab for any errors

## Why This Happened
The template we used (Crawlee + Cheerio) didn't include Playwright because Cheerio doesn't need it. But our enhanced Actor uses Playwright for interactive scraping, so we need to add it.

## After Fixing
Once you've updated package.json and rebuilt:
1. Test the Actor directly in Apify first
2. Then test again from your app at `/test-scraper`

