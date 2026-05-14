export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PUT /api/lo-comp-audits/[id]/documents/[documentId]
 * Updates a document entry
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; documentId: string }> }
) {
  try {
    const { id: auditId, documentId } = await params
    const body = await request.json()

    const document = await serverApi.put(`/lo-comp-audits/${auditId}/documents/${documentId}`, body)

    return NextResponse.json(document)
  } catch (error: any) {
    console.error('Error updating document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update document' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/lo-comp-audits/[id]/documents/[documentId]
 * Deletes a document entry
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; documentId: string }> }
) {
  try {
    const { id: auditId, documentId } = await params

    await serverApi.delete(`/lo-comp-audits/${auditId}/documents/${documentId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete document' },
      { status: error.status || 500 }
    )
  }
}
