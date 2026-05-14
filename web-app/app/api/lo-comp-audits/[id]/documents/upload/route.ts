export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/lo-comp-audits/[id]/documents/upload
 * Uploads a document file to storage and creates the document record
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: auditId } = await params

    // Parse form data and forward to FastAPI
    const formData = await request.formData()

    const result = await serverApi.upload(`/lo-comp-audits/${auditId}/documents/upload`, formData)

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error uploading document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to upload document' },
      { status: error.status || 500 }
    )
  }
}
