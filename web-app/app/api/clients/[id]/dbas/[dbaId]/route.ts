export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PATCH /api/clients/[id]/dbas/[dbaId] - Update a DBA
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; dbaId: string }> }
) {
  try {
    const { id, dbaId } = await params
    const body = await request.json()

    // Build update payload with snake_case for FastAPI
    const updateData: Record<string, any> = {}
    if (body.dbaName !== undefined) updateData.dba_name = body.dbaName
    if (body.nmlsId !== undefined) updateData.nmls_id = body.nmlsId
    if (body.stateJurisdictions !== undefined) updateData.state_jurisdictions = body.stateJurisdictions
    if (body.isPrimary !== undefined) updateData.is_primary = body.isPrimary
    if (body.isActive !== undefined) updateData.is_active = body.isActive
    if (body.notes !== undefined) updateData.notes = body.notes

    // Update DBA via FastAPI
    const updatedDba = await serverApi.patch(`/clients/${id}/dbas/${dbaId}`, updateData)

    return NextResponse.json(updatedDba)
  } catch (error: any) {
    console.error('Error updating DBA:', error)

    if (error.status === 404) {
      return NextResponse.json(
        { error: 'DBA not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to update DBA' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/dbas/[dbaId] - Delete a DBA
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; dbaId: string }> }
) {
  try {
    const { id, dbaId } = await params

    // Delete DBA via FastAPI (cascade will delete branding_assets)
    await serverApi.delete(`/clients/${id}/dbas/${dbaId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting DBA:', error)

    if (error.status === 404) {
      return NextResponse.json(
        { error: 'DBA not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to delete DBA' },
      { status: error.status || 500 }
    )
  }
}
