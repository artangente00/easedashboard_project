/**
 * OAuth authorization-code callback for Microsoft (Entra) SSO via Cognito.
 *
 * Flow:
 *   1. User clicks "Sign in with Microsoft" → redirected to Cognito hosted UI
 *   2. Cognito redirects to Microsoft OIDC → user authenticates
 *   3. Microsoft bounces back to Cognito → Cognito bounces to us with ?code=...
 *   4. This route exchanges the code for Cognito-issued ID/access/refresh tokens
 *   5. We look up public_users by email. If not found, redirect to /login with a
 *      clear error — federated users must be pre-invited.
 *   6. If found, we hand the tokens to /api/auth/session to set HttpOnly cookies
 *      (same path the password login uses) and redirect to /dashboard.
 *
 * Public route — no JWT required (the `code` is the credential).
 */
export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

const COGNITO_DOMAIN =
  process.env.NEXT_PUBLIC_COGNITO_DOMAIN ||
  'https://ease-dashboard.auth.us-east-1.amazoncognito.com'
const COGNITO_CLIENT_ID =
  process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || '1kqcci0kp7aui928t4peb2lghg'

/** Per-env SSO callback URL. Derived from the same `publicOrigin()` the
 * `/login` error-redirect uses, so staging (`staging.easecompliance.ai`)
 * and prod (`easecompliance.ai`) pick the right host from the ALB-
 * forwarded headers without a per-env build. Must match what sso-init
 * sent and what Cognito has whitelisted for the app client. */
function ssoCallbackUrl(request: NextRequest): string {
  return `${publicOrigin(request)}/api/auth/sso-callback`
}

/** Public origin of the site, not the internal ECS hostname the request was
 * received on. Next.js's `request.nextUrl.origin` resolves to the backend
 * container's internal name behind the ALB, which is useless as a redirect
 * target. Use the forwarded headers the ALB sets (or a hardcoded fallback). */
function publicOrigin(request: NextRequest): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL
  if (envUrl) return envUrl.replace(/\/$/, '')
  const fwdHost = request.headers.get('x-forwarded-host')
  const fwdProto = request.headers.get('x-forwarded-proto') || 'https'
  if (fwdHost && !fwdHost.includes('ec2.internal')) {
    return `${fwdProto}://${fwdHost}`
  }
  return 'https://easecompliance.ai'
}

function loginWithError(origin: string, reason: string): NextResponse {
  const url = new URL('/login', origin)
  url.searchParams.set('sso_error', reason)
  // Always clear the one-shot state/verifier cookies on any exit path so they
  // can't be replayed. Explicit clearSsoCookies() on callers is no longer
  // needed but harmless.
  return clearSsoCookies(NextResponse.redirect(url))
}

