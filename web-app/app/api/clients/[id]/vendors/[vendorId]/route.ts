export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/vendors/[vendorId]
 * Get a single vendor with all related data
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; vendorId: string }> }
) {
  try {
    const { id: clientId, vendorId } = await params

    const result = await serverApi.get(`/clients/${clientId}/vendors/${vendorId}`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching vendor:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch vendor' },
      { status: error.status || 500 }
    )
  }
}

/**
 * PUT /api/clients/[id]/vendors/[vendorId]
 * Update a vendor
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; vendorId: string }> }
) {
  try {
    const { id: clientId, vendorId } = await params
    const body = await request.json()

    const result = await serverApi.put(`/clients/${clientId}/vendors/${vendorId}`, body)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error updating vendor:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update vendor' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/vendors/[vendorId]
 * Delete a vendor (only if not active or offboarding complete)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; vendorId: string }> }
) {
  try {
    const { id: clientId, vendorId } = await params

    await serverApi.delete(`/clients/${clientId}/vendors/${vendorId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting vendor:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete vendor' },
      { status: error.status || 500 }
    )
  }
}
