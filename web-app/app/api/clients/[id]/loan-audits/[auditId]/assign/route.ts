export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PUT /api/clients/[id]/loan-audits/[auditId]/assign
 * Assign or reassign an audit to a team member
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
  
    const { id: clientId, auditId } = await params
    const body = await request.json()
    const { assignedUserId, notes } = body

    const data = await serverApi.put(
      `/clients/${clientId}/loan-audits/${auditId}/assign`,
      { assigned_user_id: assignedUserId, notes }
    )

    return NextResponse.json({ audit: data.audit ?? data })
  } catch (error: any) {
    console.error('Error assigning audit:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to assign audit' },
      { status: error.status || 500 }
    )
  }
}
