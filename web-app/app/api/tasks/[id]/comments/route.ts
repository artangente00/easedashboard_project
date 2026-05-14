export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// Backend stores comments snake_case; frontend reads camelCase.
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
 * GET /api/tasks/[id]/comments — list comments for a task
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const raw: any = await serverApi.get(`/tasks/${id}/comments`)
    if (Array.isArray(raw)) return NextResponse.json(raw.map(normalizeComment))
    if (raw?.items) return NextResponse.json({ ...raw, items: raw.items.map(normalizeComment) })
    return NextResponse.json(normalizeComment(raw))
  } catch (error: any) {
    console.error('Error fetching comments:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch comments' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/tasks/[id]/comments — add a comment.
 * All authenticated users can comment regardless of task ownership.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { content, authorId, authorName, mentions } = body

    if (!content || !authorName) {
      return NextResponse.json(
        { error: 'Content and author name are required' },
        { status: 400 }
      )
    }

    // FastAPI CommentCreate expects snake_case.
    const comment: any = await serverApi.post(`/tasks/${id}/comments`, {
      author_id: authorId || null,
      author_name: authorName,
      content,
      mentions: Array.isArray(mentions) ? mentions : [],
    })

    return NextResponse.json(normalizeComment(comment), { status: 201 })
  } catch (error: any) {
    console.error('Error creating comment:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create comment' },
      { status: 500 }
    )
  }
}
