# Quick Apify Setup Guide

## Finding Your Actor ID

Your Actor ID is in one of these places:

1. **In Apify Console:**
   - Go to https://apify.com/console/actors
   - Click on your `compliance-news-scraper` Actor
   - Look at the URL: `https://apify.com/console/actors/YOUR-USERNAME~compliance-news-scraper`
   - The Actor ID is: `YOUR-USERNAME/compliance-news-scraper`

2. **In Actor Settings:**
   - Open your Actor
   - Go to Settings tab
   - Look for "Actor ID" or check the URL

3. **Format:**
   - Actor ID format: `username/actor-name`
   - Example: `john_doe/compliance-news-scraper`

## Setting Up Environment Variables

Once you have:
- ✅ Your Apify API Token
- ✅ Your Actor ID (format: `username/actor-name`)

Add these to `web-app/.env.local`:

```bash
# Apify Configuration
APIFY_TOKEN=your-actual-apify-token-here
APIFY_ACTOR_ID=your-username/compliance-news-scraper

# Cron Secret (already generated)
CRON_SECRET=a19779d378b3ba04581fbdd4b572c5790d3e9c54dde0b43aaf87c61d6f5a2366
```

## Next Steps

1. Create/update `.env.local` with the values above
2. Restart your dev server: `npm run dev`
3. Test the integration




