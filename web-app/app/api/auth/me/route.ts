export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET /api/auth/me — Return current user info from HttpOnly cookie.
 * The middleware already verified the JWT, so we just decode the payload.
 * This lets client-side code get user info without reading HttpOnly cookies.
 */
export async function GET(request: NextRequest) {
  const idToken = request.cookies.get('cognitoIdToken')?.value
  if (!idToken) {
    return NextResponse.json({ error: 'No session' }, { status: 401 })
  }

  try {
    const parts = idToken.split('.')
    if (parts.length !== 3) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const payload = JSON.parse(
      atob((parts[1] ?? '').replace(/-/g, '+').replace(/_/g, '/'))
    )

    return NextResponse.json({
      sub: payload.sub || '',
      email: (payload.email as string) || '',
      groups: (payload['cognito:groups'] as string[]) || [],
      clientId: (payload['custom:client_id'] as string) || null,
    })
  } catch {
    return NextResponse.json({ error: 'Failed to decode token' }, { status: 401 })
  }
}
