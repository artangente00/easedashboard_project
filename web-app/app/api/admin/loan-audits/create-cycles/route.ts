export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { createQuarterlyCyclesForClients } from '@/lib/loan-audits/auto-cycle-creation'
import { requireAuth, requireRole } from '@/lib/api-auth'

/**
 * POST /api/admin/loan-audits/create-cycles
 * Manually trigger cycle creation (admin only)
 */
export async function POST(request: NextRequest) {
  try {
    const authResult = await requireRole(request, ['super_admin', 'admin'])
    if (authResult instanceof NextResponse) return authResult

    const { userId, groups } = authResult

    console.log(`[Admin] Manual cycle creation triggered by user ${userId}`)
    const results = await createQuarterlyCyclesForClients()

    return NextResponse.json({
      success: true,
      ...results,
      triggeredBy: {
        id: userId,
        role: groups[0] || 'unknown',
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error: any) {
    console.error('[Admin] Error in manual cycle creation:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Failed to create cycles',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    )
  }
}

