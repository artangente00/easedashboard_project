export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/loan-audits/all - Get all loan audits across all clients
 *
 * Query parameters:
 * - status: Filter by audit status
 * - assignedTo: Filter by assigned user
 * - clientId: Filter by client
 * - cycleId: Filter by cycle
 * - search: Search query
 * - startDate: Filter by date range start (ISO string)
 * - endDate: Filter by date range end (ISO string)
 * - sortBy: Sort field (created_at, updated_at, due_date, loan_number)
 * - sortOrder: Sort order (asc, desc)
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 50, max: 100)
 * - includeMetrics: Include aggregation metrics (true/false)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const params: Record<string, string> = {}

    const statusFilter = searchParams.get('status')
    const assignedToFilter = searchParams.get('assignedTo')
    const clientIdFilter = searchParams.get('clientId')
    const cycleIdFilter = searchParams.get('cycleId')
    const searchQuery = searchParams.get('search')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const sortBy = searchParams.get('sortBy')
    const sortOrder = searchParams.get('sortOrder')
    const page = searchParams.get('page')
    const limit = searchParams.get('limit')
    const includeMetrics = searchParams.get('includeMetrics')

    if (statusFilter) params.status = statusFilter
    if (assignedToFilter) params.assignedTo = assignedToFilter
    if (clientIdFilter) params.clientId = clientIdFilter
    if (cycleIdFilter) params.cycleId = cycleIdFilter
    if (searchQuery) params.search = searchQuery
    if (startDate) params.startDate = startDate
    if (endDate) params.endDate = endDate
    if (sortBy) params.sortBy = sortBy
    if (sortOrder) params.sortOrder = sortOrder
    if (page) params.page = page
    if (limit) params.limit = limit
    if (includeMetrics) params.includeMetrics = includeMetrics

    const result = await serverApi.get('/loan-audits/all', params)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('[Loan Audits API] Error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch loan audits' },
      { status: error.status || 500 }
    )
  }
}
