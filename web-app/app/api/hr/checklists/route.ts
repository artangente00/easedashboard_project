export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth, requireRole } from '@/lib/api-auth'

/**
 * GET /api/hr/checklists - List checklists
 */
export async function GET(request: NextRequest) {

  try {
    const { searchParams } = new URL(request.url)
    const employeeId = searchParams.get('employeeId')
    const checklistType = searchParams.get('checklistType')
    const status = searchParams.get('status')

    const params: Record<string, any> = {}

    if (employeeId) {
      params.employee_id = employeeId
    }

    if (checklistType) {
      params.checklist_type = checklistType
    }

    if (status) {
      params.status = status
    }

    const checklists = await serverApi.get('/employee-checklists', params)

    return NextResponse.json(checklists)
  } catch (error: any) {
    console.error('Error fetching checklists:', error)
    return NextResponse.json(
      { error: 'Failed to fetch checklists', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/hr/checklists - Create checklist
 */
export async function POST(request: NextRequest) {
  const authResult = await requireRole(request, ['admin', 'super_admin'])

  try {
    const body = await request.json()
    const {
      employee_id,
      checklist_type,
      assigned_to_user_id,
      items,
    } = body

    if (!employee_id || !checklist_type) {
      return NextResponse.json(
        { error: 'Missing required fields: employee_id, checklist_type' },
        { status: 400 }
      )
    }

    const checklist = await serverApi.post('/employee-checklists', {
      employee_id,
      checklist_type,
      assigned_to_user_id: assigned_to_user_id || null,
      status: 'NOT_STARTED',
      items: (items || []).map((item: any, index: number) => ({
        item_text: item.item_text || item.text,
        category: item.category || 'OTHER',
        status: 'PENDING',
        order: item.order !== undefined ? item.order : index,
        assigned_to_user_id: item.assigned_to_user_id || null,
      })),
    })

    return NextResponse.json(checklist, { status: 201 })
  } catch (error: any) {
    console.error('Error creating checklist:', error)
    return NextResponse.json(
      { error: 'Failed to create checklist', details: error.message },
      { status: 500 }
    )
  }
}
