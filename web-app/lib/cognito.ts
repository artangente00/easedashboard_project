/**
 * AWS Cognito Authentication Configuration & Helpers
 * Replaces Clerk authentication throughout the application
 */

import { Amplify } from '@aws-amplify/core'

// Configure Amplify with Cognito settings.
// Only `@aws-amplify/core` is imported eagerly. The much heavier
// `@aws-amplify/auth` module is dynamic-imported on first use via
// _getAmplifyAuth() below — keeps it out of the root bundle for users
// who never need to call signOut / refresh tokens (e.g. anyone whose
// session is already valid via the cookie path in cognitoGetCurrentUser).
Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || 'us-east-1_Viy84suk7',
      userPoolClientId: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || '1kqcci0kp7aui928t4peb2lghg',
    },
  },
}, { ssr: true })

// Memoized lazy loader for `@aws-amplify/auth`. After the first call
// the module is cached, so subsequent calls are zero-cost.
let _amplifyAuthPromise: Promise<typeof import('@aws-amplify/auth')> | null = null
function _getAmplifyAuth() {
  if (!_amplifyAuthPromise) _amplifyAuthPromise = import('@aws-amplify/auth')
  return _amplifyAuthPromise
}

export type CognitoSignInResult = {
  success: boolean
  challengeName?: string
  error?: string
}

const COGNITO_REGION = 'us-east-1'
const COGNITO_CLIENT_ID = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || '1kqcci0kp7aui928t4peb2lghg'
const COGNITO_ENDPOINT = `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/`

/**
 * Sign in with email and password — uses Cognito REST API directly.
 * Bypasses Amplify's configuration state to avoid "UserPool not configured" errors
 * in Next.js App Router SSR/hydration edge cases.
 */
export async function cognitoSignIn(email: string, password: string, rememberMe: boolean = false): Promise<CognitoSignInResult> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 15000)

  try {
    const res = await fetch(COGNITO_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-amz-json-1.1',
        'X-Amz-Target': 'AWSCognitoIdentityProviderService.InitiateAuth',
      },
      body: JSON.stringify({
        AuthFlow: 'USER_PASSWORD_AUTH',
        AuthParameters: {
          USERNAME: email,
          PASSWORD: password,
        },
        ClientId: COGNITO_CLIENT_ID,
      }),
      signal: controller.signal,
    })
    clearTimeout(timeoutId)

    const data = await res.json()

    if (!res.ok) {
      const errorCode = data.__type || data.code || ''
      const errorMsg = data.message || 'Sign in failed'

      if (errorCode === 'NotAuthorizedException') return { success: false, error: 'Incorrect email or password.' }
      if (errorCode === 'UserNotFoundException') return { success: false, error: 'No account found with that email.' }
      if (errorCode === 'UserNotConfirmedException') return { success: false, error: 'Account not confirmed. Check your email.' }
      return { success: false, error: errorMsg }
    }

    // Handle challenges (FORCE_CHANGE_PASSWORD, etc.)
    if (data.ChallengeName) {
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem('cognitoSession', data.Session || '')
        window.sessionStorage.setItem('cognitoUsername', email)
      }
      return { success: false, challengeName: data.ChallengeName, error: undefined }
    }

    // Success — store tokens in HttpOnly cookies via server route
    const tokens = data.AuthenticationResult
    if (tokens) {
      const maxAge = tokens.ExpiresIn || 3600
      // Extract sub from IdToken payload
      let sub: string | undefined
      try {
        const payload = JSON.parse(atob(tokens.IdToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
        sub = payload.sub
      } catch { /* ignore */ }

      const sessionRes = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken: tokens.IdToken,
          accessToken: tokens.AccessToken,
          refreshToken: tokens.RefreshToken,
          expiresIn: maxAge,
          sub,
          rememberMe,
        }),
      })

      if (!sessionRes.ok) {
        console.error('Failed to set session cookies:', sessionRes.status)
        return { success: false, error: 'Failed to secure session. Please try again.' }
      }
    }

    return { success: true }
  } catch (error: any) {
    clearTimeout(timeoutId)
    if (error.name === 'AbortError') {
      return { success: false, error: 'Sign in timed out. Please check your connection and try again.' }
    }
    console.error('Cognito sign in error:', error)
    return { success: false, error: error.message || 'Sign in failed' }
  }
}

