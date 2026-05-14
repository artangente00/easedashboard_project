export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; evidenceId: string }> }
) {
  try {
    const { id, evidenceId } = await params
    await serverApi.delete<any>(`/obligations/${id}/evidence/${evidenceId}`)
    return new NextResponse(null, { status: 204 })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to delete evidence' },
      { status: err?.status || 500 }
    )
  }
}
