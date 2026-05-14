export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth, requireRole } from '@/lib/api-auth'

/**
 * GET /api/hr/checklists/[id] - Get checklist by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {

  try {
    const { id } = await params

    const checklist = await serverApi.get(`/employee-checklists/${id}`)

    if (!checklist) {
      return NextResponse.json({ error: 'Checklist not found' }, { status: 404 })
    }

    return NextResponse.json(checklist)
  } catch (error: any) {
    console.error('Error fetching checklist:', error)
    return NextResponse.json(
      { error: 'Failed to fetch checklist', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/hr/checklists/[id] - Update checklist
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireRole(request, ['admin', 'super_admin'])

  try {
    const { id } = await params
    const body = await request.json()

    const updateData: any = {}
    if (body.status !== undefined) {
      updateData.status = body.status
      if (body.status === 'COMPLETED') {
        updateData.completed_at = new Date().toISOString()
      } else if (body.status === 'IN_PROGRESS' && !body.started_at) {
        updateData.started_at = new Date().toISOString()
      }
    }
    if (body.assigned_to_user_id !== undefined) updateData.assigned_to_user_id = body.assigned_to_user_id || null

    const checklist = await serverApi.put(`/employee-checklists/${id}`, updateData)

    return NextResponse.json(checklist)
  } catch (error: any) {
    console.error('Error updating checklist:', error)
    return NextResponse.json(
      { error: 'Failed to update checklist', details: error.message },
      { status: 500 }
    )
  }
}
