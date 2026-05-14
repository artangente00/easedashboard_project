export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/company-licensing/:clientId
// Returns all CompanyLicenseOrder records for a client
// Query params: status, ownerId, search
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ clientId: string }> }
) {
  try {
    const resolvedParams = await params
    const clientId = resolvedParams.clientId
    const { searchParams } = new URL(request.url)

    const queryParams: Record<string, string> = {}
    const status = searchParams.get('status')
    const ownerId = searchParams.get('ownerId')
    const search = searchParams.get('search')

    if (status) queryParams.status = status
    if (ownerId) queryParams.ownerId = ownerId
    if (search) queryParams.search = search

    const result = await serverApi.get(`/company-licensing/${clientId}`, queryParams)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching license orders:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch license orders' },
      { status: 500 }
    )
  }
}
