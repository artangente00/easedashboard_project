export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/entities/[entityId]/profile
 * Get full profile data for an entity based on entityReferenceId and entityType
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; entityId: string }> }
) {
  try {
    const { id: clientId, entityId } = await params

    // TODO: Replace with appropriate FastAPI endpoint for entity profile
    // The backend should resolve entity type and fetch corresponding profile data
    const data = await serverApi.get(`/clients/${clientId}/audit-hound/entities/${entityId}/profile`)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching entity profile:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Entity not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch entity profile' },
      { status: 500 }
    )
  }
}
