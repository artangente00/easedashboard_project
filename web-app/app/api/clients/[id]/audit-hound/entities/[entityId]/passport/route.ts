export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/entities/[entityId]/passport
 * Get complete entity passport data (runs, reports, findings, risk scores)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; entityId: string }> }
) {
  try {
    const { id: clientId, entityId } = await params

    // TODO: Replace with appropriate FastAPI endpoint for entity passport
    // The backend should aggregate runs, reports, findings, and risk scores
    const data = await serverApi.get(`/clients/${clientId}/audit-hound/entities/${entityId}/passport`)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching entity passport:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Entity not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch entity passport' },
      { status: 500 }
    )
  }
}
