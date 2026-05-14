export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/clients/[id]/audit-hound/entities/sync
 * Sync entities from Client Profile (People, DBAs, Branches/Teams) into audit_entities
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params

    // TODO: Replace with appropriate FastAPI endpoint for entity sync
    // The backend should handle syncing people, DBAs, branches/teams from client profile
    const data = await serverApi.post(`/clients/${clientId}/audit-hound/entities/sync`, {})

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error syncing entities:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to sync entities' },
      { status: 500 }
    )
  }
}
