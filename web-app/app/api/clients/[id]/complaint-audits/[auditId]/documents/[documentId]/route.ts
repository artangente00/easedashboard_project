export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PATCH /api/clients/[id]/complaint-audits/[auditId]/documents/[documentId]
 * Updates a document
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string; documentId: string }> }
) {
  try {
    const { id: clientId, auditId, documentId } = await params
    const body = await request.json()

    const updateData: any = {}
    if (body.type !== undefined) updateData.type = body.type
    if (body.label !== undefined) updateData.label = body.label
    if (body.url !== undefined) updateData.url = body.url
    if (body.notes !== undefined) updateData.notes = body.notes

    const document = await serverApi.patch(
      `/clients/${clientId}/complaint-audits/${auditId}/documents/${documentId}`,
      updateData
    )

    return NextResponse.json({ document })
  } catch (error: any) {
    console.error('Error updating document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update document' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/complaint-audits/[auditId]/documents/[documentId]
 * Deletes a document
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string; documentId: string }> }
) {
  try {
    const { id: clientId, auditId, documentId } = await params

    await serverApi.delete(
      `/clients/${clientId}/complaint-audits/${auditId}/documents/${documentId}`
    )

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete document' },
      { status: 500 }
    )
  }
}
