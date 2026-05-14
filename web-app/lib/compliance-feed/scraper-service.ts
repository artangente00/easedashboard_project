import { scrapeRSSFeed } from './rss-scraper';
import { scrapeWithApify, ScrapedItem } from './apify-client';
import * as cheerio from 'cheerio';
import { serverApi } from '@/lib/api-client'


// DEPRECATED: This file is dead code. All prisma calls silently return null.
// The compliance feed scraper needs to be rebuilt against FastAPI endpoints.
// See: backend/app/api/v1/endpoints/ for the backend pattern.
const prisma: any = null
export interface ScrapeResult {
  sourceId: string;
  sourceName?: string;
  regulator?: string;
  stateCode?: string;
  itemsProcessed: number;
  itemsNew: number;
  itemsDuplicate: number;
  errors: string[];
}

export async function scrapeFeedSource(sourceId: string): Promise<ScrapeResult> {
  const source = await prisma.compliance_feed_sources.findUnique({
    where: { id: sourceId },
  });

  if (!source || !source.is_active) {
    throw new Error(`Source ${sourceId} not found or inactive`);
  }

  const result: ScrapeResult = {
    sourceId,
    sourceName: source.name,
    regulator: source.regulator || undefined,
    stateCode: source.state_code || undefined,
    itemsProcessed: 0,
    itemsNew: 0,
    itemsDuplicate: 0,
    errors: [],
  };

  try {
    let items: ScrapedItem[] = [];

    // Scrape based on method
    switch (source.scraping_method) {
      case 'rss':
        const rssItems = await scrapeRSSFeed(source.url);
        items = rssItems.map(item => ({
          ...item,
          rawData: {},
        }));
        break;

      case 'apify':
        // Check if Actor ID is configured - use source's Actor ID or fall back to default
        const actorId = source.apify_actor_id || process.env.APIFY_ACTOR_ID;
        if (!actorId) {
          throw new Error('Apify Actor ID not configured. Set APIFY_ACTOR_ID in environment or configure source.apify_actor_id');
        }
        
        const selectorConfig = (source.selector_config as any) || {};
        items = await scrapeWithApify({
          url: source.url,
          sourceName: source.name,
          sourceType: source.source_type as 'news' | 'enforcement',
          selectorConfig,
          maxItems: 50,
        }, actorId); // Pass the Actor ID
        break;

      case 'cheerio':
        // Simple HTML scraping (for future implementation)
        const cheerioConfig = (source.selector_config as any) || {};
        items = await scrapeWithCheerio(source.url, cheerioConfig);
        break;

      default:
        throw new Error(`Unknown scraping method: ${source.scraping_method}`);
    }

    result.itemsProcessed = items.length;

    // Process each item
    for (const item of items) {
      try {
        // Check for duplicates
        const existing = await prisma.compliance_feed_items.findUnique({
          where: { content_hash: item.contentHash },
        });

        if (existing) {
          result.itemsDuplicate++;
          continue;
        }

        // Create new feed item
        await prisma.compliance_feed_items.create({
          data: {
            source_id: source.id,
            title: item.title,
            link: item.link,
            summary: item.summary || null,
            posted_date: item.postedDate ? new Date(item.postedDate) : null,
            state_code: (item as any).extractedState || source.state_code, // Use extracted state if available
            regulator: source.regulator,
            item_type: source.source_type === 'enforcement' ? 'enforcement' : 'news',
            tags: (item as any).tags || [], // Store auto-generated tags
            content_hash: item.contentHash,
            raw_data: {
              ...(item.rawData || {}),
              relevanceScore: (item as any).relevanceScore || null, // Store relevance score in raw_data
            },
            status: 'new',
          },
        });

        result.itemsNew++;
      } catch (error: any) {
        result.errors.push(`Error processing item "${item.title}": ${error.message}`);
      }
    }

    // Update source stats
    const successRate = result.itemsProcessed > 0
      ? ((result.itemsNew + result.itemsDuplicate) / result.itemsProcessed) * 100
      : 100;

    await prisma.compliance_feed_sources.update({
      where: { id: source.id },
      data: {
        last_scraped_at: new Date(),
        last_success_at: result.errors.length === 0 ? new Date() : undefined,
        last_error: result.errors.length > 0 ? result.errors[0] : null,
        error_count: result.errors.length > 0 ? source.error_count + 1 : source.error_count,
        success_rate: successRate,
      },
    });

    return result;
  } catch (error: any) {
    // Update source with error
    await prisma.compliance_feed_sources.update({
      where: { id: source.id },
      data: {
        last_scraped_at: new Date(),
        last_error: error.message,
        error_count: source.error_count + 1,
      },
    });

    throw error;
  }
}

async function scrapeWithCheerio(url: string, config: any): Promise<ScrapedItem[]> {
  // Future implementation for simple HTML scraping
  const response = await fetch(url);
  const html = await response.text();
  const $ = cheerio.load(html);
  
  // Implementation would go here
  return [];
}

export async function scrapeAllActiveSources(): Promise<ScrapeResult[]> {
  const sources = await prisma.compliance_feed_sources.findMany({
    where: { is_active: true },
    orderBy: { name: 'asc' },
  });

  const results: ScrapeResult[] = [];

  for (const source of sources) {
    try {
      console.log(`[Scraper] Processing source: ${source.name} (${source.scraping_method})`);
      const result = await scrapeFeedSource(source.id);
      results.push(result);
      
      if (result.errors.length > 0) {
        console.warn(`[Scraper] Source ${source.name} had ${result.errors.length} errors:`, result.errors[0]);
      } else {
        console.log(`[Scraper] Source ${source.name}: ${result.itemsNew} new, ${result.itemsDuplicate} duplicates`);
      }
      
      // Add delay between sources to be respectful (shorter delay for faster processing)
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error: any) {
      console.error(`[Scraper] Failed to scrape source ${source.name}:`, error.message);
      results.push({
        sourceId: source.id,
        sourceName: source.name,
        regulator: source.regulator || undefined,
        stateCode: source.state_code || undefined,
        itemsProcessed: 0,
        itemsNew: 0,
        itemsDuplicate: 0,
        errors: [error.message || 'Unknown error'],
      });
    }
  }

  return results;
}

