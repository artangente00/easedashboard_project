export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/hr/time-entries/my-time - Get time entries for a specific employee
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

    const timeEntries = await serverApi.get('/time-entries/my-time', params)
    return NextResponse.json(timeEntries)
  } catch (error: any) {
    console.error('Error fetching my time entries:', error)
    return NextResponse.json(
      { error: 'Failed to fetch time entries', details: error.message },
      { status: 500 }
    )
  }
}
