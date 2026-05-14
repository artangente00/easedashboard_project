export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

function normalizeComment(c: any) {
  if (!c || typeof c !== 'object') return c
  return {
    ...c,
    authorId: c.authorId ?? c.author_id ?? null,
    authorName: c.authorName ?? c.author_name ?? null,
    createdAt: c.createdAt ?? c.created_at ?? null,
    updatedAt: c.updatedAt ?? c.updated_at ?? null,
    mentions: Array.isArray(c.mentions) ? c.mentions : [],
  }
}

/**
 * PATCH /api/tasks/[id]/comments/[commentId] — update a comment.
 * Author-only; enforced by the FastAPI endpoint.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  try {
    const { id, commentId } = await params
    const rawBody = await request.json()

    // Strip spurious 'new' field that older clients have been observed to send.
    if ('new' in rawBody) delete rawBody.new

    const { content, mentions } = rawBody
    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 })
    }

    const updated = await serverApi.patch(
      `/tasks/${id}/comments/${commentId}`,
      {
        content: content.trim(),
        mentions: Array.isArray(mentions) ? mentions : undefined,
      },
    )
    return NextResponse.json(normalizeComment(updated))
  } catch (error: any) {
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Comment not found or you are not the author' },
        { status: 404 },
      )
    }
    console.error('Error updating comment:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update comment' },
      { status: 500 },
    )
  }
}

/**
 * DELETE /api/tasks/[id]/comments/[commentId] — soft-delete a comment.
 * Author-only; enforced by the FastAPI endpoint.
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  try {
    const { id, commentId } = await params
    await serverApi.delete(`/tasks/${id}/comments/${commentId}`)
    return NextResponse.json({ message: 'Comment deleted' })
  } catch (error: any) {
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Comment not found or you are not the author' },
        { status: 404 },
      )
    }
    console.error('Error deleting comment:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete comment' },
      { status: 500 },
    )
  }
}
