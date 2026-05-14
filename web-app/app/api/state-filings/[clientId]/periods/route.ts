export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/state-filings/:clientId/periods
// Returns all state filing periods for a client with summary statistics
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ clientId: string }> }
) {
  try {
    const resolvedParams = await params
    const clientId = resolvedParams.clientId

    // Verify client exists
    let client: any
    try {
      client = await serverApi.get(`/clients/${clientId}`)
    } catch (error: any) {
      if (error.status === 404) {
        return NextResponse.json(
          { error: 'Client not found' },
          { status: 404 }
        )
      }
      throw error
    }

    // Fetch all periods for this client from FastAPI
    const periodsData = await serverApi.get('/state-filing-periods', {
      client_id: clientId,
      sort_by: 'year',
      sort_order: 'desc'
    })
    const periods = periodsData.items || periodsData || []

    // Calculate summary statistics for each period
    const periodsWithStats = periods.map((period: any) => {
      const filings = period.filings || []
      const totalFilings = filings.length
      const accepted = filings.filter((f: any) => f.status === 'accepted').length
      const filedPendingAcceptance = filings.filter((f: any) => f.status === 'filed_pending_acceptance').length
      const awaitingClientConfirmation = filings.filter((f: any) => f.status === 'awaiting_client_confirmation').length
      const inProgress = filings.filter((f: any) =>
        f.status === 'in_progress_data' || f.status === 'internal_sanity_check'
      ).length
      const notStarted = filings.filter((f: any) => f.status === 'not_started').length
      const notRequired = filings.filter((f: any) => f.status === 'not_required').length
      const overdue = filings.filter((f: any) => f.is_late).length

      // Determine overall status
      let status: 'complete' | 'in_progress' | 'late' | 'not_started'
      if (totalFilings === 0) {
        status = 'not_started'
      } else if (overdue > 0) {
        status = 'late'
      } else if (accepted === totalFilings && totalFilings > 0) {
        status = 'complete'
      } else {
        status = 'in_progress'
      }

      // Get email sent date (from any filing in the period)
      const emailSentAt = filings.find((f: any) => f.client_email_sent_at)?.client_email_sent_at || null

      const periodStart = typeof period.period_start === 'string' ? period.period_start.split('T')[0] : new Date(period.period_start).toISOString().split('T')[0]
      const periodEnd = typeof period.period_end === 'string' ? period.period_end.split('T')[0] : new Date(period.period_end).toISOString().split('T')[0]

      return {
        id: period.id,
        year: period.year,
        periodStart,
        periodEnd,
        filingCounts: {
          total: totalFilings,
          accepted,
          filedPendingAcceptance,
          awaitingClientConfirmation,
          inProgress,
          notStarted,
          notRequired,
          overdue
        },
        status,
        emailSentAt
      }
    })

    return NextResponse.json({
      periods: periodsWithStats
    })
  } catch (error: any) {
    console.error('Error fetching state filing periods:', error)
    return NextResponse.json(
      {
        error: error.message || 'Failed to fetch state filing periods',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    )
  }
}
