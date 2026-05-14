export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const data = await serverApi.get<any>(`/clients/${params.id}/alerts`)
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json(
      { alerts: [], total_critical: 0, total_high: 0, total_medium: 0, total_overdue: 0, total: 0, error: err?.message },
      { status: err?.status || 500 }
    )
  }
}
