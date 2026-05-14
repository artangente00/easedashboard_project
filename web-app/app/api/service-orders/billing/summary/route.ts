export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const params: Record<string, string> = {}
    for (const [key, val] of searchParams.entries()) {
      params[key] = val
    }
    const data = await serverApi.get('/service-orders/billing/summary', params)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching billing summary:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to fetch billing summary' },
      { status: error?.status || 500 }
    )
  }
}
