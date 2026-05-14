export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/company-licensing-management/history - Get comprehensive history of all license and DBA operations
 * Query params: type (license_created, license_updated, license_deleted, dba_created, dba_updated, dba_deleted, order_created, order_updated, order_deleted)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const queryParams: Record<string, string> = {}
    const type = searchParams.get('type')
    const search = searchParams.get('search')

    if (type) queryParams.type = type
    if (search) queryParams.search = search

    const result = await serverApi.get('/company-licensing-management/history', queryParams)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching history:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch history' },
      { status: 500 }
    )
  }
}
