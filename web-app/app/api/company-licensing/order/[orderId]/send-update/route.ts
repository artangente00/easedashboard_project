export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

/**
 * POST /api/company-licensing/order/:orderId/send-update
 * Sends an email update to the client about the license order status
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const resolvedParams = await params
    const orderId = resolvedParams.orderId

    // Get current user
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const dbUserId = authResult.userId

    // Get request body
    const body = await request.json().catch(() => ({}))

    const result = await serverApi.post(`/company-licensing/order/${orderId}/send-update`, {
      ...body,
      userId: dbUserId,
    })

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error sending update email:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to send update email' },
      { status: 500 }
    )
  }
}
