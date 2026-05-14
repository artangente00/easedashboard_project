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

    await serverApi.post(`/tickets/${id}/mark-read`, {})
    return new NextResponse(null, { status: 204 })
  } catch (error: any) {
    console.error(`[POST /api/tickets/${id}/mark-read] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to mark ticket read' },
      { status: error?.status || 500 }
    )
  }
}
