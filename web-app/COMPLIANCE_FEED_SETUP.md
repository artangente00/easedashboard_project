# Compliance News Feed Setup Guide

## Environment Variables

Add the following environment variables to your `.env.local` file:

```bash
# Apify Configuration
APIFY_TOKEN=your-apify-token-here
APIFY_ACTOR_ID=your-username/compliance-news-scraper

# Cron Secret (for securing cron endpoints)
CRON_SECRET=your-random-secret-here
```

### Getting Your Apify Token

1. Create an account at https://apify.com
2. Go to Settings → Integrations
3. Copy your API token
4. Paste it as `APIFY_TOKEN` in `.env.local`

### Setting Up Apify Actor

1. Go to https://apify.com/console
2. Create a new Actor
3. Upload the code from `apify-actors/compliance-news-scraper/`
4. Note your Actor ID (format: `username/actor-name`)
5. Set `APIFY_ACTOR_ID` in `.env.local`

### CRON_SECRET

Generate a random secret string for securing your cron endpoints. You can use:
```bash
openssl rand -hex 32
```

## Database Setup

1. Run migration `072_add_compliance_feed_tables.sql` in Supabase SQL Editor
2. Run seed script `073_seed_compliance_feed_sources.sql` to populate initial sources
3. Run `npx prisma generate` to update Prisma client

## Testing

1. Test RSS scraping by manually calling the cron endpoint:
   ```bash
   curl -H "Authorization: Bearer YOUR_CRON_SECRET" https://your-domain.com/api/cron/scrape-compliance-feeds
   ```

2. Check the compliance news feed page at `/compliance-news-feed`

3. Verify items are being created in the database

## Notes

- The cron job runs daily at 8 AM UTC
- RSS sources are scraped for free
- Apify sources require an Apify account (usage-based pricing)
- Selector configs may need adjustment after initial testing