/**
 * Complete a new password challenge (FORCE_CHANGE_PASSWORD) — direct REST
 */
export async function cognitoCompleteNewPassword(newPassword: string): Promise<CognitoSignInResult> {
  try {
    const session = typeof window !== 'undefined' ? window.sessionStorage.getItem('cognitoSession') : null
    const username = typeof window !== 'undefined' ? window.sessionStorage.getItem('cognitoUsername') : null

    const res = await fetch(COGNITO_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-amz-json-1.1',
        'X-Amz-Target': 'AWSCognitoIdentityProviderService.RespondToAuthChallenge',
      },
      body: JSON.stringify({
        ChallengeName: 'NEW_PASSWORD_REQUIRED',
        ChallengeResponses: {
          USERNAME: username || '',
          NEW_PASSWORD: newPassword,
        },
        ClientId: COGNITO_CLIENT_ID,
        Session: session || undefined,
      }),
    })

    const data = await res.json()
    if (!res.ok) return { success: false, error: data.message || 'Failed to set new password' }

    if (data.AuthenticationResult) {
      const tokens = data.AuthenticationResult
      const maxAge = tokens.ExpiresIn || 3600
      let sub: string | undefined
      try {
        const payload = JSON.parse(atob(tokens.IdToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
        sub = payload.sub
      } catch { /* ignore */ }

      const sessionRes = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken: tokens.IdToken,
          accessToken: tokens.AccessToken,
          refreshToken: tokens.RefreshToken,
          expiresIn: maxAge,
          sub,
          rememberMe: true,
        }),
      })

      if (!sessionRes.ok) {
        console.error('Failed to set session cookies:', sessionRes.status)
        return { success: false, error: 'Failed to secure session. Please try again.' }
      }
      return { success: true }
    }

    return { success: false, challengeName: data.ChallengeName }
  } catch (error: any) {
    console.error('Cognito complete new password error:', error)
    return { success: false, error: error.message || 'Failed to set new password' }
  }
}

/**
 * Complete TOTP MFA challenge
 */
export async function cognitoConfirmTOTP(code: string): Promise<CognitoSignInResult> {
  try {
    const { confirmSignIn } = await _getAmplifyAuth()
    const result = await confirmSignIn({ challengeResponse: code })
    if (result.isSignedIn) {
      await syncTokensToCookies()
      return { success: true }
    }
    return { success: false, challengeName: result.nextStep?.signInStep }
  } catch (error: any) {
    console.error('Cognito TOTP error:', error)
    return { success: false, error: error.message || 'Invalid code' }
  }
}

/**
 * Sign out the current user
 */
export async function cognitoSignOut(): Promise<void> {
  try {
    const { signOut: amplifySignOut } = await _getAmplifyAuth()
    await amplifySignOut()
  } catch (error) {
    console.error('Cognito sign out error:', error)
  }
  // Clear all cookies (HttpOnly via server, non-HttpOnly locally)
  try {
    await fetch('/api/auth/session', { method: 'DELETE' })
  } catch { /* best effort */ }
  // Also clear non-HttpOnly cookies in case server call fails
  document.cookie = 'cognitoSub=; path=/; max-age=0; SameSite=Lax'
  document.cookie = 'cognitoTokenExpiry=; path=/; max-age=0; SameSite=Strict'
}

/**
 * Get current authenticated user info — reads from cookie directly, no Amplify required.
 */
