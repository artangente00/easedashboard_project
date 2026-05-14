export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server';
import { scrapeAllActiveSources } from '@/lib/compliance-feed/scraper-service';

/**
 * GET /api/cron/scrape-compliance-feeds
 * Scheduled job to scrape all active compliance feed sources
 * 
 * Schedule: Daily at 8 AM UTC
 * Vercel Cron: "0 8 * * *"
 */
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    console.log('[Cron] Starting compliance feed scraping...');
    const results = await scrapeAllActiveSources();

    const summary = {
      totalSources: results.length,
      totalProcessed: results.reduce((sum, r) => sum + r.itemsProcessed, 0),
      totalNew: results.reduce((sum, r) => sum + r.itemsNew, 0),
      totalDuplicate: results.reduce((sum, r) => sum + r.itemsDuplicate, 0),
      sourcesWithErrors: results.filter(r => r.errors.length > 0).length,
    };

    console.log('[Cron] Completed:', summary);

    return NextResponse.json({
      success: true,
      ...summary,
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('[Cron] Error in scrape-compliance-feeds:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to scrape feeds',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}




