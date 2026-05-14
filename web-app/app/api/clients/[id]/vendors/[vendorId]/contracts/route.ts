export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/vendors/[vendorId]/contracts
 * Get all contracts for a vendor
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; vendorId: string }> }
) {
  try {
    const { id: clientId, vendorId } = await params

    const result = await serverApi.get(`/clients/${clientId}/vendors/${vendorId}/contracts`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching contracts:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch contracts' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/vendors/[vendorId]/contracts
 * Create a new contract
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; vendorId: string }> }
) {
  try {
    const { id: clientId, vendorId } = await params
    const body = await request.json()

    if (!body.effectiveDate) {
      return NextResponse.json(
        { error: 'Effective date is required' },
        { status: 400 }
      )
    }

    const result = await serverApi.post(`/clients/${clientId}/vendors/${vendorId}/contracts`, body)

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error creating contract:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create contract' },
      { status: error.status || 500 }
    )
  }
}
