export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await serverApi.post(`/service-orders/${id}/create-invoice`, {})
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error creating invoice:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to create invoice' },
      { status: error?.status || 500 }
    )
  }
}
