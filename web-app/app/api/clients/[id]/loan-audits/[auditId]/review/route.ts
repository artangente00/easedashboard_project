export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { canReviewAudit } from '@/lib/loan-audits/permissions'
import { requireAuth, authUserToPermissionsUser } from '@/lib/api-auth'

/**
 * PUT /api/clients/[id]/loan-audits/[auditId]/review
 * Admin review actions: APPROVE, REQUEST_REVISION, REJECT
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params
    const body = await request.json()
    const { action, reviewNotes } = body

    if (!action || !['APPROVE', 'REQUEST_REVISION', 'REJECT'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be APPROVE, REQUEST_REVISION, or REJECT' },
        { status: 400 }
      )
    }

    // Get current user for permission check
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const { userId } = authResult

    // Check if user can review
    if (!canReviewAudit(authUserToPermissionsUser(authResult))) {
      return NextResponse.json(
        { error: 'Only admins can review and approve audits' },
        { status: 403 }
      )
    }

    const data = await serverApi.put(
      `/clients/${clientId}/loan-audits/${auditId}/review`,
      {
        action,
        review_notes: reviewNotes || null,
        reviewed_by_user_id: userId,
      }
    )

    return NextResponse.json({ audit: data.audit ?? data })
  } catch (error: any) {
    console.error('Error reviewing audit:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to review audit' },
      { status: error.status || 500 }
    )
  }
}
