export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'

/**
 * POST /api/auth/session — Set auth tokens as HttpOnly cookies.
 * Called by cognito.ts after successful sign-in / password change / token sync.
 *
 * DELETE /api/auth/session — Clear all auth cookies (logout).
 */

interface SessionBody {
  idToken: string
  accessToken: string
  refreshToken?: string
  expiresIn?: number
  sub?: string
  rememberMe?: boolean
}

export async function POST(request: NextRequest) {
  try {
    const body: SessionBody = await request.json()
    const { idToken, accessToken, refreshToken, expiresIn = 3600, sub, rememberMe } = body

    if (!idToken || !accessToken) {
      return NextResponse.json({ error: 'Missing tokens' }, { status: 400 })
    }

    const isSecure = process.env.NODE_ENV === 'production'
    const response = NextResponse.json({ ok: true })

    // HttpOnly cookies — NOT accessible via document.cookie (XSS-safe)
    response.cookies.set('cognitoIdToken', idToken, {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: expiresIn,
    })

    response.cookies.set('cognitoAccessToken', accessToken, {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: expiresIn,
    })

    if (refreshToken) {
      response.cookies.set('cognitoRefreshToken', refreshToken, {
        httpOnly: true,
        secure: isSecure,
        sameSite: 'strict',
        path: '/',
        // 30 days if rememberMe, otherwise session cookie (omit maxAge)
        ...(rememberMe ? { maxAge: 60 * 60 * 24 * 30 } : {}),
      })
    }

    // Non-HttpOnly cookies — frontend needs to read these
    if (sub) {
      response.cookies.set('cognitoSub', sub, {
        httpOnly: false,
        secure: isSecure,
        sameSite: 'lax',
        path: '/',
        maxAge: expiresIn,
      })
    }

    response.cookies.set('cognitoTokenExpiry', String(Date.now() + expiresIn * 1000), {
      httpOnly: false,
      secure: isSecure,
      sameSite: 'strict',
      path: '/',
      maxAge: expiresIn,
    })

    return response
  } catch (err) {
    console.error('Session POST error:', err)
    return NextResponse.json({ error: 'Failed to set session' }, { status: 500 })
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true })

  // Clear all auth cookies (both HttpOnly and non-HttpOnly)
  const cookieNames = [
    'cognitoIdToken',
    'cognitoAccessToken',
    'cognitoRefreshToken',
    'cognitoSub',
    'cognitoTokenExpiry',
  ]

  for (const name of cookieNames) {
    response.cookies.set(name, '', {
      path: '/',
      maxAge: 0,
    })
  }

  return response
}
