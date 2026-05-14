export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const data = await serverApi.post<any>(`/obligations/${id}/complete`, body)
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.body?.detail || err?.message || 'Failed to complete obligation' },
      { status: err?.status || 500 }
    )
  }
}
