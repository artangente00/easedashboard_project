export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { hasQuarterEnded, computeIsLate } from '@/lib/mcr-helpers'

/**
 * Cron job to reset MCR filing statuses to "not_started" when quarters end
 * This should be scheduled to run daily (e.g., at midnight UTC)
 *
 * Vercel Cron Configuration (add to vercel.json):
 * {
 *   "crons": [{
 *     "path": "/api/cron/mcr-reset-quarter-status",
 *     "schedule": "0 0 * * *"
 *   }]
 * }
 *
 * Logic:
 * - Find all MCR periods where period_end date has passed
 * - For filings with status 'not_started' or 'not_required', ensure they're set to 'not_started'
 * - Only reset once per quarter (check activity log to avoid duplicate resets)
 * - Log activity for each reset
 */
export async function GET(request: NextRequest) {
  try {
    // Verify this is a cron request (optional security check)
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET

    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    // Fetch all MCR periods that have ended
    const endedPeriods: any[] = await serverApi.get('/mcr-periods', {
      period_end_lte: today.toISOString(),
      include_filings: 'true',
      include_activities: 'true',
    })

    if (!endedPeriods || endedPeriods.length === 0) {
      return NextResponse.json({
        message: 'No periods found that have ended',
        resetCount: 0,
        date: now.toISOString(),
      })
    }

    let totalResetCount = 0
    const resetDetails: Array<{
      periodId: string
      year: number
      quarter: string
      filingId: string
      stateCode: string
      oldStatus: string
    }> = []

    // Process each ended period
    for (const period of endedPeriods) {
      const quarterEnded = hasQuarterEnded(period.period_end)

      if (!quarterEnded) {
        continue // Skip if quarter hasn't actually ended yet
      }

      // Check if we've already reset this period (by checking activity logs)
      const hasBeenReset = period.filings?.some((filing: any) =>
        filing.activities?.some((activity: any) =>
          activity.action?.includes('Quarter ended - status reset')
        )
      )

      if (hasBeenReset) {
        continue // Skip if already reset
      }

      // Find filings that should be reset (only initial states)
      const filingsToReset = (period.filings || []).filter((filing: any) => {
        const resetStates = ['not_started', 'not_required']
        return resetStates.includes(filing.status)
      })

      // Reset each filing
      // TODO: ensure atomicity - these sequential calls should ideally be a single transaction
      for (const filing of filingsToReset) {
        const oldStatus = filing.status

        // Update filing status
        await serverApi.patch(`/mcr-filings/${filing.id}`, {
          status: 'not_started',
          is_late: computeIsLate(period.due_date, 'not_started'),
          updated_at: now.toISOString(),
        })

        // Log activity
        await serverApi.post('/mcr-filing-activities', {
          filing_id: filing.id,
          action: `Quarter ended - status reset to 'not_started'`,
          details: `Status changed from '${oldStatus}' to 'not_started' for ${period.year} ${period.quarter} after quarter end date (${new Date(period.period_end).toISOString().split('T')[0]})`,
        })

        totalResetCount++
        resetDetails.push({
          periodId: period.id,
          year: period.year,
          quarter: period.quarter,
          filingId: filing.id,
          stateCode: filing.state_code,
          oldStatus: oldStatus,
        })
      }
    }

    return NextResponse.json({
      message: `Reset ${totalResetCount} filing(s) for ${endedPeriods.length} period(s)`,
      resetCount: totalResetCount,
      periodsProcessed: endedPeriods.length,
      resetDetails: resetDetails,
      date: now.toISOString(),
    })
  } catch (error: any) {
    console.error('Error resetting MCR quarter statuses:', error)
    return NextResponse.json(
      {
        error: error.message || 'Failed to reset MCR quarter statuses',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      },
      { status: 500 }
    )
  }
}

// Also support POST for manual triggers (optional)
export async function POST(request: NextRequest) {
  return GET(request)
}
