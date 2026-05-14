export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/vendors/[vendorId]/offboarding
 * Get offboarding information for a vendor
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; vendorId: string }> }
) {
  try {
    const { id: clientId, vendorId } = await params

    const result = await serverApi.get(`/clients/${clientId}/vendors/${vendorId}/offboarding`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching offboarding:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch offboarding' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/vendors/[vendorId]/offboarding
 * Create or update offboarding information
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; vendorId: string }> }
) {
  try {
    const { id: clientId, vendorId } = await params
    const body = await request.json()

    const result = await serverApi.post(`/clients/${clientId}/vendors/${vendorId}/offboarding`, body)

    return NextResponse.json(result, { status: 200 })
  } catch (error: any) {
    console.error('Error updating offboarding:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update offboarding' },
      { status: error.status || 500 }
    )
  }
}
