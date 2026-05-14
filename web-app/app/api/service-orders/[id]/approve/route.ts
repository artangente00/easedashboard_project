export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const data = await serverApi.put(`/service-orders/${params.id}/approve`, body)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error approving order:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to approve order' },
      { status: error?.status || 500 }
    )
  }
}
