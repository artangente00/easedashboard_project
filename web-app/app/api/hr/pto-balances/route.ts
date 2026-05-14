export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/hr/pto-balances - List PTO balances
 * Query params: employeeId, year
 */
export async function GET(request: NextRequest) {

  try {
    const { searchParams } = new URL(request.url)
    const employeeId = searchParams.get('employeeId')
    const year = searchParams.get('year') ? parseInt(searchParams.get('year')!) : new Date().getFullYear()

    const params: Record<string, any> = { year }

    if (employeeId) {
      params.employee_id = employeeId
    }

    const balances = await serverApi.get('/pto-balances', params)

    return NextResponse.json(balances)
  } catch (error: any) {
    console.error('Error fetching PTO balances:', error)
    return NextResponse.json(
      { error: 'Failed to fetch PTO balances', details: error.message },
      { status: 500 }
    )
  }
}
