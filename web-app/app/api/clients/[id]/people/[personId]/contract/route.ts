export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/people/[personId]/contract
 * Get contract document for a person
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; personId: string }> }
) {
  try {
    const { id: clientId, personId } = await params

    const result = await serverApi.get(`/clients/${clientId}/people/${personId}/contract`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching contract:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch contract' },
      { status: error.status || 500 }
    )
  }
}
