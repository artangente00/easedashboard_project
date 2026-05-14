/**
 * Microsoft SSO initiation — generates CSRF state + PKCE verifier, sets
 * them as short-lived HttpOnly cookies, then redirects to Cognito's hosted
 * UI with the matching state + code_challenge.
 *
 * Flow:
 *   1. User clicks "Sign in with Microsoft" → navigates here (no JS needed)
 *   2. We generate state (random 32 bytes) + code_verifier (random 32 bytes)
 *   3. Set both as HttpOnly cookies scoped to /api/auth (path=/api/auth,
 *      sameSite=lax so they survive the Microsoft round-trip, 10-min expiry)
 *   4. Compute code_challenge = base64url(SHA256(code_verifier))
 *   5. Redirect 302 to Cognito /oauth2/authorize with state + code_challenge
 *
 * On callback:
 *   - Check `state` query param matches the `sso_state` cookie → CSRF defense
 *   - Pass `code_verifier` cookie value in the token exchange → PKCE defense
 *   - Clear both cookies regardless of success
 *
 * Public route — no JWT required.
 */
export const dynamic = 'force-dynamic'

import crypto from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'

const COGNITO_DOMAIN =
  process.env.NEXT_PUBLIC_COGNITO_DOMAIN ||
  'https://ease-dashboard.auth.us-east-1.amazoncognito.com'
const COGNITO_CLIENT_ID =
  process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || '1kqcci0kp7aui928t4peb2lghg'

const SSO_COOKIE_MAX_AGE = 600 // 10 minutes — Cognito + Microsoft have 5 min max on the auth flow

/** URL-safe base64 without padding — matches RFC 7636 PKCE requirements. */
function base64url(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Public origin derived from ALB-forwarded headers, so staging and prod
 * each send their own callback URL to Cognito. The hardcoded fallback
 * is only reached if the headers are missing (won't happen behind ALB). */
function publicOrigin(request: NextRequest): string {
  const fwdHost = request.headers.get('x-forwarded-host')
  const fwdProto = request.headers.get('x-forwarded-proto') || 'https'
  if (fwdHost && !fwdHost.includes('ec2.internal')) {
    return `${fwdProto}://${fwdHost}`
  }
  return 'https://easecompliance.ai'
}

export async function GET(request: NextRequest) {
  const state = base64url(crypto.randomBytes(32))
  const codeVerifier = base64url(crypto.randomBytes(32))
  const codeChallenge = base64url(
    crypto.createHash('sha256').update(codeVerifier).digest(),
  )

  const authorizeUrl =
    `${COGNITO_DOMAIN}/oauth2/authorize?` +
    new URLSearchParams({
      identity_provider: 'Microsoft',
      client_id: COGNITO_CLIENT_ID,
      response_type: 'code',
      scope: 'openid profile email',
      redirect_uri: `${publicOrigin(request)}/api/auth/sso-callback`,
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    }).toString()

  const response = NextResponse.redirect(authorizeUrl)
  const isSecure = process.env.NODE_ENV === 'production'

  response.cookies.set('sso_state', state, {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax', // must survive the cross-site Cognito redirect back
    path: '/api/auth',
    maxAge: SSO_COOKIE_MAX_AGE,
  })
  response.cookies.set('sso_verifier', codeVerifier, {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: SSO_COOKIE_MAX_AGE,
  })
  return response
}
