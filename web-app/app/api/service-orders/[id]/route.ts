export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const data = await serverApi.get(`/service-orders/${params.id}`)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching service order:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to fetch service order' },
      { status: error?.status || 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const data = await serverApi.put(`/service-orders/${params.id}`, body)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error updating service order:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to update service order' },
      { status: error?.status || 500 }
    )
  }
}
