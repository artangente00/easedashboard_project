export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth, requireRole } from '@/lib/api-auth'

/**
 * GET /api/hr/benefits/enrollments/[id] - Get enrollment by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {

  try {
    const { id } = await params

    const enrollment = await serverApi.get(`/benefits-enrollments/${id}`)

    if (!enrollment) {
      return NextResponse.json({ error: 'Enrollment not found' }, { status: 404 })
    }

    return NextResponse.json(enrollment)
  } catch (error: any) {
    console.error('Error fetching enrollment:', error)
    return NextResponse.json(
      { error: 'Failed to fetch enrollment', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/hr/benefits/enrollments/[id] - Update enrollment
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
    if (body.benefit_type !== undefined) updateData.benefit_type = body.benefit_type
    if (body.plan_name !== undefined) updateData.plan_name = body.plan_name
    if (body.coverage_level !== undefined) updateData.coverage_level = body.coverage_level
    if (body.enrollment_date !== undefined) updateData.enrollment_date = body.enrollment_date || null
    if (body.effective_date !== undefined) updateData.effective_date = body.effective_date
    if (body.termination_date !== undefined) updateData.termination_date = body.termination_date || null
    if (body.employee_contribution !== undefined) updateData.employee_contribution = parseFloat(body.employee_contribution)
    if (body.company_contribution !== undefined) updateData.company_contribution = parseFloat(body.company_contribution)
    if (body.is_active !== undefined) updateData.is_active = body.is_active

    const enrollment = await serverApi.put(`/benefits-enrollments/${id}`, updateData)

    return NextResponse.json(enrollment)
  } catch (error: any) {
    console.error('Error updating enrollment:', error)
    return NextResponse.json(
      { error: 'Failed to update enrollment', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/hr/benefits/enrollments/[id] - Terminate enrollment
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireRole(request, ['admin', 'super_admin'])

  try {
    const { id } = await params

    const enrollment = await serverApi.patch(`/benefits-enrollments/${id}`, {
      is_active: false,
      termination_date: new Date().toISOString(),
    })

    return NextResponse.json({ message: 'Enrollment terminated successfully', enrollment })
  } catch (error: any) {
    console.error('Error terminating enrollment:', error)
    return NextResponse.json(
      { error: 'Failed to terminate enrollment', details: error.message },
      { status: 500 }
    )
  }
}
