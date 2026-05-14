export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * Cron job to reset license renewal status to "Not Submitted" on November 1 each year
 * This should be scheduled to run on November 1 at midnight UTC
 *
 * Vercel Cron Configuration (add to vercel.json):
 * {
 *   "crons": [{
 *     "path": "/api/cron/reset-license-renewal-status",
 *     "schedule": "0 0 1 11 *"
 *   }]
 * }
 */
export async function GET(request: NextRequest) {
  try {
    // Verify this is a cron request (fail-closed: reject if secret unset or mismatch)
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get current date
    const now = new Date()
    const currentMonth = now.getMonth() + 1 // 1-12
    const currentDay = now.getDate() // 1-31

    // Only run on November 1
    if (currentMonth !== 11 || currentDay !== 1) {
      return NextResponse.json({
        message: 'Not November 1, skipping renewal status reset',
        currentDate: now.toISOString(),
      })
    }

    // Find all clients where EASE handles company license renewals
    const clientsWithRenewals: any[] = await serverApi.get('/clients', {
      handles_company_license_renewals: 'true',
      fields: 'id',
    })

    const clientIds = clientsWithRenewals.map(c => c.id)

    if (clientIds.length === 0) {
      return NextResponse.json({
        message: 'No clients found with EASE handling license renewals',
        resetCount: 0,
      })
    }

    // Reset renewal_status to "Not Submitted" for all licenses belonging to these clients
    // TODO: Replace with appropriate FastAPI endpoint for bulk update
    const result = await serverApi.post('/company-licenses/bulk-reset-renewal-status', {
      client_ids: clientIds,
      renewal_status: 'Not Submitted',
    })

    return NextResponse.json({
      message: 'License renewal status reset completed',
      resetCount: result.count || 0,
      clientsProcessed: clientIds.length,
      date: now.toISOString(),
    })
  } catch (error: any) {
    console.error('Error resetting license renewal status:', error)
    return NextResponse.json(
      {
        error: error.message || 'Failed to reset license renewal status',
        details: error.stack,
      },
      { status: 500 }
    )
  }
}

// Also support POST for manual triggers (optional)
export async function POST(request: NextRequest) {
  return GET(request)
}
