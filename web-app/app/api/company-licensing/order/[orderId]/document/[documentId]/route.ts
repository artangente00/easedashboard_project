export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * DELETE /api/company-licensing/order/:orderId/document/:documentId
 * Deletes a document from storage and the database
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string; documentId: string }> }
) {
  try {
    const resolvedParams = await params
    const { orderId, documentId } = resolvedParams

    const result = await serverApi.delete(`/company-licensing/order/${orderId}/document/${documentId}`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error deleting document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete document' },
      { status: 500 }
    )
  }
}
