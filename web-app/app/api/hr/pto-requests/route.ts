export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/hr/pto-requests - List PTO requests
 * Query params: employeeId, status, startDate, endDate
 */
export async function GET(request: NextRequest) {

  try {
    const { searchParams } = new URL(request.url)
    const employeeId = searchParams.get('employeeId')
    const status = searchParams.get('status')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    const params: Record<string, any> = {}

    if (employeeId) {
      params.employee_id = employeeId
    }

    if (status) {
      params.status = status
    }

    if (startDate) {
      params.start_date = startDate
    }

    if (endDate) {
      params.end_date = endDate
    }

    const ptoRequests = await serverApi.get('/pto-requests', params)

    return NextResponse.json(ptoRequests)
  } catch (error: any) {
    console.error('Error fetching PTO requests:', error)
    return NextResponse.json(
      { error: 'Failed to fetch PTO requests', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/hr/pto-requests - Create a new PTO request
 */
export async function POST(request: NextRequest) {

  try {
    const body = await request.json()
    const {
      employee_id,
      request_type,
      start_date,
      end_date,
      total_days,
      reason,
    } = body

    // Validate required fields
    if (!employee_id || !request_type || !start_date || !end_date || total_days === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: employee_id, request_type, start_date, end_date, total_days' },
        { status: 400 }
      )
    }

    const ptoRequest = await serverApi.post('/pto-requests', {
      employee_id,
      request_type,
      start_date,
      end_date,
      total_days: parseFloat(total_days),
      reason: reason || null,
      status: 'SUBMITTED',
    })

    return NextResponse.json(ptoRequest, { status: 201 })
  } catch (error: any) {
    console.error('Error creating PTO request:', error)
    return NextResponse.json(
      { error: 'Failed to create PTO request', details: error.message },
      { status: 500 }
    )
  }
}
