export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/onboarding - Get onboarding data for a client
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Fetch full client onboarding data from FastAPI
    const client = await serverApi.get(`/clients/${id}/onboarding`)

    if (!client) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }

    // documentsNotAvailable now comes back from the backend already shaped
    // (migration 114 turned it into a real client_document_waivers table).
    const documentsNotAvailable = client.documentsNotAvailable || {}

    // Separate headquarters (main office) from regular branches.
    const headquarters = (client.branches || []).filter(
      (b: any) => b.is_main_office === true,
    )
    const regularBranches = (client.branches || []).filter(
      (b: any) => b.is_main_office !== true,
    )

    return NextResponse.json({
      client: {
        ...client,
        headquarters,
        branches: regularBranches,
        documentsNotAvailable,
        // Keep camelCase aliases the wizard already consumes.
        noBranch: !!client.no_branches,
        noDBATeam: !!client.no_dba_team,
        noCorporateTeam: !!client.no_corporate_team,
      },
    })
  } catch (error: any) {
    if (error?.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    console.error('Error fetching onboarding data:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch onboarding data' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/clients/[id]/onboarding - Update onboarding step data
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { step, data } = body

    if (!step) {
      return NextResponse.json(
        { error: 'Step is required' },
        { status: 400 }
      )
    }

    // Send the step update to FastAPI
    const result = await serverApi.put(`/clients/${id}/onboarding`, { step, data })

    return NextResponse.json({
      success: true,
      completionPercent: result?.completionPercent || result?.completion_percent || 0,
    })
  } catch (error: any) {
    if (error?.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    console.error('Error updating onboarding step:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update onboarding step' },
      { status: 500 }
    )
  }
}
