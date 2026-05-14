export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest) {
  try {
    const data = await serverApi.get('/volume-discounts')
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching volume discounts:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to fetch volume discounts' },
      { status: error?.status || 500 }
    )
  }
}
