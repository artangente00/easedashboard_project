export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/runs/[runId]
 * Get a single audit run with full details
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; runId: string }> }
) {
  try {
    const { id: clientId, runId } = await params

    const data = await serverApi.get(`/clients/${clientId}/audit-hound/runs/${runId}`)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching audit run:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Audit run not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch audit run' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/clients/[id]/audit-hound/runs/[runId]
 * Update an audit run (status, metrics, etc.)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; runId: string }> }
) {
  try {
    const { id: clientId, runId } = await params
    const body = await request.json()

    // Validate status if provided
    if (body.status && !['not_started', 'queued', 'in_progress', 'completed', 'validated'].includes(body.status)) {
      return NextResponse.json(
        { error: 'Invalid status' },
        { status: 400 }
      )
    }

    // Validate run type if provided
    if (body.runType && !['monthly_monitor', 'quarterly_monitor', 'ad_hoc'].includes(body.runType)) {
      return NextResponse.json(
        { error: 'Invalid runType' },
        { status: 400 }
      )
    }

    const data = await serverApi.put(`/clients/${clientId}/audit-hound/runs/${runId}`, body)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error updating audit run:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Audit run not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to update audit run' },
      { status: 500 }
    )
  }
}
