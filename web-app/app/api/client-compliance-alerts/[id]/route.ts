export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PATCH /api/client-compliance-alerts/[id]
 * Update an alert (e.g., change status)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const alert = await serverApi.patch(`/client-compliance-alerts/${id}`, {
      ...(body.status && { status: body.status }),
    })

    return NextResponse.json(alert)
  } catch (error: any) {
    console.error('Error updating alert:', error)
    return NextResponse.json(
      {
        error: 'Failed to update alert',
        details: error.message
      },
      { status: 500 }
    )
  }
}

/**
 * GET /api/client-compliance-alerts/[id]
 * Get a single alert with full recipient details including client and contact information
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // FastAPI endpoint returns alert with recipients and enriched client/contact info
    const alert = await serverApi.get(`/client-compliance-alerts/${id}`)

    if (!alert) {
      return NextResponse.json(
        { error: 'Alert not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(alert)
  } catch (error: any) {
    console.error('Error in GET /api/client-compliance-alerts/[id]:', error)
    return NextResponse.json(
      {
        error: 'Failed to get alert',
        details: error.message
      },
      { status: 500 }
    )
  }
}
