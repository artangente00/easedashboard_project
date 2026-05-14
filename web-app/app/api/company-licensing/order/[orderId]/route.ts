export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { createUserActivityLog } from '@/lib/user-activity'
import { requireAuth } from '@/lib/api-auth'

// GET /api/company-licensing/order/:orderId
// Returns one order plus its activities and documents
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const resolvedParams = await params
    const orderId = resolvedParams.orderId

    const result = await serverApi.get(`/company-licensing/order/${orderId}`)

    if (!result || !result.order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching license order:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch license order' },
      { status: 500 }
    )
  }
}

// PATCH /api/company-licensing/order/:orderId
// Updates order fields and recomputes overallStatus and completionPct
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    // Get current user
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const dbUserId = authResult.userId

    const resolvedParams = await params
    const orderId = resolvedParams.orderId
    const body = await request.json()

    const result = await serverApi.patch(`/company-licensing/order/${orderId}`, {
      ...body,
      userId: dbUserId,
    })

    // Log activity to user_activity_logs for history tracking
    try {
          if (dbUserId) {
        await createUserActivityLog(request, {
          cognitoSub: dbUserId,
          actionType: 'ACTION',
          action: 'order_updated',
          description: `Updated license order ${result.order?.licenseName || ''} in ${result.order?.state || ''}`,
          metadata: {
            entityId: orderId,
            clientId: result.order?.clientId,
            state: result.order?.state,
            licenseType: result.order?.licenseName,
            licenseName: result.order?.licenseName,
            overallStatus: result.order?.overallStatus,
          },
        })
      }
    } catch (logError) {
      console.error('Error logging order update:', logError)
      // Don't fail the request if logging fails
    }

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error updating license order:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update license order' },
      { status: 500 }
    )
  }
}

// DELETE /api/company-licensing/order/:orderId
// Soft deletes a company license order (sets deleted_at timestamp)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const deleteUserId = authResult.userId

    const resolvedParams = await params
    const orderId = resolvedParams.orderId

    const result = await serverApi.delete(`/company-licensing/order/${orderId}`)

    // Log activity to user_activity_logs for history tracking
    try {
          if (deleteUserId) {
        await createUserActivityLog(request, {
          cognitoSub: deleteUserId,
          actionType: 'ACTION',
          action: 'order_deleted',
          description: `Deleted license order ${orderId}`,
          metadata: {
            entityId: orderId,
          },
        })
      }
    } catch (logError) {
      console.error('Error logging order deletion:', logError)
      // Don't fail the request if logging fails
    }

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error deleting license order:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete license order' },
      { status: 500 }
    )
  }
}
