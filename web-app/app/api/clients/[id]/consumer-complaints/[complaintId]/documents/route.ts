export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { storageClient } from '@/lib/server-storage'

/**
 * GET /api/clients/[id]/consumer-complaints/[complaintId]/documents
 * Get all documents for a consumer complaint
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; complaintId: string }> }
) {
  try {
    const { id: clientId, complaintId } = await params

    const documents = await serverApi.get(
      `/clients/${clientId}/consumer-complaints/${complaintId}/documents`
    )

    return NextResponse.json({ documents })
  } catch (error: any) {
    console.error('Error fetching documents:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch documents' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/consumer-complaints/[complaintId]/documents
 * Upload a document for a consumer complaint
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; complaintId: string }> }
) {
  try {
    const { id: clientId, complaintId } = await params

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const documentType = formData.get('documentType') as string | null
    const uploadedById = formData.get('uploadedById') as string | null

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // Upload to storage
    const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
    const filePath = `${complaintId}/${fileName}`

    const fileBuffer = await file.arrayBuffer()
    const uploadResult = await storageClient.upload('consumer-complaint-documents', filePath, fileBuffer, file.type)

    // Get signed URL
    const fileUrl = await storageClient.createSignedUrl('consumer-complaint-documents', filePath, 31536000)

    // Validate uploadedById is a valid UUID
    const isValidUUID = uploadedById && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uploadedById)
    const validUserId = isValidUUID ? uploadedById : null

    if (!validUserId) {
      return NextResponse.json(
        { error: 'Valid uploadedById is required' },
        { status: 400 }
      )
    }

    // Create document record via FastAPI
    const document = await serverApi.post(
      `/clients/${clientId}/consumer-complaints/${complaintId}/documents`,
      {
        file_name: file.name,
        file_url: fileUrl,
        document_type: documentType || null,
        uploaded_by_id: validUserId,
      }
    )

    return NextResponse.json({ document }, { status: 201 })
  } catch (error: any) {
    console.error('Error uploading document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to upload document' },
      { status: 500 }
    )
  }
}
