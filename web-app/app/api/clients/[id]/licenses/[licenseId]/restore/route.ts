export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PATCH /api/clients/[id]/licenses/[licenseId]/restore - Restore a soft-deleted license
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; licenseId: string }> }
) {
  try {
    const { id, licenseId } = await params

    await serverApi.patch(`/clients/${id}/licenses/${licenseId}/restore`, {})

    return NextResponse.json({ success: true, message: 'License restored successfully' })
  } catch (error: any) {
    console.error('Error restoring license:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to restore license' },
      { status: error.status || 500 }
    )
  }
}
