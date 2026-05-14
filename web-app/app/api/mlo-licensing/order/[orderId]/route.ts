export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/mlo-licensing/order/:orderId
// Returns one order plus its activities and documents
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const resolvedParams = await params
    const orderId = resolvedParams.orderId

    const result = await serverApi.get(`/mlo-licensing/orders/${orderId}`)

    if (!result) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching MLO license order:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch MLO license order' },
      { status: error.status || 500 }
    )
  }
}

// PATCH /api/mlo-licensing/order/:orderId
// Updates order fields and handles promotion if approved
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const resolvedParams = await params
    const orderId = resolvedParams.orderId
    const body = await request.json()

    const result = await serverApi.patch(`/mlo-licensing/orders/${orderId}`, body)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error updating MLO license order:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update MLO license order' },
      { status: error.status || 500 }
    )
  }
}