export async function cognitoGetCurrentUser(): Promise<{ sub: string; email: string; groups: string[]; clientId?: string } | null> {
  try {
    let idTokenStr: string | null = null

    if (typeof window !== 'undefined') {
      // Try Amplify session first (works if Amplify has cached tokens)
      try {
        const { fetchAuthSession } = await _getAmplifyAuth()
        const session = await fetchAuthSession({ forceRefresh: false })
        idTokenStr = session.tokens?.idToken?.toString() || null
      } catch { /* Amplify not available */ }

      // If Amplify failed, use /api/auth/me (reads HttpOnly cookie server-side)
      if (!idTokenStr) {
        try {
          const res = await fetch('/api/auth/me')
          if (res.ok) {
            const data = await res.json()
            return {
              sub: data.sub,
              email: data.email || '',
              groups: data.groups || [],
              clientId: data.clientId || undefined,
            }
          }
        } catch { /* /api/auth/me failed */ }
      }
    }

    if (!idTokenStr) return null

    const payload = decodeJwtPayload(idTokenStr)
    if (!payload) return null

    const groups = (payload['cognito:groups'] as string[]) || []
    const email = (payload['email'] as string) || ''
    const sub = payload['sub'] as string
    const clientId = (payload['custom:client_id'] as string) || undefined

    return { sub, email, groups, clientId }
  } catch {
    return null
  }
}

/**
 * Get the current session's ID token string
 */
export async function cognitoGetIdToken(): Promise<string | null> {
  try {
    const { fetchAuthSession } = await _getAmplifyAuth()
    const session = await fetchAuthSession({ forceRefresh: false })
    return session.tokens?.idToken?.toString() || null
  } catch {
    return null
  }
}

/**
 * Get the current session (with automatic refresh)
 */
export async function cognitoGetSession() {
  try {
    const { fetchAuthSession } = await _getAmplifyAuth()
    const session = await fetchAuthSession({ forceRefresh: false })
    return session
  } catch {
    return null
  }
}

/**
 * Sync Cognito tokens to cookies for server-side access (middleware, API routes)
 */
export async function syncTokensToCookies(): Promise<void> {
  try {
    const { fetchAuthSession } = await _getAmplifyAuth()
    const session = await fetchAuthSession({ forceRefresh: false })
    const idToken = session.tokens?.idToken
    const accessToken = session.tokens?.accessToken

    if (idToken) {
      const maxAge = 3600 // 1 hour
      const sub = idToken.payload?.['sub'] as string | undefined

      // Set HttpOnly cookies via server route
      await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken: idToken.toString(),
          accessToken: accessToken?.toString() || '',
          expiresIn: maxAge,
          sub,
        }),
      })
    }
  } catch (error) {
    console.error('Error syncing tokens to cookies:', error)
  }
}

/**
 * Decode a JWT token payload (without verification - for client-side use)
 */
export function decodeJwtPayload(token: string): Record<string, any> | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const payload = JSON.parse(atob(parts[1]!.replace(/-/g, '+').replace(/_/g, '/')))
    return payload
  } catch {
    return null
  }
}

/**
 * Server-side: Extract user ID (sub) from the Cognito ID token cookie
 * Used in API routes and server components
 */
export function getUserIdFromCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null

  // Try cognitoSub cookie first (fastest)
  const subMatch = cookieHeader.match(/cognitoSub=([^;]+)/)
  if (subMatch?.[1]) return subMatch[1]

  // Fall back to decoding the ID token
  const tokenMatch = cookieHeader.match(/cognitoIdToken=([^;]+)/)
  if (!tokenMatch?.[1]) return null

  const payload = decodeJwtPayload(tokenMatch[1])
  if (!payload) return null

  // Check expiration
  if (payload.exp && payload.exp * 1000 < Date.now()) return null

  return payload.sub || null
}

/**
 * Server-side: Get user groups from the Cognito ID token cookie
 */
export function getUserGroupsFromCookie(cookieHeader: string | null): string[] {
  if (!cookieHeader) return []

  const tokenMatch = cookieHeader.match(/cognitoIdToken=([^;]+)/)
  if (!tokenMatch?.[1]) return []

  const payload = decodeJwtPayload(tokenMatch[1])
  if (!payload) return []

  return (payload['cognito:groups'] as string[]) || []
}
