import Parser from 'rss-parser';
import crypto from 'crypto';

const parser = new Parser({
  timeout: 10000,
  customFields: {
    item: ['pubDate', 'content:encoded', 'description'],
  },
});

export interface RSSItem {
  title: string;
  link: string;
  summary: string;
  postedDate: string | null;
  contentHash: string;
}

export async function scrapeRSSFeed(url: string): Promise<RSSItem[]> {
  try {
    // Validate URL format
    if (!url || !url.startsWith('http')) {
      throw new Error('Invalid URL format');
    }

    // Try to parse the feed with better error handling
    const feed = await parser.parseURL(url);
    
    if (!feed || !feed.items) {
      return [];
    }
    
    return feed.items
      .filter(item => item.title && (item.link || item.guid)) // Only include items with title and link
      .map(item => {
        const title = item.title || '';
        const link = item.link || item.guid || '';
        const summary = item.contentSnippet || item.content || item.description || '';
        
        // Parse date
        let postedDate: string | null = null;
        if (item.pubDate) {
          const date = new Date(item.pubDate);
          if (!isNaN(date.getTime())) {
            postedDate = date.toISOString();
          }
        }

        // Create content hash
        const contentHash = crypto
          .createHash('sha256')
          .update(`${title}|${link}`)
          .digest('hex');

        return {
          title,
          link,
          summary: summary.substring(0, 500), // Limit summary length
          postedDate,
          contentHash,
        };
      });
  } catch (error: any) {
    // Provide more specific error messages
    if (error.message?.includes('404')) {
      throw new Error(`RSS feed not found (404): ${url}`);
    } else if (error.message?.includes('ENOTFOUND')) {
      throw new Error(`Domain not found: ${url}`);
    } else if (error.message?.includes('timeout')) {
      throw new Error(`Request timeout: ${url}`);
    } else if (error.message?.includes('Attribute without value') || error.message?.includes('XML')) {
      throw new Error(`Invalid XML/RSS format: ${url}`);
    } else {
      throw new Error(`RSS scraping failed: ${error.message || 'Unknown error'}`);
    }
  }
}

