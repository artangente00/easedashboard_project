export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth, requireRole } from '@/lib/api-auth'

/**
 * GET /api/client-revenue
 * Gets revenue data for all clients (super_admin only)
 */
export async function GET(request: NextRequest) {
  try {
    // Require super_admin role
    const authResult = await requireRole(request, ['super_admin'])
  
    const result = await serverApi.get('/client-revenue')

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching client revenue:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch client revenue' },
      { status: 500 }
    )
  }
}
