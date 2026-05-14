export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth, requireRole } from '@/lib/api-auth'

/**
 * GET /api/hr/benefits/enrollments - List benefit enrollments
 */
export async function GET(request: NextRequest) {

  try {
    const { searchParams } = new URL(request.url)
    const employeeId = searchParams.get('employeeId')
    const benefitType = searchParams.get('benefitType')
    const isActive = searchParams.get('isActive')

    const params: Record<string, any> = {}

    if (employeeId) {
      params.employee_id = employeeId
    }

    if (benefitType) {
      params.benefit_type = benefitType
    }

    if (isActive !== null && isActive !== undefined) {
      params.is_active = isActive
    }

    const enrollments = await serverApi.get('/benefits-enrollments', params)

    return NextResponse.json(enrollments)
  } catch (error: any) {
    console.error('Error fetching benefit enrollments:', error)
    return NextResponse.json(
      { error: 'Failed to fetch benefit enrollments', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/hr/benefits/enrollments - Create benefit enrollment
 */
export async function POST(request: NextRequest) {
  const authResult = await requireRole(request, ['admin', 'super_admin'])

  try {
    const body = await request.json()
    const {
      employee_id,
      benefit_type,
      plan_name,
      coverage_level,
      enrollment_date,
      effective_date,
      employee_contribution,
      company_contribution,
      enrollment_form_document_id,
    } = body

    if (!employee_id || !benefit_type || !plan_name || !coverage_level || !effective_date) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const enrollment = await serverApi.post('/benefits-enrollments', {
      employee_id,
      benefit_type,
      plan_name,
      coverage_level,
      enrollment_date: enrollment_date || null,
      effective_date,
      employee_contribution: employee_contribution ? parseFloat(employee_contribution) : 0,
      company_contribution: company_contribution ? parseFloat(company_contribution) : 0,
      enrollment_form_document_id: enrollment_form_document_id || null,
      is_active: true,
    })

    return NextResponse.json(enrollment, { status: 201 })
  } catch (error: any) {
    console.error('Error creating benefit enrollment:', error)
    return NextResponse.json(
      { error: 'Failed to create benefit enrollment', details: error.message },
      { status: 500 }
    )
  }
}
