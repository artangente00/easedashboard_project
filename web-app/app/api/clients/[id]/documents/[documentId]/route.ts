export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

/**
 * DELETE /api/clients/[id]/documents/[documentId]
 * Delete a document for a client. Forwards to FastAPI DELETE /documents/{id}
 * (backend/app/api/v1/endpoints/documents.py:188) — the handler removes the
 * DB row and the S3 object in one transaction.
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; documentId: string }> }
) {
  try {
    const { documentId } = await params
    await serverApi.delete(`/documents/${documentId}`)
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return jsonError(e, 'Failed to delete document')
  }
}
