export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { storageClient } from '@/lib/server-storage'

/**
 * GET /api/clients/[id]/suspicious-activity/[reportId]/documents
 * Get all documents for a suspicious activity report
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; reportId: string }> }
) {
  try {
    const { id: clientId, reportId } = await params

    const result = await serverApi.get(`/clients/${clientId}/suspicious-activity/${reportId}/documents`)

    // Normalize response
    const documents = result.documents || (Array.isArray(result) ? result : [])

    // Generate signed URLs for documents
    const documentsWithUrls = await Promise.all(
      documents.map(async (doc: any) => {
        try {
          const signedUrl = await storageClient.createSignedUrl('suspicious-activity-documents', doc.file_url, 3600) // 1 hour expiry

          return {
            ...doc,
            signedUrl,
          }
        } catch (error) {
          console.error(`Error generating signed URL for document ${doc.id}:`, error)
          return {
            ...doc,
            signedUrl: doc.file_url,
          }
        }
      })
    )

    return NextResponse.json({ documents: documentsWithUrls })
  } catch (error: any) {
    console.error('Error fetching documents:', error)

    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to fetch documents' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/suspicious-activity/[reportId]/documents
 * Upload a document for a suspicious activity report
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; reportId: string }> }
) {
  try {
    const { id: clientId, reportId } = await params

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
    const filePath = `${reportId}/${fileName}`

    const fileBuffer = await file.arrayBuffer()
    await storageClient.upload('suspicious-activity-documents', filePath, fileBuffer, file.type)

    // Validate uploadedById is a valid UUID
    const isValidUUID = uploadedById && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uploadedById)
    const validUserId = isValidUUID ? uploadedById : null

    // Create document record via FastAPI
    const result = await serverApi.post(`/clients/${clientId}/suspicious-activity/${reportId}/documents`, {
      file_name: file.name,
      file_url: filePath,
      document_type: documentType || null,
      uploaded_by_id: validUserId || null,
    })

    const document = result.document || result

    // Get signed URL
    let signedUrl = filePath
    try {
      signedUrl = await storageClient.createSignedUrl('suspicious-activity-documents', filePath, 3600)
    } catch (error) {
      console.error('Error generating signed URL:', error)
    }

    return NextResponse.json({
      ...document,
      signedUrl,
    }, { status: 201 })
  } catch (error: any) {
    console.error('Error uploading document:', error)

    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to upload document' },
      { status: error.status || 500 }
    )
  }
}
