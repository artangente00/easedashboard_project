export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; recordId: string }> }
) {
  const { id, recordId } = await params
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    const data = await serverApi.delete<any>(`/tickets/${id}/related-records/${recordId}`)
    return NextResponse.json(data || { success: true })
  } catch (error: any) {
    console.error(`[DELETE /api/tickets/${id}/related/${recordId}] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to remove related record' },
      { status: 500 }
    )
  }
}
