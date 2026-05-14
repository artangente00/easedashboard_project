export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/company-licensing-orders/deleted
// Returns all deleted (soft-deleted) Company Licensing Orders
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const queryParams: Record<string, string> = {}
    const search = searchParams.get('search')
    const clientId = searchParams.get('clientId')

    if (search) queryParams.search = search
    if (clientId) queryParams.clientId = clientId

    const result = await serverApi.get('/company-licensing-orders/deleted', queryParams)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching deleted company license orders:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch deleted company license orders' },
      { status: 500 }
    )
  }
}
