export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { storageClient } from '@/lib/server-storage'

/**
 * DELETE /api/projects/[id]/documents/[documentId] - Delete a document
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; documentId: string }> }
) {
  try {
    const { id, documentId } = await params

    // Fetch document info for storage cleanup before deletion
    // TODO: Replace with appropriate FastAPI endpoint if a single-document GET exists
    let documentFileUrl: string | null = null
    let documentFileName: string | null = null
    try {
      const documents = await serverApi.get(`/projects/${id}/documents`)
      const doc = documents.find((d: any) => d.id === documentId)
      if (doc) {
        documentFileUrl = doc.fileUrl
        documentFileName = doc.fileName
      }
    } catch {
      // If we can't fetch, proceed with delete anyway
    }

    if (!documentFileUrl) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      )
    }

    // Delete from storage
    try {
      await storageClient.remove('project-documents', [documentFileUrl])
    } catch (storageError) {
      console.error('Error deleting file from storage:', storageError)
      // Continue with DB deletion even if storage deletion fails
    }

    // Delete from database via FastAPI
    await serverApi.delete(`/projects/${id}/documents/${documentId}`)

    // Create activity
    try {
      await serverApi.post(`/projects/${id}/activities`, {
        actorId: null,
        actorName: 'System',
        type: 'FILE_DELETED',
        summary: `Document "${documentFileName}" deleted`,
      })
    } catch {
      console.error('Error creating file deletion activity')
    }

    return NextResponse.json({ message: 'Document deleted' })
  } catch (error: any) {
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      )
    }
    console.error('Error deleting document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete document' },
      { status: 500 }
    )
  }
}
