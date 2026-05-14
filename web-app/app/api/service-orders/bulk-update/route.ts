export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const data = await serverApi.post('/service-orders/bulk-update', body)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error bulk updating orders:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to bulk update orders' },
      { status: error?.status || 500 }
    )
  }
}
