export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { canTransitionStatus, getAvailableStatusTransitions } from '@/lib/loan-audits/permissions'
import { requireAuth, authUserToPermissionsUser } from '@/lib/api-auth'

/**
 * PUT /api/clients/[id]/loan-audits/[auditId]/status
 * Update audit status with permission-based validation
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params
    const body = await request.json()
    const { status, notes } = body

    if (!status) {
      return NextResponse.json(
        { error: 'Status is required' },
        { status: 400 }
      )
    }

    // Get current user for permission check
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const { userId } = authResult

    // Get current audit to check status transition
    let currentAudit: any
    try {
      const auditData = await serverApi.get(`/clients/${clientId}/loan-audits/${auditId}`)
      currentAudit = auditData.audit ?? auditData
    } catch {
      return NextResponse.json(
        { error: 'Loan Audit not found' },
        { status: 404 }
      )
    }

    // Check if transition is allowed
    const currentStatus = currentAudit.status
    const newStatus = status

    const permUser = authUserToPermissionsUser(authResult)
    if (!canTransitionStatus(permUser, currentStatus, newStatus)) {
      const availableTransitions = getAvailableStatusTransitions(permUser, currentStatus)
      return NextResponse.json(
        {
          error: `Invalid status transition from ${currentStatus} to ${newStatus}`,
          availableTransitions,
        },
        { status: 403 }
      )
    }

    const data = await serverApi.put(
      `/clients/${clientId}/loan-audits/${auditId}/status`,
      {
        status: newStatus,
        notes,
        performed_by: userId,
      }
    )

    return NextResponse.json({ audit: data.audit ?? data })
  } catch (error: any) {
    console.error('Error updating audit status:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update audit status' },
      { status: error.status || 500 }
    )
  }
}
