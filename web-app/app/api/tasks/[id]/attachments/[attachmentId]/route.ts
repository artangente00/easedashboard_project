export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { createAuditLog } from '@/lib/task-audit'

/**
 * DELETE /api/tasks/[id]/attachments/[attachmentId] - Delete an attachment
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; attachmentId: string }> }
) {
  try {
    const { id, attachmentId } = await params
    const body = await request.json()
    const { actorId, actorName } = body

    // Get attachment to verify it exists and belongs to task
    const attachment = await serverApi.get(`/task-attachments/${attachmentId}`)

    if (!attachment) {
      return NextResponse.json(
        { error: 'Attachment not found' },
        { status: 404 }
      )
    }

    // Verify attachment belongs to task
    if (attachment.taskId !== id) {
      return NextResponse.json(
        { error: 'Attachment does not belong to this task' },
        { status: 400 }
      )
    }

    // Delete attachment
    await serverApi.delete(`/task-attachments/${attachmentId}`)

    // Create audit log
    await createAuditLog({
      taskId: id,
      action: 'FILE_DELETED',
      actorId: actorId || null,
      actorName: actorName || 'System',
      attachmentId: attachmentId,
    })

    return NextResponse.json({ message: 'Attachment deleted' })
  } catch (error: any) {
    console.error('Error deleting attachment:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete attachment' },
      { status: 500 }
    )
  }
}
