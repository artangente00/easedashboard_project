export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/cycles/[cycleId]
 * Get a single audit cycle
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cycleId: string }> }
) {
  try {
    const { id: clientId, cycleId } = await params

    const data = await serverApi.get(`/clients/${clientId}/audit-hound/cycles/${cycleId}`)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching audit cycle:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Audit cycle not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch audit cycle' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/clients/[id]/audit-hound/cycles/[cycleId]
 * Update an audit cycle
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cycleId: string }> }
) {
  try {
    const { id: clientId, cycleId } = await params
    const body = await request.json()

    // Validate cycle type if provided
    if (body.cycleType && !['monthly', 'quarterly'].includes(body.cycleType)) {
      return NextResponse.json(
        { error: 'Invalid cycleType' },
        { status: 400 }
      )
    }

    // Validate status if provided
    if (body.status && !['pending', 'in_progress', 'completed'].includes(body.status)) {
      return NextResponse.json(
        { error: 'Invalid status' },
        { status: 400 }
      )
    }

    const data = await serverApi.put(`/clients/${clientId}/audit-hound/cycles/${cycleId}`, body)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error updating audit cycle:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Audit cycle not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to update audit cycle' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/audit-hound/cycles/[cycleId]
 * Delete an audit cycle
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cycleId: string }> }
) {
  try {
    const { id: clientId, cycleId } = await params

    await serverApi.delete(`/clients/${clientId}/audit-hound/cycles/${cycleId}`)

    return NextResponse.json({ message: 'Audit cycle deleted successfully' })
  } catch (error: any) {
    console.error('Error deleting audit cycle:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Audit cycle not found' },
        { status: 404 }
      )
    }
    if (error.status === 400) {
      return NextResponse.json(
        { error: 'Cannot delete cycle with existing findings or reports' },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to delete audit cycle' },
      { status: 500 }
    )
  }
}
