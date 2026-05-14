export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { canReviewAudit } from '@/lib/loan-audits/permissions'
import { requireAuth, authUserToPermissionsUser } from '@/lib/api-auth'

/**
 * POST /api/clients/[id]/loan-audits/bulk-operations
 * Perform bulk operations on multiple audits
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()

    const {
      auditIds,
      operation, // 'assign', 'status', 'dueDate', 'approve'
      assignedUserId, // For 'assign' operation
      status, // For 'status' operation
      dueDate, // For 'dueDate' operation
      notes, // Optional notes for the operation
    } = body

    if (!Array.isArray(auditIds) || auditIds.length === 0) {
      return NextResponse.json(
        { error: 'auditIds array is required and must not be empty' },
        { status: 400 }
      )
    }

    if (!operation || !['assign', 'status', 'dueDate', 'approve'].includes(operation)) {
      return NextResponse.json(
        { error: 'Invalid operation. Must be assign, status, dueDate, or approve' },
        { status: 400 }
      )
    }

    // Get current user for permission checks
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const { userId } = authResult

    // For approve operation, check admin permissions locally
    if (operation === 'approve' && !canReviewAudit(authUserToPermissionsUser(authResult))) {
      return NextResponse.json(
        { error: 'Only admins can bulk approve audits' },
        { status: 403 }
      )
    }

    // Forward bulk operation to FastAPI
    const data = await serverApi.post(
      `/clients/${clientId}/loan-audits/bulk-operations`,
      {
        audit_ids: auditIds,
        operation,
        assigned_user_id: assignedUserId,
        status,
        due_date: dueDate,
        notes,
        performed_by: userId,
      }
    )

    return NextResponse.json({
      success: true,
      operation,
      count: data.count ?? data.results?.length ?? 0,
      results: data.results ?? data,
    })
  } catch (error: any) {
    console.error('Error performing bulk operation:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to perform bulk operation' },
      { status: error.status || 500 }
    )
  }
}
