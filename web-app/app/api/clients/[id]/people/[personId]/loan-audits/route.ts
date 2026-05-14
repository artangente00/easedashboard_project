export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/people/[personId]/loan-audits
 * Get all loan audits for a specific person (loan officer)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; personId: string }> }
) {
  try {
    const { id: clientId, personId } = await params

    const result = await serverApi.get(`/clients/${clientId}/people/${personId}/loan-audits`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching loan audits for person:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch loan audits' },
      { status: error.status || 500 }
    )
  }
}
