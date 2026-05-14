export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PUT /api/lo-comp-audits/[id]/findings/[findingId]
 * Updates a finding
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; findingId: string }> }
) {
  try {
    const { id: auditId, findingId } = await params
    const body = await request.json()

    const finding = await serverApi.put(`/lo-comp-audits/${auditId}/findings/${findingId}`, body)

    return NextResponse.json(finding)
  } catch (error: any) {
    console.error('Error updating finding:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update finding' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/lo-comp-audits/[id]/findings/[findingId]
 * Deletes a finding
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; findingId: string }> }
) {
  try {
    const { id: auditId, findingId } = await params

    await serverApi.delete(`/lo-comp-audits/${auditId}/findings/${findingId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting finding:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete finding' },
      { status: error.status || 500 }
    )
  }
}
