import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import * as jose from 'jose'

// ── Config ───────────────────────────────────────────────────────────
const COGNITO_REGION      = process.env.COGNITO_REGION || 'us-east-1'
const COGNITO_USER_POOL_ID = process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || 'us-east-1_Viy84suk7'
const COGNITO_CLIENT_ID    = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || '1kqcci0kp7aui928t4peb2lghg'
const JWKS_URL = `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_USER_POOL_ID}/.well-known/jwks.json`
const ISSUER   = `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_USER_POOL_ID}`

// ── Public routes (no auth required) ────────────────────────────────
const PUBLIC_PATHS = [
  '/login', '/sign-up', '/accept-invitation',
  '/api/auth', '/api/webhooks', '/api/health', '/api/debug',
  '/api/microsoft/callback',
  // Invitation acceptance is gated by the unguessable token itself.
  // validate/<token> and accept are called from /accept-invitation by a
  // user who isn't logged in yet. Admin routes (/api/invitations,
  // /api/invitations/<token>) stay auth-gated.
  '/api/invitations/validate', '/api/invitations/accept',
  '/health', '/favicon.ico', '/favicon.png',
  '/_next', '/logo', '/login-background',
]

function isPublicRoute(pathname: string): boolean {
  if (pathname === '/') return true
  return PUBLIC_PATHS.some((p) => pathname.startsWith(p))
}

// ── CSRF Origin allow-list ──────────────────────────────────────────
// Defense-in-depth on top of cookie SameSite=lax. lax blocks classic
// form-submit CSRF but permits same-site iframe + top-level navigation
// tricks. By rejecting non-GET API requests whose Origin isn't on this
// list, we shut the residual CSRF surface (audit F-207 / 2026-05-06 #9).
//
// Webhooks (/api/webhooks/**) and OAuth callbacks (/api/microsoft/callback)
// bypass via PUBLIC_PATHS — those are POSTed by Stripe / Microsoft, not
// by browser tabs, and have their own signature verification.
const ALLOWED_ORIGINS = new Set([
  'https://easecompliance.ai',
  'https://staging.easecompliance.ai',
])
// Allow any localhost port for `next dev`; nothing else.
const LOCALHOST_PATTERN = /^https?:\/\/localhost(?::\d+)?$/

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false
  if (ALLOWED_ORIGINS.has(origin)) return true
  if (LOCALHOST_PATTERN.test(origin)) return true
  return false
}

const STATE_CHANGE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

// ── JWKS — cached via jose's built-in caching ───────────────────────
// jose.createRemoteJWKSet caches internally and handles rotation.
// We create it once at module load (edge runtime keeps the module alive).
let _jwks: ReturnType<typeof jose.createRemoteJWKSet> | null = null
function getJwks() {
  if (!_jwks) _jwks = jose.createRemoteJWKSet(new URL(JWKS_URL))
  return _jwks
}

// ── Middleware ───────────────────────────────────────────────────────
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (isPublicRoute(pathname)) return NextResponse.next()

  // Allow static files (non-API)
  if (pathname.includes('.') && !pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  // ── CSRF defense — non-GET API requests must come from an allow-listed
  // origin (audit F-207). Webhooks + OAuth callbacks are in PUBLIC_PATHS
  // and exit above. The check happens BEFORE JWT verification so an
  // attacker's CSRF probe can't even fingerprint token validity.
  if (
    pathname.startsWith('/api/') &&
    STATE_CHANGE_METHODS.has(request.method)
  ) {
    const origin = request.headers.get('origin')
    if (!isAllowedOrigin(origin)) {
      return NextResponse.json(
        { error: 'Origin not allowed' },
        { status: 403 }
      )
    }
  }

  // Extract token: Authorization header OR cookie
  const authHeader = request.headers.get('authorization')
  const idToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7)
    : request.cookies.get('cognitoIdToken')?.value

  if (!idToken) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', request.url))
  }

  try {
    // ── VERIFIED signature, issuer, audience, expiry ─────────────
    const { payload } = await jose.jwtVerify(idToken, getJwks(), {
      issuer:   ISSUER,
      audience: COGNITO_CLIENT_ID,
    })

    // Token valid — forward with user context headers for downstream use
    const response = NextResponse.next()
    response.headers.set('x-user-sub',    payload.sub ?? '')
    response.headers.set('x-user-email',  (payload.email as string) ?? '')
    response.headers.set('x-user-groups', JSON.stringify(payload['cognito:groups'] ?? []))

    // ── No-cache for API responses ─────────────────────────────────
    // Every /api/* route returns data the user just interacted with
    // (contacts they added, complaints they submitted, etc). The browser
    // serving a stale cached list after a POST is the single biggest
    // source of "I added this and it's not showing up" confusion.
    // Forcing no-store here means every fetch re-hits the server and
    // always reflects the latest database state.
    if (pathname.startsWith('/api/')) {
      response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
      response.headers.set('Pragma', 'no-cache')
    }

    // Security headers
    response.headers.set('Content-Security-Policy', [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://cognito-idp.us-east-1.amazonaws.com https://easecompliance.ai https://cdn.jsdelivr.net https://api.mapbox.com https://events.mapbox.com https://*.tiles.mapbox.com https://raw.githubusercontent.com",
      "worker-src 'self' blob:",
      "child-src 'self' blob:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
    ].join('; '))
    response.headers.set('X-Content-Type-Options', 'nosniff')
    response.headers.set('X-Frame-Options', 'DENY')
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')

    return response

  } catch (err: any) {
    // Token invalid or expired
    const isExpiry = err?.code === 'ERR_JWT_EXPIRED'
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: isExpiry ? 'Token expired' : 'Invalid token' },
        { status: 401 }
      )
    }
    const loginUrl = new URL('/login', request.url)
    if (isExpiry) loginUrl.searchParams.set('reason', 'expired')
    return NextResponse.redirect(loginUrl)
  }
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
