import { ApifyClient } from 'apify-client';

// Lazy initialization - only create client when needed
function getApifyClient() {
  const APIFY_TOKEN = process.env.APIFY_TOKEN;
  
  if (!APIFY_TOKEN) {
    throw new Error('APIFY_TOKEN environment variable is required');
  }
  
  return new ApifyClient({
    token: APIFY_TOKEN,
  });
}

function getApifyActorId() {
  return process.env.APIFY_ACTOR_ID || 'your-username/compliance-news-scraper';
}

export interface ScrapeInput {
  url: string;
  sourceName: string;
  sourceType: 'news' | 'enforcement';
  selectorConfig?: {
    itemSelector?: string;
    titleSelector?: string;
    linkSelector?: string;
    dateSelector?: string;
    summarySelector?: string;
    filterKeywords?: string[];
    clickIntoItems?: boolean;
    yearBased?: boolean;
    currentYear?: number;
    urlPattern?: string;
    separatedByYear?: boolean;
    waitForSelector?: string;
    loadMoreButton?: string;
    paginationSelector?: string;
    searchForm?: {
      inputSelector?: string;
      buttonSelector?: string;
      searchTerm?: string;
    };
  };
  maxItems?: number;
}

export interface ScrapedItem {
  title: string;
  link: string;
  summary: string;
  postedDate: string | null;
  contentHash: string;
  rawData: any;
}

export interface ScrapeResult {
  sourceName: string;
  sourceType: string;
  url: string;
  itemsFound: number;
  items: ScrapedItem[];
  scrapedAt: string;
}

export async function scrapeWithApify(input: ScrapeInput, customActorId?: string): Promise<ScrapedItem[]> {
  try {
    const client = getApifyClient();
    // Use custom Actor ID if provided, otherwise use default from env
    const actorId = customActorId || getApifyActorId();
    
    if (!actorId || actorId === 'your-username/compliance-news-scraper') {
      throw new Error('Apify Actor ID not configured. Please set APIFY_ACTOR_ID in environment or configure source.');
    }
    
    // Start the Actor run
    const run = await client.actor(actorId).call(input);
    
    // Wait for the run to finish by polling (up to 5 minutes)
    const maxWaitTime = 300000; // 5 minutes in milliseconds
    const pollInterval = 2000; // Check every 2 seconds
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWaitTime) {
      const runInfo = await client.run(run.id).get();
      
      if (runInfo && (runInfo.status === 'SUCCEEDED' || runInfo.status === 'FAILED' || runInfo.status === 'ABORTED')) {
        break;
      }
      if (!runInfo) {
        break;
      }
      
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    }
    
    // Check final status
    const finalRunInfo = await client.run(run.id).get();
    if (!finalRunInfo) {
      throw new Error('Failed to get run info');
    }
    if (finalRunInfo.status !== 'SUCCEEDED') {
      // Try to get error details from logs
      let errorDetails = `Status: ${finalRunInfo.status}`;
      try {
        const logs = await client.log(run.id).get();
        const logsObj = logs as any;
        if (logsObj && logsObj.logs && Array.isArray(logsObj.logs) && logsObj.logs.length > 0) {
          const errorLogs = logsObj.logs.filter((log: any) => 
            log.level === 'ERROR' || log.level === 'WARNING'
          );
          if (errorLogs.length > 0) {
            errorDetails = errorLogs.slice(-3).map((log: any) => log.message).join('; ');
          }
        }
      } catch (e) {
        // If we can't get logs, just use status
      }
      throw new Error(`Apify Actor run failed: ${errorDetails}`);
    }

    // Get the results
    const { items } = await client.dataset(run.defaultDatasetId).listItems();
    
    if (!items || items.length === 0) {
      return [];
    }

    // The Actor returns an array with one object containing all items
    const rawResult = items[0] as Record<string, any>;
    const result: ScrapeResult = {
      sourceName: rawResult.sourceName || '',
      sourceType: rawResult.sourceType || '',
      url: rawResult.url || '',
      itemsFound: rawResult.itemsFound || 0,
      items: rawResult.items || [],
      scrapedAt: rawResult.scrapedAt || new Date().toISOString(),
    };
    
    return result.items || [];
  } catch (error: any) {
    console.error(`Apify scraping failed for ${input.sourceName}:`, error);
    
    // Provide more specific error messages
    if (error.message?.includes('not found') || error.message?.includes('Actor with this name')) {
      throw new Error(`Apify Actor not found: ${customActorId || getApifyActorId()}. Please verify the Actor exists and is accessible.`);
    } else if (error.message?.includes('unauthorized') || error.message?.includes('401')) {
      throw new Error('Apify authentication failed. Please check your APIFY_TOKEN.');
    } else {
      throw new Error(`Apify scraping failed: ${error.message || 'Unknown error'}`);
    }
  }
}

export async function checkApifyRunStatus(runId: string) {
  const client = getApifyClient();
  const run = await client.run(runId).get();
  if (!run) {
    throw new Error(`Run ${runId} not found`);
  }
  return {
    status: run.status,
    startedAt: run.startedAt,
    finishedAt: run.finishedAt,
  };
}

