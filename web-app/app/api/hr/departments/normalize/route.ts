export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth, requireRole } from '@/lib/api-auth'

/**
 * POST /api/hr/departments/normalize - Normalize all department names
 * Requires admin or super_admin role
 */
export async function POST(request: NextRequest) {
  const authResult = await requireRole(request, ['admin', 'super_admin'])

  try {
    // TODO: Replace with appropriate FastAPI endpoint
    const result = await serverApi.post('/hr/departments/normalize')

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error normalizing departments:', error)
    return NextResponse.json(
      { error: 'Failed to normalize departments', details: error.message },
      { status: 500 }
    )
  }
}
