export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/clients/[id]/documents/upload
 * Upload a document for a client.
 * Accepts multipart form data OR query-string params (filename, content_type) for presigned URL flow.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)
    const filename = searchParams.get('filename')
    const contentType = searchParams.get('content_type')

    // Presigned URL flow — client sends filename + content_type as query params
    if (filename) {
      const result = await serverApi.post<any>(
        `/clients/${clientId}/documents/upload`,
        { filename, content_type: contentType || 'application/octet-stream' }
      )
      return NextResponse.json(result, { status: 200 })
    }

    // Multipart form data flow
    const formData = await request.formData()
    const result = await serverApi.upload(
      `/clients/${clientId}/documents/upload`,
      formData
    )
    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error uploading client document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to upload document' },
      { status: error.status || 500 }
    )
  }
}
