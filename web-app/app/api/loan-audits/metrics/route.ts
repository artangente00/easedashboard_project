export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/loan-audits/metrics - Get comprehensive metrics for loan audits
 *
 * Query parameters:
 * - startDate: Filter by date range start (ISO string)
 * - endDate: Filter by date range end (ISO string)
 * - period: Period granularity (daily, weekly, monthly, quarterly) - default: quarterly
 * - clientId: Filter by client
 * - assignedTo: Filter by assigned user
 * - status: Filter by status
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const params: Record<string, string> = {}

    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const period = searchParams.get('period')
    const clientIdFilter = searchParams.get('clientId')
    const assignedToFilter = searchParams.get('assignedTo')
    const statusFilter = searchParams.get('status')

    if (startDate) params.startDate = startDate
    if (endDate) params.endDate = endDate
    if (period) params.period = period
    if (clientIdFilter) params.clientId = clientIdFilter
    if (assignedToFilter) params.assignedTo = assignedToFilter
    if (statusFilter) params.status = statusFilter

    const metrics = await serverApi.get('/loan-audits/metrics', params)

    return NextResponse.json(metrics)
  } catch (error: any) {
    console.error('[Loan Audits Metrics API] Error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch metrics' },
      { status: error.status || 500 }
    )
  }
}
