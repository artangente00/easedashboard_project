export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/tasks/[id]/attachments - Get all attachments for a task
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const raw: any = await serverApi.get(`/tasks/${id}/attachments`)
    const items = (raw?.items || raw || []).map((a: any) => ({
      id: a.id,
      fileName: a.file_name ?? a.fileName,
      fileUrl: a.file_url ?? a.fileUrl,
      fileSize: a.file_size ?? a.fileSize,
      mimeType: a.mime_type ?? a.mimeType,
      uploadedById: a.uploaded_by_id ?? a.uploadedById,
      uploadedByName: a.uploaded_by_name ?? a.uploadedByName,
      createdAt: a.created_at ?? a.createdAt,
    }))
    return NextResponse.json(raw?.items ? { ...raw, items } : items)
  } catch (error: any) {
    console.error('Error fetching attachments:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch attachments' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/tasks/[id]/attachments - Add an attachment to a task
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { fileName, fileUrl, fileSize, mimeType, uploadedById, uploadedByName } = body

    if (!fileName || !fileUrl || !uploadedByName) {
      return NextResponse.json(
        { error: 'File name, URL, and uploader name are required' },
        { status: 400 }
      )
    }

    // Verify task exists
    const task = await serverApi.get(`/tasks/${id}`)

    if (!task) {
      return NextResponse.json(
        { error: 'Task not found' },
        { status: 404 }
      )
    }

    // Create attachment metadata in backend (snake_case for FastAPI).
    // Audit logging happens server-side via the existing audit pipeline if needed.
    const attachment = await serverApi.post(`/tasks/${id}/attachments`, {
      file_name: fileName,
      file_url: fileUrl,
      file_size: fileSize || null,
      mime_type: mimeType || null,
      uploaded_by_id: uploadedById || null,
      uploaded_by_name: uploadedByName,
    })
    return NextResponse.json(attachment, { status: 201 })
  } catch (error: any) {
    console.error('Error creating attachment:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create attachment' },
      { status: 500 }
    )
  }
}
