export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/mlo-licensing-orders/all
// Returns all active MLO Licensing Orders across all clients
// Query params: includeClosed (default false), status, ownerId, search, clientId
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const params: Record<string, string> = {}

    const includeClosed = searchParams.get('includeClosed')
    const statusFilter = searchParams.get('status')
    const ownerIdFilter = searchParams.get('ownerId')
    const searchQuery = searchParams.get('search')
    const clientIdFilter = searchParams.get('clientId')

    if (includeClosed) params.includeClosed = includeClosed
    if (statusFilter) params.status = statusFilter
    if (ownerIdFilter) params.ownerId = ownerIdFilter
    if (searchQuery) params.search = searchQuery
    if (clientIdFilter) params.clientId = clientIdFilter

    const result = await serverApi.get('/mlo-licensing/orders/all', params)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching all MLO license orders:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch MLO license orders' },
      { status: error.status || 500 }
    )
  }
}
