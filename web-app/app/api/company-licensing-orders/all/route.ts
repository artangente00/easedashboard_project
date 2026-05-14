export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/company-licensing-orders/all
// Returns all active Company Licensing Orders across all clients
// Query params: status, ownerId, search, clientId
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const queryParams: Record<string, string> = {}
    const status = searchParams.get('status')
    const ownerId = searchParams.get('ownerId')
    const search = searchParams.get('search')
    const clientId = searchParams.get('clientId')

    if (status) queryParams.status = status
    if (ownerId) queryParams.ownerId = ownerId
    if (search) queryParams.search = search
    if (clientId) queryParams.clientId = clientId

    const result = await serverApi.get('/company-licensing-orders/all', queryParams)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching all company license orders:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch company license orders' },
      { status: 500 }
    )
  }
}
