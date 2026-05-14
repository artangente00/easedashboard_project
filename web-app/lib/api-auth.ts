/**
 * API Route Protection
 * Cognito JWT verification for Next.js API routes
 */

import { NextRequest, NextResponse } from 'next/server'
import * as jose from 'jose'
import type { User, UserRole } from '@/lib/permissions'

const COGNITO_REGION = process.env.COGNITO_REGION || 'us-east-1'
const COGNITO_USER_POOL_ID = process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || ''
const COGNITO_CLIENT_ID = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || ''
const JWKS_URL = `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_USER_POOL_ID}/.well-known/jwks.json`

// Cache JWKS for 1 hour
let jwksCache: jose.JWTVerifyGetKey | null = null
let jwksCacheExpiry = 0

function getJwks(): jose.JWTVerifyGetKey {
  if (jwksCache && Date.now() < jwksCacheExpiry) return jwksCache
  jwksCache = jose.createRemoteJWKSet(new URL(JWKS_URL))
  jwksCacheExpiry = Date.now() + 3600_000
  return jwksCache
}

export interface AuthUser {
  userId: string      // Cognito sub
  email: string
  groups: string[]
  isEaseTeam: boolean
  isClientAdmin: boolean
  isClientViewer: boolean
  isClientPortal: boolean   // true for either client role
  clientId?: string         // from JWT custom:client_id for client portal users
}

export async function requireAuth(request: NextRequest): Promise<AuthUser | NextResponse> {
  // Try Authorization header first, then cookie
  const authHeader = request.headers.get('authorization')
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7)
    : request.cookies.get('cognitoIdToken')?.value

  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { payload } = await jose.jwtVerify(token, getJwks(), {
      issuer: `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_USER_POOL_ID}`,
      // Audience check skipped — Cognito ID tokens set aud=client_id but
      // access tokens omit it; we verify issuer + signature which is sufficient
      // for a single-tenant pool we control.
    })

    const groups = (payload['cognito:groups'] as string[]) || []
    const isEaseTeam = groups.some(g => ['super_admin', 'admin', 'team_member'].includes(g))
    const isClientAdmin = groups.includes('client_admin')
    const isClientViewer = groups.includes('client_viewer')
    const isClientPortal = isClientAdmin || isClientViewer

    return {
      userId: payload.sub as string,
      email: (payload.email as string) || '',
      groups,
      isEaseTeam,
      isClientAdmin,
      isClientViewer,
      isClientPortal,
      clientId: payload['custom:client_id'] as string | undefined,
    }
  } catch (err) {
    console.error('JWT verification failed:', err)
    return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 })
  }
}

export function isEaseTeamMember(user: AuthUser): boolean {
  return user.isEaseTeam
}

/**
 * Require specific Cognito groups for an API route
 */
export async function requireRole(
  request: NextRequest,
  allowedRoles: string[]
): Promise<AuthUser | NextResponse> {
  const user = await requireAuth(request)
  if (user instanceof NextResponse) return user

  if (!allowedRoles.some(role => user.groups.includes(role))) {
    return NextResponse.json(
      { error: 'Forbidden: Insufficient permissions' },
      { status: 403 }
    )
  }

  return user
}

/**
 * Require EASE team membership (super_admin, admin, or team_member)
 */
export async function requireEaseTeam(request: NextRequest): Promise<AuthUser | NextResponse> {
  const user = await requireAuth(request)
  if (user instanceof NextResponse) return user
  if (!user.isEaseTeam) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  return user
}

/**
 * Require client access for an API route
 * EASE team members can access any client; others only their own
 */
export async function requireClientAccess(
  request: NextRequest,
  clientId: string
): Promise<AuthUser | NextResponse> {
  const user = await requireAuth(request)
  if (user instanceof NextResponse) return user

  if (user.isEaseTeam) return user

  if (user.clientId === clientId) return user

  return NextResponse.json(
    { error: 'Forbidden: Cannot access this client' },
    { status: 403 }
  )
}

/**
 * Check if user can edit/delete a project or task based on creator
 * Uses JWT claims — no DB lookup required
 */
export async function canEditProjectOrTask(
  request: NextRequest,
  createdById: string | null,
  ownerId?: string | null
): Promise<{ canEdit: boolean; userId: string; userRole: string } | NextResponse> {
  const user = await requireAuth(request)
  if (user instanceof NextResponse) return user

  const userRole = user.groups.includes('super_admin')
    ? 'super_admin'
    : user.groups.includes('admin')
      ? 'admin'
      : user.groups[0] || 'user'

  // Super admin / admin can edit all
  if (user.groups.includes('super_admin') || user.groups.includes('admin')) {
    return { canEdit: true, userId: user.userId, userRole }
  }

  // No creator specified — allow
  if (!createdById) {
    return { canEdit: true, userId: user.userId, userRole }
  }

  // Match by userId (Cognito sub)
  const isCreator = user.userId === createdById
  const isOwner = ownerId ? user.userId === ownerId : false

  return { canEdit: isCreator || isOwner, userId: user.userId, userRole }
}

/**
 * Convert AuthUser (from JWT claims) to the User type expected by permission helpers.
 * Derives `role` from the first matching Cognito group.
 */
export function authUserToPermissionsUser(auth: AuthUser): User {
  const roleOrder: UserRole[] = ['super_admin', 'admin', 'team_member', 'client_admin', 'client_viewer']
  const role: UserRole = (roleOrder.find(r => auth.groups.includes(r))) ?? 'client_viewer'
  return {
    id: auth.userId,
    role,
    is_ease_team: auth.isEaseTeam,
    client_id: auth.clientId ?? null,
  }
}
