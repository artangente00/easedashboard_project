export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/vendors/[vendorId]/due-diligence
 * Get all due diligence items for a vendor
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; vendorId: string }> }
) {
  try {
    const { id: clientId, vendorId } = await params

    const result = await serverApi.get(`/clients/${clientId}/vendors/${vendorId}/due-diligence`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching due diligence:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch due diligence' },
      { status: error.status || 500 }
    )
  }
}

/**
 * PUT /api/clients/[id]/vendors/[vendorId]/due-diligence/[ddId]
 * Update a due diligence item
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; vendorId: string; ddId: string }> }
) {
  try {
    const { id: clientId, vendorId, ddId } = await params
    const body = await request.json()

    const result = await serverApi.put(
      `/clients/${clientId}/vendors/${vendorId}/due-diligence/${ddId}`,
      body
    )

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error updating due diligence:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update due diligence' },
      { status: error.status || 500 }
    )
  }
}
