export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; aid: string }> }
) {
  const { id, aid } = await params
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    await serverApi.delete(`/tickets/${id}/attachments/${aid}`)
    return new NextResponse(null, { status: 204 })
  } catch (error: any) {
    console.error(`[DELETE /api/tickets/${id}/attachments/${aid}] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to delete attachment' },
      { status: error?.status || 500 }
    )
  }
}
