export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/cycles
 * Get all audit cycles for a client
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)

    // Get filter parameters
    const queryParams: Record<string, string> = {}
    const status = searchParams.get('status')
    const cycleType = searchParams.get('cycleType')
    if (status) queryParams.status = status
    if (cycleType) queryParams.cycleType = cycleType

    const data = await serverApi.get(`/clients/${clientId}/audit-hound/cycles`, queryParams)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching audit cycles:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch audit cycles' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/audit-hound/cycles
 * Create a new audit cycle
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()

    const {
      cyclePeriodStart,
      cyclePeriodEnd,
      cycleType,
      status = 'pending',
    } = body

    // Validate required fields
    if (!cyclePeriodStart || !cyclePeriodEnd || !cycleType) {
      return NextResponse.json(
        { error: 'Missing required fields: cyclePeriodStart, cyclePeriodEnd, cycleType' },
        { status: 400 }
      )
    }

    // Validate cycle type
    if (!['monthly', 'quarterly'].includes(cycleType)) {
      return NextResponse.json(
        { error: 'Invalid cycleType. Must be "monthly" or "quarterly"' },
        { status: 400 }
      )
    }

    // Validate status
    if (!['pending', 'in_progress', 'completed'].includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status. Must be "pending", "in_progress", or "completed"' },
        { status: 400 }
      )
    }

    const data = await serverApi.post(`/clients/${clientId}/audit-hound/cycles`, body)

    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    console.error('Error creating audit cycle:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to create audit cycle' },
      { status: 500 }
    )
  }
}
