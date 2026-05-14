'use client'

import { createContext, useContext, ReactNode, useEffect, useState, useCallback } from 'react'
import * as Sentry from '@sentry/nextjs'
import type { UserRole } from '@/lib/permissions'
import { canAccessClient as checkClientAccess, canDeleteClients, canAccessSuperAdminTabs } from '@/lib/permissions'
import {
  cognitoSignIn,
  cognitoSignOut,
  cognitoGetCurrentUser,
  cognitoGetIdToken,
  syncTokensToCookies,
  cognitoCompleteNewPassword,
  cognitoConfirmTOTP,
  type CognitoSignInResult,
} from '@/lib/cognito'

export type ExtendedUserRole = 'super_admin' | 'admin' | 'team_member' | 'client_admin' | 'client_viewer' | 'admin' | 'compliance_officer' | 'client'

export interface User {
  id: string
  username: string
  email: string
  firstName: string
  lastName: string
  role: ExtendedUserRole
  clientId?: string
  phone?: string
  title?: string
  department?: string
  profilePicture?: string
  isEaseTeam?: boolean
}

interface AuthContextType {
  user: User | null
  login: (username: string, password?: string) => Promise<boolean>
  logout: () => Promise<void>
  isAuthenticated: boolean
  hasAccess: (requiredRole?: ExtendedUserRole[]) => boolean
  canAccessClient: (clientId: string) => boolean
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [dbUser, setDbUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [cognitoSub, setCognitoSub] = useState<string | null>(null)

  // Inner session check logic — separated so we can wrap it with a timeout
  const checkSessionInner = async () => {
    try {
      const cognitoUser = await cognitoGetCurrentUser()
      if (!cognitoUser) {
        setDbUser(null)
        setIsLoading(false)
        return
      }

      setCognitoSub(cognitoUser.sub)

      // Sync tokens to cookies for server-side access
      await syncTokensToCookies()

      // Fetch user from database by cognito sub
      const response = await fetch(`/api/users?cognitoSub=${cognitoUser.sub}`)
      if (response.ok) {
        const users = await response.json()
        const user = users[0]

        if (user) {
          // Check if EASE user signed up without invitation
          const userEmail = user.email || cognitoUser.email || ''
          const emailLower = userEmail.toLowerCase()
          const isEaseDomain = emailLower.endsWith('@easeca.com')

          if (isEaseDomain && !user.is_ease_team && !user.client_id) {
            console.warn(`EASE user ${userEmail} signed up without invitation`)
            window.location.href = '/ease-signup-blocked'
            return
          }

          // Fallback role: if DB role is missing, default to least-privileged.
          // We DO NOT infer role from email domain — an admin must explicitly
          // assign a role. Auto-elevating @easeca.com to super_admin was a
          // privilege-escalation vector when DB writes drop a user's role.
          const isEaseEmail = emailLower.endsWith('@easeca.com') || emailLower.endsWith('@easecompliance.ai')
          const effectiveRole: ExtendedUserRole = (user.role as ExtendedUserRole) || 'client_viewer'

          // Derive isEaseTeam from authoritative DB signals only (the flag or
          // an explicit ease-team role). Email domain is NOT a trust signal.
          const easeTeamRoles: ExtendedUserRole[] = ['super_admin', 'admin', 'team_member']
          const derivedIsEaseTeam = user.is_ease_team === true || easeTeamRoles.includes(effectiveRole)

          // Debug: always log auth data so we can diagnose role issues
          console.log('[AuthContext] Loaded user:', {
            email: userEmail,
            dbRole: user.role,
            effectiveRole,
            is_ease_team: user.is_ease_team,
            derivedIsEaseTeam,
            isEaseEmail,
            client_id: user.client_id,
          })
          if (!user.role) {
            console.warn(`User ${userEmail} has no role in DB — falling back to '${effectiveRole}'`)
          }

          setDbUser({
            id: user.id,
            username: user.username || user.email?.split('@')[0] || '',
            email: user.email || cognitoUser.email || '',
            firstName: user.first_name || '',
            lastName: user.last_name || '',
            role: effectiveRole,
            clientId: user.client_id || cognitoUser.clientId,
            phone: user.phone,
            title: user.title,
            department: user.department,
            profilePicture: user.profilePicture || undefined,
            isEaseTeam: derivedIsEaseTeam,
          })
        } else {
          // User not found in database. Send EASE-domain users through the
          // signup-blocked flow (an admin must invite them). Everyone else
          // gets the least-privileged role until provisioned.
          const email = cognitoUser.email || ''
          const isEaseStaff = email.toLowerCase().endsWith('@easeca.com') || email.toLowerCase().endsWith('@easecompliance.ai')
          if (isEaseStaff) {
            console.warn(`EASE user ${email} signed in but is not provisioned in the database`)
            window.location.href = '/ease-signup-blocked'
            return
          }
          setDbUser({
            id: cognitoUser.sub,
            username: email.split('@')[0] || '',
            email,
            firstName: '',
            lastName: '',
            role: 'client_viewer',
            isEaseTeam: false,
          })
        }
      } else if (response.status === 401) {
        setDbUser(null)
      } else {
        // API error — fail closed. Do not synthesize an EASE-team identity
        // from email domain alone; previously this auto-elevated @easeca.com
        // to super_admin on any transient DB error.
        console.error(`Failed to load user role (status ${response.status}); refusing to auto-elevate`)
        setDbUser(null)
      }
    } catch (error) {
      console.error('Error checking Cognito session:', error)
      setDbUser(null)
    } finally {
      setIsLoading(false)
    }
  }

  // Check Cognito session — useCallback so login() can re-run it post sign-in
  // Wrapped with a 10-second timeout so the app never hangs indefinitely
  const checkSession = useCallback(async () => {
    try {
      await Promise.race([
        checkSessionInner(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Session check timeout')), 10000)
        ),
      ])
    } catch (error) {
      console.warn('Session check failed or timed out:', error)
      setDbUser(null)
      setIsLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Re-run checkSession on mount
  useEffect(() => {
    checkSession()
  }, [checkSession])

  // Pin Sentry events to the current user + tenant so we can pivot per-user
  // and per-tenant when errors spike. Cleared on logout.
  useEffect(() => {
    if (!dbUser) {
      Sentry.setUser(null)
      return
    }
    Sentry.setUser({ id: dbUser.id, email: dbUser.email, username: dbUser.username })
    Sentry.setTag('role', dbUser.role)
    Sentry.setTag('is_ease_team', String(!!dbUser.isEaseTeam))
    if (dbUser.clientId) Sentry.setTag('client_id', dbUser.clientId)
  }, [dbUser])

  // Fallback activity logging
  useEffect(() => {
    if (!cognitoSub || !dbUser) return

    const key = `activity_logged_login_${cognitoSub}`
    if (typeof window !== 'undefined' && window.sessionStorage.getItem(key)) return

    ;(async () => {
      try {
        await fetch('/api/activity-logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actionType: 'LOGIN',
            action: 'User login',
            description: 'User signed in',
            metadata: { source: 'client_fallback' },
          }),
        })
        window.sessionStorage.setItem(key, '1')
      } catch (e) {
        console.warn('Failed to write login activity log:', e)
      }
    })()
  }, [cognitoSub, dbUser])

  // Token refresh interval - refresh cookies every 45 minutes
  useEffect(() => {
    if (!cognitoSub) return

    const interval = setInterval(async () => {
      try {
        await syncTokensToCookies()
      } catch (e) {
        console.warn('Token refresh failed:', e)
      }
    }, 45 * 60 * 1000)

    return () => clearInterval(interval)
  }, [cognitoSub])

  const login = async (email: string, password?: string): Promise<boolean> => {
    if (!password) return false
    const result = await cognitoSignIn(email, password)
    if (result.success) {
      // Re-run full session check so dbUser is populated immediately
      await checkSession()
      return true
    }
    return false
  }

  const logout = async () => {
    try {
      // Record logout before session is destroyed
      try {
        await fetch('/api/activity-logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actionType: 'LOGOUT',
            action: 'User logout',
            description: 'User signed out',
            metadata: { source: 'client_fallback' },
          }),
        })
      } catch (e) {
        console.warn('Failed to write logout activity log:', e)
      }

      await cognitoSignOut()
      setDbUser(null)
      setCognitoSub(null)
      // Hard redirect ensures React tree re-initializes cleanly
      window.location.href = '/login'
    } catch (error) {
      console.error('Error signing out:', error)
      window.location.href = '/login'
    }
  }

  const isAuthenticated = Boolean(cognitoSub && !!dbUser)

  const hasAccess = (requiredRole?: ExtendedUserRole[]): boolean => {
    if (!dbUser) return false
    if (!requiredRole || requiredRole.length === 0) return true
    return requiredRole.includes(dbUser.role)
  }

  const canAccessClient = (clientId: string): boolean => {
    if (!dbUser) return false
    return checkClientAccess(
      {
        id: dbUser.id,
        role: dbUser.role as UserRole,
        is_ease_team: dbUser.isEaseTeam || false,
        client_id: dbUser.clientId,
      },
      clientId
    )
  }

  return (
    <AuthContext.Provider
      value={{
        user: dbUser,
        login,
        logout,
        isAuthenticated,
        hasAccess,
        canAccessClient,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
