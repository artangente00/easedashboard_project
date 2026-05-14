export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { getClientFriendlyStatus } from '@/lib/tickets/client-status-mapping'
import type { TicketStatus } from '@/lib/tickets/domain/ticket.types'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

/**
 * GET /api/tickets/client-stats - Get activity statistics for client view
 * Query params:
 *   - clientId: client ID (required)
 *   - months: number of months to include (default: 6)
 */
export async function GET(request: NextRequest) {
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get('clientId')
    const months = parseInt(searchParams.get('months') || '6', 10)

    if (!clientId) {
      return NextResponse.json(
        { error: 'clientId is required' },
        { status: 400 }
      )
    }

    // Fetch tickets for this client from backend
    const tickets = await serverApi.get<any[]>(`/clients/${clientId}/tickets`)

    // Calculate date range
    const now = new Date()
    const startDate = new Date()
    startDate.setMonth(now.getMonth() - months)
    startDate.setDate(1)
    startDate.setHours(0, 0, 0, 0)

    // Filter to date range
    const filteredTickets = (tickets || []).filter(t => {
      const created = new Date(t.created_at)
      return created >= startDate
    })

    // Generate month buckets
    const monthBuckets: Record<string, {
      count: number
      byCategory: Record<string, number>
    }> = {}

    for (let i = 0; i < months; i++) {
      const date = new Date(now)
      date.setMonth(date.getMonth() - i)
      const monthKey = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
      monthBuckets[monthKey] = {
        count: 0,
        byCategory: {} as Record<string, number>
      }
    }

    // Count tickets by month and category
    filteredTickets.forEach((ticket: any) => {
      const ticketDate = new Date(ticket.created_at)
      const monthKey = ticketDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })

      if (monthBuckets[monthKey]) {
        monthBuckets[monthKey].count++
        const category = ticket.category || 'unknown'
        if (!monthBuckets[monthKey].byCategory[category]) {
          monthBuckets[monthKey].byCategory[category] = 0
        }
        monthBuckets[monthKey].byCategory[category]++
      }
    })

    // Convert to array format (reverse chronological)
    const activity = Object.entries(monthBuckets)
      .reverse()
      .map(([month, data]) => ({
        month: month.split(' ')[0],
        count: data.count,
        byCategory: data.byCategory
      }))

    // Calculate status counts using client-friendly mapping
    const statusCounts = {
      open: 0,
      inProgress: 0,
      waitingOnYou: 0,
      submitted: 0,
      closed: 0
    }

    filteredTickets.forEach((ticket: any) => {
      const status = (ticket.status || '').toUpperCase()
      const clientStatus = getClientFriendlyStatus(status as TicketStatus)

      switch (clientStatus) {
        case 'Submitted':
          statusCounts.submitted++
          statusCounts.open++
          break
        case 'In Progress':
          statusCounts.inProgress++
          statusCounts.open++
          break
        case 'Waiting on You':
          statusCounts.waitingOnYou++
          statusCounts.open++
          break
        case 'Resolved':
        case 'Closed':
          statusCounts.closed++
          break
      }
    })

    return NextResponse.json({
      activity,
      statusCounts
    })
  } catch (error: any) {
    console.error('Error fetching client stats:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch statistics' },
      { status: 500 }
    )
  }
}
