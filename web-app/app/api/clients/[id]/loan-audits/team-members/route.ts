export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/loan-audits/team-members
 * Returns list of EASE team members for assignment dropdowns
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params

    const data = await serverApi.get(
      `/clients/${clientId}/loan-audits/team-members`
    )

    return NextResponse.json({ teamMembers: data.teamMembers ?? data.team_members ?? data })
  } catch (error: any) {
    console.error('Error fetching team members:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch team members' },
      { status: error.status || 500 }
    )
  }
}
