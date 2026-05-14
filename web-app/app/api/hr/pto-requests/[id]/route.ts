export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/hr/pto-requests/[id] - Get PTO request by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const ptoRequest = await serverApi.get(`/pto-requests/${id}`)
    return NextResponse.json(ptoRequest)
  } catch (error: any) {
    console.error('Error fetching PTO request:', error)
    return NextResponse.json(
      { error: 'Failed to fetch PTO request', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/hr/pto-requests/[id] - Update PTO request
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const updateData: Record<string, any> = {}

    if (body.request_type !== undefined) updateData.request_type = body.request_type
    if (body.start_date !== undefined) updateData.start_date = body.start_date
    if (body.end_date !== undefined) updateData.end_date = body.end_date
    if (body.total_days !== undefined) updateData.total_days = parseFloat(body.total_days)
    if (body.reason !== undefined) updateData.reason = body.reason || null

    const updated = await serverApi.put(`/pto-requests/${id}`, updateData)
    return NextResponse.json(updated)
  } catch (error: any) {
    console.error('Error updating PTO request:', error)
    return NextResponse.json(
      { error: 'Failed to update PTO request', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/hr/pto-requests/[id] - Patch PTO request
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const updated = await serverApi.patch(`/pto-requests/${id}`, body)
    return NextResponse.json(updated)
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to patch PTO request', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/hr/pto-requests/[id] - Cancel PTO request
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await serverApi.delete(`/pto-requests/${id}`)
    return NextResponse.json({ message: 'PTO request cancelled successfully' })
  } catch (error: any) {
    console.error('Error cancelling PTO request:', error)
    return NextResponse.json(
      { error: 'Failed to cancel PTO request', details: error.message },
      { status: 500 }
    )
  }
}
