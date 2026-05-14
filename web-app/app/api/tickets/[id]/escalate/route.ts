export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    let reason: string | null = null
    try {
      const body = await request.json()
      if (body && typeof body.reason === 'string' && body.reason.trim()) {
        reason = body.reason.trim()
      }
    } catch {
      // No body is fine — reason stays null.
    }

    const data = await serverApi.post<any>(`/tickets/${id}/escalate`, { reason })
    return NextResponse.json(data)
  } catch (error: any) {
    console.error(`[POST /api/tickets/${id}/escalate] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to escalate ticket' },
      { status: error?.status || 500 }
    )
  }
}
