export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth, requireRole } from '@/lib/api-auth'

/**
 * POST /api/hr/employees/[id]/send-invitation - Send Clerk invitation for existing employee
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireRole(request, ['admin', 'super_admin'])

  try {
    const { id } = await params
    const body = await request.json()
    const { role } = body

    // Get employee
    const employee = await serverApi.get(`/employees/${id}`)

    if (!employee) {
      return NextResponse.json(
        { error: 'Employee not found' },
        { status: 404 }
      )
    }

    // Check if already linked
    if (employee.user_id) {
      return NextResponse.json(
        { error: 'Employee is already linked to a user account' },
        { status: 400 }
      )
    }

    if (!employee.email) {
      return NextResponse.json(
        { error: 'Employee email is required' },
        { status: 400 }
      )
    }

    // Validate email domain for EASE employees
    if (employee.worker_classification === 'EMPLOYEE') {
      const emailDomain = employee.email.split('@')[1]?.toLowerCase()
      if (emailDomain !== 'easeca.com') {
        return NextResponse.json(
          { error: 'EASE employees must use @easeca.com email address' },
          { status: 400 }
        )
      }
    }

    // Check if user already exists
    // TODO: Replace with appropriate FastAPI endpoint
    const users = await serverApi.get('/users', { email: employee.email.toLowerCase() })
    const existingUser = Array.isArray(users) ? users[0] : null

    if (existingUser) {
      // Link to existing user instead
      await serverApi.patch(`/employees/${id}`, {
        user_id: existingUser.id,
      })

      return NextResponse.json({
        success: true,
        message: 'Employee linked to existing user',
        user: {
          id: existingUser.id,
          email: existingUser.email,
        },
      })
    }

    // Create invitation via internal API call
    const invitationResponse = await fetch(`${request.nextUrl.origin}/api/invitations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': request.headers.get('Cookie') || '',
      },
      body: JSON.stringify({
        email: employee.email,
        role: role || 'team_member',
        clientId: null, // No clientId for EASE employees
      }),
    })

    if (!invitationResponse.ok) {
      const errorData = await invitationResponse.json().catch(() => ({}))
      return NextResponse.json(
        { error: errorData.error || 'Failed to create invitation' },
        { status: invitationResponse.status }
      )
    }

    const invitationData = await invitationResponse.json()

    return NextResponse.json({
      success: true,
      invitation: {
        id: invitationData.invitation?.id,
        email: employee.email,
        status: 'sent',
      },
    })
  } catch (error: any) {
    console.error('Error sending invitation:', error)
    return NextResponse.json(
      { error: 'Failed to send invitation', details: error.message },
      { status: 500 }
    )
  }
}
