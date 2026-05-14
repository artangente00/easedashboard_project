export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

/**
 * GET /api/clients/[id]/tasks — forwards to FastAPI /clients/{id}/tasks
 * Backend returns PaginatedResponse { items, total, page, ... }
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { search } = new URL(request.url)
    const data = await serverApi.get<any>(
      `/clients/${clientId}/tasks${search}`
    )
    const tasks = data?.items ?? (Array.isArray(data) ? data : [])
    return NextResponse.json({ tasks, total: data?.total ?? tasks.length })
  } catch (e: any) {
    return jsonError(e, 'Failed to fetch tasks')
  }
}

/**
 * POST /api/clients/[id]/tasks — create a new task.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()
    const data = await serverApi.post<any>(
      `/clients/${clientId}/tasks`,
      body
    )
    return NextResponse.json(data, { status: 201 })
  } catch (e: any) {
    return jsonError(e, 'Failed to create task')
  }
}
