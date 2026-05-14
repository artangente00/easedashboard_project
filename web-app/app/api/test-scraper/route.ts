export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server';
import { scrapeAllActiveSources } from '@/lib/compliance-feed/scraper-service';

/**
 * GET /api/test-scraper
 * Test endpoint for scraping (no auth required for local testing)
 */
export async function GET(request: NextRequest) {
  try {
    // Only allow in development
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'This endpoint is only available in development' },
        { status: 403 }
      );
    }

    console.log('[Test Scraper] Starting compliance feed scraping...');
    const results = await scrapeAllActiveSources();

    const summary = {
      totalSources: results.length,
      totalProcessed: results.reduce((sum, r) => sum + r.itemsProcessed, 0),
      totalNew: results.reduce((sum, r) => sum + r.itemsNew, 0),
      totalDuplicate: results.reduce((sum, r) => sum + r.itemsDuplicate, 0),
      sourcesWithErrors: results.filter(r => r.errors.length > 0).length,
    };

    console.log('[Test Scraper] Completed:', summary);

    return NextResponse.json({
      success: true,
      ...summary,
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('[Test Scraper] Error:', error);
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




