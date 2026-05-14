export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(request.url)
    const queryParams: Record<string, string> = {}
    for (const [key, val] of searchParams.entries()) {
      queryParams[key] = val
    }
    const data = await serverApi.get(`/service-orders/${params.id}/activity-log`, queryParams)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching activity log:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to fetch activity log' },
      { status: error?.status || 500 }
    )
  }
}
