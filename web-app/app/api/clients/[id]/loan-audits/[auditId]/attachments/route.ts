export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/loan-audits/[auditId]/attachments
 * Returns all attachments for a loan audit
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category') // 'WORKING_FILE' or 'FINAL_OUTPUT'

    const queryParams: Record<string, string> = {}
    if (category) queryParams.category = category

    const data = await serverApi.get(
      `/clients/${clientId}/loan-audits/${auditId}/attachments`,
      queryParams
    )

    return NextResponse.json({ attachments: data.attachments ?? data })
  } catch (error: any) {
    console.error('Error fetching attachments:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch attachments' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/loan-audits/[auditId]/attachments
 * Uploads a file and creates an attachment record
 * Expects multipart/form-data with file
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params

    // Parse form data and forward to FastAPI
    const formData = await request.formData()
    const file = formData.get('file') as File
    const category = (formData.get('category') as string) || 'WORKING_FILE'
    const uploadedById = formData.get('uploadedById') as string | null

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // Build new FormData for FastAPI
    const apiFormData = new FormData()
    apiFormData.append('file', file)
    apiFormData.append('category', category)
    if (uploadedById) apiFormData.append('uploaded_by_id', uploadedById)

    const data = await serverApi.upload(
      `/clients/${clientId}/loan-audits/${auditId}/attachments`,
      apiFormData
    )

    return NextResponse.json(
      { attachment: data.attachment ?? data },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Error uploading attachment:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to upload attachment' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/loan-audits/[auditId]/attachments
 * Deletes an attachment
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params
    const { searchParams } = new URL(request.url)
    const attachmentId = searchParams.get('attachmentId')
    const performedBy = searchParams.get('performedBy') || undefined

    if (!attachmentId) {
      return NextResponse.json(
        { error: 'Attachment ID is required' },
        { status: 400 }
      )
    }

    // TODO: Replace with appropriate FastAPI endpoint that accepts performedBy
    await serverApi.delete(
      `/clients/${clientId}/loan-audits/${auditId}/attachments/${attachmentId}`
    )

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting attachment:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete attachment' },
      { status: error.status || 500 }
    )
  }
}
