export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await serverApi.get(`/service-orders/${id}/invoice`)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching invoice:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to fetch invoice' },
      { status: error?.status || 500 }
    )
  }
}