/** Clear the one-shot state + verifier cookies so they can't be reused. */
function clearSsoCookies(response: NextResponse): NextResponse {
  response.cookies.set('sso_state', '', { path: '/api/auth', maxAge: 0 })
  response.cookies.set('sso_verifier', '', { path: '/api/auth', maxAge: 0 })
  return response
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const origin = publicOrigin(request)
  const code = searchParams.get('code')
  const stateParam = searchParams.get('state')
  const cognitoError = searchParams.get('error')
  const errorDescription = searchParams.get('error_description')

  if (cognitoError) {
    console.error('SSO callback: Cognito returned error', cognitoError, errorDescription)
    return clearSsoCookies(loginWithError(origin, cognitoError))
  }
  if (!code) {
    return clearSsoCookies(loginWithError(origin, 'missing_code'))
  }

  // CSRF gate: the `state` query param must match the cookie set by /sso-init.
  const stateCookie = request.cookies.get('sso_state')?.value
  if (!stateCookie || !stateParam || stateCookie !== stateParam) {
    console.warn(
      'SSO callback: state mismatch (csrf guard) — cookie=%s param=%s',
      stateCookie ? 'present' : 'missing',
      stateParam ? 'present' : 'missing',
    )
    return clearSsoCookies(loginWithError(origin, 'state_mismatch'))
  }

  const codeVerifier = request.cookies.get('sso_verifier')?.value
  if (!codeVerifier) {
    return clearSsoCookies(loginWithError(origin, 'missing_pkce_verifier'))
  }

  // 1. Exchange the authorization code for Cognito-issued tokens, proving
  // possession of the PKCE verifier that matches the challenge we sent at init.
  const tokenRes = await fetch(`${COGNITO_DOMAIN}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: COGNITO_CLIENT_ID,
      redirect_uri: ssoCallbackUrl(request),
      code,
      code_verifier: codeVerifier,
    }),
  })

  if (!tokenRes.ok) {
    const errBody = await tokenRes.text().catch(() => '')
    console.error('SSO callback: token exchange failed', tokenRes.status, errBody)
    return loginWithError(origin, 'token_exchange_failed')
  }

  const tokens = (await tokenRes.json()) as {
    id_token?: string
    access_token?: string
    refresh_token?: string
    expires_in?: number
  }

  if (!tokens.id_token || !tokens.access_token) {
    return loginWithError(origin, 'incomplete_tokens')
  }

  // 2. Decode the ID token to get email + sub. We don't verify signature here —
  // the token came straight from Cognito's /oauth2/token endpoint over HTTPS.
  let email: string | undefined
  let sub: string | undefined
  try {
    const payload = JSON.parse(
      Buffer.from(
        tokens.id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'),
        'base64',
      ).toString('utf-8'),
    )
    email = (payload.email as string | undefined)?.toLowerCase()
    sub = payload.sub as string | undefined
  } catch (err) {
    console.error('SSO callback: failed to decode id_token', err)
    return loginWithError(origin, 'bad_id_token')
  }

  if (!email) {
    return loginWithError(origin, 'no_email_claim')
  }

  // 3. The user MUST exist in public_users (pre-invited). Look up by email.
  let publicUser: any = null
  try {
    const users = await serverApi.get<any>('/users', { email })
    const list = Array.isArray(users) ? users : users?.items ?? []
    publicUser = list.find((u: any) => u.email?.toLowerCase() === email) ?? null
  } catch (err: any) {
    console.error('SSO callback: public_users lookup failed', err?.message)
    return loginWithError(origin, 'user_lookup_failed')
  }

  if (!publicUser) {
    return loginWithError(origin, 'not_provisioned')
  }

  // 4. Set the same HttpOnly cookies that /api/auth/session sets after a
  // password login. We inline the logic here (rather than fetch over the
  // network) to avoid two bugs we hit during initial rollout:
  //   - request.nextUrl.origin is HTTPS but Next.js listens on HTTP behind
  //     the ALB (SSL 'wrong version number' error).
  //   - 127.0.0.1:3000 refused connection depending on Next.js standalone
  //     server's bind interface.
  // Keep this cookie list in lockstep with /api/auth/session/route.ts.
  const isSecure = process.env.NODE_ENV === 'production'
  const expiresIn = tokens.expires_in || 3600
  const response = NextResponse.redirect(new URL('/dashboard', origin))

  response.cookies.set('cognitoIdToken', tokens.id_token, {
    httpOnly: true, secure: isSecure, sameSite: 'lax', path: '/', maxAge: expiresIn,
  })
  response.cookies.set('cognitoAccessToken', tokens.access_token, {
    httpOnly: true, secure: isSecure, sameSite: 'lax', path: '/', maxAge: expiresIn,
  })
  if (tokens.refresh_token) {
    response.cookies.set('cognitoRefreshToken', tokens.refresh_token, {
      httpOnly: true, secure: isSecure, sameSite: 'strict', path: '/',
      maxAge: 60 * 60 * 24 * 30, // 30d — SSO sessions are always "remember me"
    })
  }
  if (sub) {
    response.cookies.set('cognitoSub', sub, {
      httpOnly: false, secure: isSecure, sameSite: 'lax', path: '/', maxAge: expiresIn,
    })
  }
  response.cookies.set('cognitoTokenExpiry', String(Date.now() + expiresIn * 1000), {
    httpOnly: false, secure: isSecure, sameSite: 'strict', path: '/', maxAge: expiresIn,
  })

  // Clear the one-shot state+verifier cookies on success too (they've done
  // their job; leaving them around would extend the replay window).
  return clearSsoCookies(response)
}
