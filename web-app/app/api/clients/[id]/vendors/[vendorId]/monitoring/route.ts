export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/vendors/[vendorId]/monitoring
 * Get all monitoring items for a vendor
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; vendorId: string }> }
) {
  try {
    const { id: clientId, vendorId } = await params

    const result = await serverApi.get(`/clients/${clientId}/vendors/${vendorId}/monitoring`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching monitoring:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch monitoring' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/vendors/[vendorId]/monitoring
 * Create a new monitoring item
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; vendorId: string }> }
) {
  try {
    const { id: clientId, vendorId } = await params
    const body = await request.json()

    if (!body.type || !body.summary) {
      return NextResponse.json(
        { error: 'Type and summary are required' },
        { status: 400 }
      )
    }

    const result = await serverApi.post(`/clients/${clientId}/vendors/${vendorId}/monitoring`, body)

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error creating monitoring item:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create monitoring item' },
      { status: error.status || 500 }
    )
  }
}
