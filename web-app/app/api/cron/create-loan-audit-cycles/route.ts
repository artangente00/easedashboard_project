export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { createQuarterlyCyclesForClients } from '@/lib/loan-audits/auto-cycle-creation'

/**
 * GET /api/cron/create-loan-audit-cycles
 * Scheduled job to run quarterly (Jan 1, Apr 1, Jul 1, Oct 1)
 * Configure in Vercel Cron or your scheduler
 * 
 * Schedule: "0 0 1 1,4,7,10 *" (1st day of each quarter at midnight UTC)
 */
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET
    
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return new Response('Unauthorized', { status: 401 })
    }

    console.log('[Cron] Starting quarterly loan audit cycle creation...')
    const results = await createQuarterlyCyclesForClients()

    console.log('[Cron] Completed:', results)

    return NextResponse.json({
      success: true,
      ...results,
      timestamp: new Date().toISOString(),
    })
  } catch (error: any) {
    console.error('[Cron] Error in create-loan-audit-cycles:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Failed to create cycles',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    )
  }
}



