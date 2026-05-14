export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

/**
 * GET /api/clients/[id]/notes
 *
 * Backend returns {items: Note[]} where Note uses snake_case columns.
 * UI expects a flat array with camelCase fields — transform accordingly.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await serverApi.get(`/clients/${id}/notes`)
    const rows = data?.items ?? (Array.isArray(data) ? data : [])
    const notes = rows.map((n: any) => ({
      id: n.id,
      content: n.content,
      author: n.author_name,
      timestamp: n.created_at ? new Date(n.created_at) : null,
      tags: n.tags ?? [],
      associatedService: n.associated_service ?? undefined,
    }))
    return NextResponse.json(notes)
  } catch (e: any) {
    return jsonError(e, 'Failed to fetch notes')
  }
}

/**
 * POST /api/clients/[id]/notes
 *
 * Backend POST /clients/{id}/notes is not implemented yet. Return 501 so the
 * UI shows a clear error rather than silently failing against a null Prisma
 * stub (the previous behavior was "TypeError: reading 'client_notes' of null").
 */
export async function POST() {
  return NextResponse.json(
    {
      error: 'Not implemented',
      detail:
        'Client notes creation is not yet wired to the backend. Backend POST '
        + '/clients/{id}/notes handler is pending.',
    },
    { status: 501 }
  )
}
