export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/runs
 * Get all audit runs for a client with optional filtering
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
    const entityId = searchParams.get('entityId')
    const cycleId = searchParams.get('cycleId')
    const status = searchParams.get('status')
    const runType = searchParams.get('runType')

    if (entityId) queryParams.entityId = entityId
    if (cycleId) queryParams.cycleId = cycleId
    if (status) queryParams.status = status
    if (runType) queryParams.runType = runType

    const data = await serverApi.get(`/clients/${clientId}/audit-hound/runs`, queryParams)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching audit runs:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch audit runs' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/audit-hound/runs
 * Create a new audit run
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()

    const {
      entityId,
      runType,
      runLabel,
    } = body

    // Validate required fields
    if (!entityId || !runType || !runLabel) {
      return NextResponse.json(
        { error: 'Missing required fields: entityId, runType, runLabel' },
        { status: 400 }
      )
    }

    // Validate run type
    if (!['monthly_monitor', 'quarterly_monitor', 'ad_hoc'].includes(runType)) {
      return NextResponse.json(
        { error: 'Invalid runType. Must be "monthly_monitor", "quarterly_monitor", or "ad_hoc"' },
        { status: 400 }
      )
    }

    // Validate status if provided
    if (body.status && !['not_started', 'queued', 'in_progress', 'completed', 'validated'].includes(body.status)) {
      return NextResponse.json(
        { error: 'Invalid status' },
        { status: 400 }
      )
    }

    const data = await serverApi.post(`/clients/${clientId}/audit-hound/runs`, body)

    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    console.error('Error creating audit run:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: error.body?.error || 'Not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to create audit run' },
      { status: 500 }
    )
  }
}
