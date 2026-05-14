export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/branches - Get branches and teams for a client
 * Returns branches, DBA teams, corporate teams, and headquarters
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
  
    const { id: clientId } = await params

    try {
      const data = await serverApi.get(`/clients/${clientId}/branches`)
      return NextResponse.json(data)
    } catch {
      // Endpoint may not exist yet — return empty structure
      return NextResponse.json({
        branches: [],
        dbaTeams: [],
        corporateTeams: [],
        headquarters: [],
      })
    }
  } catch (error: any) {
    console.error('Error fetching client branches:', error)
    return NextResponse.json(
      { error: 'Failed to fetch branches' },
      { status: 500 }
    )
  }
}
