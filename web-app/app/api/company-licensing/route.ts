export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { createUserActivityLog } from '@/lib/user-activity'
import { requireAuth } from '@/lib/api-auth'

// POST /api/company-licensing
// Creates a new CompanyLicenseOrder
export async function POST(request: NextRequest) {
  try {
    // Get current user
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const dbUserId = authResult.userId

    const body = await request.json()
    const {
      clientId,
      state,
      licenseName,
      licenseType,
      dueDate,
      easeOwnerId
    } = body

    if (!clientId || !state || !licenseName) {
      return NextResponse.json(
        { error: 'Missing required fields: clientId, state, licenseName' },
        { status: 400 }
      )
    }

    // Create the order via FastAPI (handles duplicate check, initial components, activity, ticket creation)
    const result = await serverApi.post('/company-licensing', {
      clientId,
      state,
      licenseName,
      licenseType,
      dueDate,
      easeOwnerId,
      userId: dbUserId,
    })

    // Log activity to user_activity_logs for history tracking
    try {
          if (dbUserId) {
        await createUserActivityLog(request, {
          cognitoSub: dbUserId,
          actionType: 'ACTION',
          action: 'order_created',
          description: `Created license order ${licenseName} for client in ${state}`,
          metadata: {
            entityId: result.order?.id,
            clientId: clientId,
            state: state,
            licenseType: licenseName,
            licenseName: licenseName,
            overallStatus: result.order?.overallStatus,
            dueDate: dueDate,
          },
        })
      }
    } catch (logError) {
      console.error('Error logging order creation:', logError)
      // Don't fail the request if logging fails
    }

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error creating license order:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create license order' },
      { status: 500 }
    )
  }
}
