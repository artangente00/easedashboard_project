export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/mlo-licensing/:clientId
// Returns all MLO Licensing Orders for a client
// Query params: includeClosed (default false)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ clientId: string }> }
) {
  try {
    const resolvedParams = await params
    const clientId = resolvedParams.clientId
    const { searchParams } = new URL(request.url)

    const queryParams: Record<string, string> = {}
    const includeClosed = searchParams.get('includeClosed')
    if (includeClosed) queryParams.includeClosed = includeClosed

    const result = await serverApi.get(`/mlo-licensing/${clientId}/orders`, queryParams)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching MLO license orders:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch MLO license orders' },
      { status: error.status || 500 }
    )
  }
}
