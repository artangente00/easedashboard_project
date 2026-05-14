export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth, requireRole } from '@/lib/api-auth'

/**
 * POST /api/hr/employees/[id]/link-user - Link employee to existing user
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireRole(request, ['admin', 'super_admin'])

  try {
    const { id } = await params
    const body = await request.json()
    const { userId, email } = body

    if (!userId && !email) {
      return NextResponse.json(
        { error: 'Either userId or email is required' },
        { status: 400 }
      )
    }

    // Link employee to user via FastAPI
    const result = await serverApi.post(`/employees/${id}/link-user`, {
      user_id: userId || null,
      email: email || null,
    })

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to link employee to user' },
        { status: 400 }
      )
    }

    // Fetch updated employee
    const employee = await serverApi.get(`/employees/${id}`)

    return NextResponse.json({
      success: true,
      employee,
    })
  } catch (error: any) {
    console.error('Error linking employee to user:', error)
    return NextResponse.json(
      { error: 'Failed to link employee to user', details: error.message },
      { status: 500 }
    )
  }
}
