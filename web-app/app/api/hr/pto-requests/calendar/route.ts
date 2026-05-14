export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/hr/pto-requests/calendar - Get PTO requests for calendar view
 * Query params: startDate, endDate, employeeIds[], departments[], requestTypes[], statuses[], includeDenied
 */
export async function GET(request: NextRequest) {

  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const employeeIds = searchParams.getAll('employeeIds[]')
    const departments = searchParams.getAll('departments[]')
    const requestTypes = searchParams.getAll('requestTypes[]')
    const statuses = searchParams.getAll('statuses[]')
    const includeDenied = searchParams.get('includeDenied') === 'true'

    // Validate required params
    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: 'Missing required parameters: startDate, endDate' },
        { status: 400 }
      )
    }

    // TODO: Replace with appropriate FastAPI endpoint
    const params: Record<string, any> = {
      start_date: startDate,
      end_date: endDate,
      include_denied: includeDenied,
    }

    if (employeeIds.length > 0) {
      params.employee_ids = employeeIds.join(',')
    }

    if (departments.length > 0) {
      params.departments = departments.join(',')
    }

    if (requestTypes.length > 0) {
      params.request_types = requestTypes.join(',')
    }

    if (statuses.length > 0) {
      params.statuses = statuses.join(',')
    }

    const rows = await serverApi.get('/pto-requests/calendar', params)

    // Transform flat rows from backend into CalendarData shape expected by frontend
    const rawRows = Array.isArray(rows) ? rows : []
    const requests = rawRows.map((row: any) => ({
      ...row,
      employee: {
        id: row.employee_id,
        first_name: row.first_name,
        last_name: row.last_name,
        full_name: row.full_name,
        department: row.department,
      },
      request_type: row.pto_type,
      total_days: row.days_requested,
    }))

    // Build coverage data: count of employees out per date
    const byDate: Record<string, { total_out: number; by_department: Record<string, number> }> = {}
    for (const req of requests) {
      const start = new Date(req.start_date)
      const end = new Date(req.end_date)
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const key = d.toISOString().split('T')[0]
        if (!byDate[key]) byDate[key] = { total_out: 0, by_department: {} }
        byDate[key].total_out++
        const dept = req.department || 'Unknown'
        byDate[key].by_department[dept] = (byDate[key].by_department[dept] || 0) + 1
      }
    }

    return NextResponse.json({
      requests,
      conflicts: [],
      coverage: { by_date: byDate },
    })
  } catch (error: any) {
    console.error('Error fetching calendar data:', error)
    return NextResponse.json(
      { error: 'Failed to fetch calendar data', details: error.message },
      { status: 500 }
    )
  }
}
