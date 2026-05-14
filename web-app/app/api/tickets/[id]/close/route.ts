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

    // Close ticket via PATCH
    const data = await serverApi.patch<any>(`/tickets/${id}`, {
      status: 'closed',
    })

    return NextResponse.json(data)
  } catch (error: any) {
    console.error(`[POST /api/tickets/${id}/close] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to close ticket' },
      { status: 500 }
    )
  }
}
