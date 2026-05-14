export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PUT /api/lo-comp-audits/[id]/comp-events/[eventId]
 * Updates a compensation event
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; eventId: string }> }
) {
  try {
    const { id: auditId, eventId } = await params
    const body = await request.json()

    const event = await serverApi.put(`/lo-comp-audits/${auditId}/comp-events/${eventId}`, body)

    return NextResponse.json(event)
  } catch (error: any) {
    console.error('Error updating comp event:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update comp event' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/lo-comp-audits/[id]/comp-events/[eventId]
 * Deletes a compensation event
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; eventId: string }> }
) {
  try {
    const { id: auditId, eventId } = await params

    await serverApi.delete(`/lo-comp-audits/${auditId}/comp-events/${eventId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting comp event:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete comp event' },
      { status: error.status || 500 }
    )
  }
}
