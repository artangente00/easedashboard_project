export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PATCH /api/clients/[id]/licenses/[licenseId] - Update a license
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; licenseId: string }> }
) {
  try {
    const { id, licenseId } = await params
    const body = await request.json()

    const license = await serverApi.patch(`/clients/${id}/licenses/${licenseId}`, body)

    return NextResponse.json(license)
  } catch (error: any) {
    console.error('Error updating license:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update license' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/licenses/[licenseId] - Soft delete a license (sets deleted_at)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; licenseId: string }> }
) {
  try {
    const { id, licenseId } = await params

    await serverApi.delete(`/clients/${id}/licenses/${licenseId}`)

    return NextResponse.json({ success: true, message: 'License deleted successfully' })
  } catch (error: any) {
    console.error('Error deleting license:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete license' },
      { status: error.status || 500 }
    )
  }
}
