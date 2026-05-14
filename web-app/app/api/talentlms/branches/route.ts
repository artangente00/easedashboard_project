export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { TalentLMSClient } from '@/lib/talentlms/client'
import { requireAuth, requireRole } from '@/lib/api-auth'

/**
 * GET /api/talentlms/branches
 * Admin-only endpoint to fetch all branches from TalentLMS
 * Used by admin UI to populate branch selection dropdown
 */
export async function GET(request: NextRequest) {
  // Require admin role
  const authResult = await requireRole(request, ['admin', 'super_admin'])

  try {
    // Get system-level TalentLMS credentials from environment
    const domain = process.env.TALENTLMS_DOMAIN
    const apiKey = process.env.TALENTLMS_API_KEY

    if (!domain || !apiKey) {
      return NextResponse.json(
        { error: 'TalentLMS not configured at system level' },
        { status: 503 }
      )
    }

    // Initialize TalentLMS client
    const client = new TalentLMSClient({ domain, apiKey })

    // Fetch all branches
    const branches = await client.getAllBranches()

    // Format branches for UI
    const formattedBranches = branches.map((branch: any) => ({
      id: branch.id,
      name: branch.name || branch.title || `Branch ${branch.id}`,
      description: branch.description || null,
    }))

    return NextResponse.json({
      branches: formattedBranches,
    })
  } catch (error: any) {
    console.error('Error fetching TalentLMS branches:', error)
    return NextResponse.json(
      {
        error: 'Failed to fetch branches from TalentLMS',
        details: error.message,
      },
      { status: 500 }
    )
  }
}


