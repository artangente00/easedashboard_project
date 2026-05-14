export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/loan-audits/[auditId]/activity-log
 * Returns complete activity log for an audit with ALL activities
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params
    const { searchParams } = new URL(request.url)
    const actionType = searchParams.get('actionType')

    console.log(`[Activity Log API] Fetching activities for audit ${auditId} in client ${clientId}`)

    const queryParams: Record<string, string> = {}
    if (actionType) queryParams.action_type = actionType

    const data = await serverApi.get(
      `/clients/${clientId}/loan-audits/${auditId}/activity-log`,
      queryParams
    )

    const activities = data.activities ?? data

    console.log(`[Activity Log] Found ${Array.isArray(activities) ? activities.length : 0} activities for audit ${auditId}`)

    return NextResponse.json({ activities })
  } catch (error: any) {
    console.error('[Activity Log API] Error fetching activity log:', error)
    console.error('[Activity Log API] Error details:', {
      message: error.message,
      status: error.status,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    })
    return NextResponse.json(
      {
        error: error.message || 'Failed to fetch activity log',
        details: process.env.NODE_ENV === 'development' ? {
          status: error.status,
        } : undefined,
      },
      { status: error.status || 500 }
    )
  }
}
