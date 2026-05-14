export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { storageClient } from '@/lib/server-storage'

/**
 * GET /api/projects/[id]/documents - Get all documents for a project
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const documents = await serverApi.get(`/projects/${id}/documents`)

    // Generate signed URLs for each document
    const documentsWithUrls = await Promise.all(
      documents.map(async (doc: any) => {
        try {
          // Extract bucket and path from fileUrl
          // fileUrl format: "projects/{projectId}/{fileName}" or full URL
          let signedUrl = doc.fileUrl

          if (doc.fileUrl && !doc.fileUrl.startsWith('http')) {
            // Assume it's a storage path, generate signed URL
            signedUrl = await storageClient.createSignedUrl('project-documents', doc.fileUrl, 3600) // 1 hour expiry
          }

          return {
            ...doc,
            signedUrl,
          }
        } catch (error) {
          console.error(`Error generating signed URL for document ${doc.id}:`, error)
          return {
            ...doc,
            signedUrl: doc.fileUrl,
          }
        }
      })
    )

    return NextResponse.json(documentsWithUrls)
  } catch (error: any) {
    console.error('Error fetching documents:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch documents' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/projects/[id]/documents - Upload a document
 * Expects multipart/form-data with file and metadata
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const uploadedById = formData.get('uploadedById') as string | null
    const uploadedBy = formData.get('uploadedBy') as string | null

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // Upload to storage
    const fileName = `${Date.now()}-${file.name}`
    const filePath = `${id}/${fileName}`

    const fileBuffer = await file.arrayBuffer()
    await storageClient.upload('project-documents', filePath, fileBuffer, file.type)

    // Get signed URL
    const fileUrl = await storageClient.createSignedUrl('project-documents', filePath, 31536000) // 1 year expiry

    // Create document record via FastAPI
    const document = await serverApi.post(`/projects/${id}/documents`, {
      uploadedById: uploadedById || null,
      uploadedBy: uploadedBy || null,
      fileName: file.name,
      fileUrl: filePath, // Store path, not full URL
      fileType: file.type || null,
      fileSizeBytes: file.size || null,
    })

    // Create activity via FastAPI
    try {
      await serverApi.post(`/projects/${id}/activities`, {
        actorId: uploadedById || null,
        actorName: uploadedBy || 'System',
        type: 'FILE_UPLOAD',
        summary: `Document "${file.name}" uploaded`,
      })
    } catch {
      console.error('Error creating file upload activity')
    }

    return NextResponse.json({
      ...document,
      signedUrl: fileUrl,
    }, { status: 201 })
  } catch (error: any) {
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      )
    }
    console.error('Error uploading document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to upload document' },
      { status: 500 }
    )
  }
}
