export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; aid: string }> }
) {
  const { id, aid } = await params
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    const result = await serverApi.get<any>(`/tickets/${id}/attachments/${aid}/download`)
    return NextResponse.json(result)
  } catch (error: any) {
    console.error(`[GET /api/tickets/${id}/attachments/${aid}/download] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to get download URL' },
      { status: error?.status || 500 }
    )
  }
}
