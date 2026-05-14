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
    const data = await serverApi.post<any>(`/compliance-alerts/${id}/test-send`, body)
    return NextResponse.json(data)
  } catch (error: any) {
    const status = error?.status || 500
    return NextResponse.json(
      { error: error?.message || 'Failed to send test' },
      { status }
    )
  }
}
