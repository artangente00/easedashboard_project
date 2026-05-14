export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'

const COGNITO_REGION = process.env.COGNITO_REGION || 'us-east-1'
const COGNITO_CLIENT_ID = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || ''

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get('cognitoRefreshToken')?.value
  if (!refreshToken) {
    return NextResponse.json({ error: 'No refresh token' }, { status: 401 })
  }

  try {
    const resp = await fetch(
      `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-amz-json-1.1',
          'X-Amz-Target': 'AWSCognitoIdentityProviderService.InitiateAuth',
        },
        body: JSON.stringify({
          AuthFlow: 'REFRESH_TOKEN_AUTH',
          ClientId: COGNITO_CLIENT_ID,
          AuthParameters: { REFRESH_TOKEN: refreshToken },
        }),
      }
    )

    if (!resp.ok) {
      const err = await resp.json()
      return NextResponse.json({ error: 'Refresh failed', detail: err }, { status: 401 })
    }

    const data = await resp.json()
    const newIdToken = data.AuthenticationResult?.IdToken
    const newAccessToken = data.AuthenticationResult?.AccessToken
    const expiresIn = data.AuthenticationResult?.ExpiresIn || 3600

    if (!newIdToken) {
      return NextResponse.json({ error: 'No ID token in refresh response' }, { status: 401 })
    }

    const isSecure = process.env.NODE_ENV === 'production'
    const response = NextResponse.json({ ok: true, expiresIn, idToken: newIdToken })
    response.cookies.set('cognitoIdToken', newIdToken, {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: expiresIn,
    })
    if (newAccessToken) {
      response.cookies.set('cognitoAccessToken', newAccessToken, {
        httpOnly: true,
        secure: isSecure,
        sameSite: 'lax',
        path: '/',
        maxAge: expiresIn,
      })
    }
    // Update non-HttpOnly expiry cookie for frontend proactive refresh
    response.cookies.set('cognitoTokenExpiry', String(Date.now() + expiresIn * 1000), {
      httpOnly: false,
      secure: isSecure,
      sameSite: 'strict',
      path: '/',
      maxAge: expiresIn,
    })
    return response
  } catch (err) {
    console.error('Token refresh error:', err)
    return NextResponse.json({ error: 'Refresh error' }, { status: 500 })
  }
}
