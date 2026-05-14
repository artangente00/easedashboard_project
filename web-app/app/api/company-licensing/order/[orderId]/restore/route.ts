export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// PATCH /api/company-licensing/order/:orderId/restore
// Restores a soft-deleted company license order
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const resolvedParams = await params
    const orderId = resolvedParams.orderId

    const result = await serverApi.patch(`/company-licensing/order/${orderId}/restore`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error restoring license order:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to restore license order' },
      { status: 500 }
    )
  }
}
