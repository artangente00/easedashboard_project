export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/hr/dashboard/metrics - Get HR dashboard metrics
 * Requires admin or super_admin role
 */
export async function GET(request: NextRequest) {

  try {
    const metrics = await serverApi.get('/hr/dashboard/metrics')

    return NextResponse.json(metrics)
  } catch (error: any) {
    console.error('Error fetching HR dashboard metrics:', error)
    return NextResponse.json(
      { error: 'Failed to fetch dashboard metrics', details: error.message },
      { status: 500 }
    )
  }
}
