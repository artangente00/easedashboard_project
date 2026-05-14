export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/hr/time-entries - List time entries
 * Query params: employeeId, status, weekStart, weekEnd
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const params: Record<string, any> = {}

    const employeeId = searchParams.get('employeeId')
    const status = searchParams.get('status')
    const weekStart = searchParams.get('weekStart')
    const weekEnd = searchParams.get('weekEnd')

    if (employeeId) params.employee_id = employeeId
    if (status) params.status = status
    if (weekStart) params.work_date_from = weekStart
    if (weekEnd) params.work_date_to = weekEnd

    const timeEntries = await serverApi.get('/time-entries', params)
    return NextResponse.json(timeEntries)
  } catch (error: any) {
    console.error('Error fetching time entries:', error)
    return NextResponse.json(
      { error: 'Failed to fetch time entries', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/hr/time-entries - Create a new time entry
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    if (!body.employee_id || body.hours_worked === undefined || !body.work_date) {
      return NextResponse.json(
        { error: 'Missing required fields: employee_id, work_date, hours_worked' },
        { status: 400 }
      )
    }

    const timeEntry = await serverApi.post('/time-entries', body)
    return NextResponse.json(timeEntry, { status: 201 })
  } catch (error: any) {
    console.error('Error creating time entry:', error)
    return NextResponse.json(
      { error: 'Failed to create time entry', details: error.message },
      { status: 500 }
    )
  }
}
