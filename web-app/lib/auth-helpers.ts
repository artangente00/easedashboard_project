/**
 * Authentication Helpers
 * Utilities for working with Cognito authentication and user data
 */

import { headers } from 'next/headers'
import { serverApi } from './api-client'
import type { User } from './permissions'
import { getUserIdFromCookie } from './cognito'

const EASE_DOMAINS = ['easeca.com']

/**
 * Server-side: Get the Cognito user ID (sub) from cookies
 * Replacement for Clerk's auth() function
 */
export async function auth(): Promise<{ userId: string | null }> {
  try {
    const headersList = await headers()
    const cookieHeader = headersList.get('cookie')
    const userId = getUserIdFromCookie(cookieHeader)
    return { userId }
  } catch (error) {
    console.error('Error in auth():', error)
    return { userId: null }
  }
}

/**
 * Get the current authenticated user from Cognito and database
 * Returns null if not authenticated
 */
export async function getCurrentUser(): Promise<User | null> {
  try {
    const { userId } = await auth()

    if (!userId) {
      return null
    }

    const users = await serverApi.get('/users', { cognito_sub: userId })
    const dbUser = Array.isArray(users) ? users[0] : users

    if (!dbUser) {
      return null
    }

    return {
      id: dbUser.id,
      role: dbUser.role as User['role'],
      is_ease_team: dbUser.is_ease_team ?? false,
      client_id: dbUser.client_id,
      first_name: dbUser.first_name,
      last_name: dbUser.last_name,
    }
  } catch (error) {
    console.error('Error getting current user:', error)
    return null
  }
}

/**
 * Get user permissions based on their role
 */
export async function getUserPermissions(userId: string) {
  try {
    const users = await serverApi.get('/users', { cognito_sub: userId })
    const user = Array.isArray(users) ? users[0] : users

    if (!user) {
      return null
    }

    return {
      role: user.role,
      isEaseTeam: user.is_ease_team ?? false,
      clientId: user.client_id,
    }
  } catch (error) {
    console.error('Error getting user permissions:', error)
    return null
  }
}

/**
 * Check if an error is a database connection error
 */
function isDatabaseConnectionError(error: any): boolean {
  if (!error) return false

  const errorMessage = error.message || String(error)
  const errorCode = error.code || ''

  return (
    errorMessage.includes("Can't reach database server") ||
    errorMessage.includes('Connection refused') ||
    errorMessage.includes('ECONNREFUSED') ||
    errorMessage.includes('ETIMEDOUT') ||
    errorMessage.includes('ENOTFOUND') ||
    errorCode === 'P1001' ||
    errorCode === 'P1017' ||
    errorCode === 'P2002'
  )
}

/**
 * Validate if a user can access a specific client
 */
export async function validateClientAccess(userId: string, clientId: string): Promise<boolean> {
  try {
    const user = await ensureUserExists(userId)

    if (!user) {
      console.error(`Could not ensure user exists for user_id: ${userId}`)
      return false
    }

    if (user.is_ease_team === true) {
      return true
    }

    const hasAccess = user.client_id === clientId
    if (!hasAccess) {
      console.error(`Access denied: user client_id (${user.client_id}) does not match requested client (${clientId}), is_ease_team: ${user.is_ease_team}`)
    }
    return hasAccess
  } catch (error: any) {
    if (isDatabaseConnectionError(error)) {
      throw error
    }
    console.error('Error validating client access:', error)
    return false
  }
}

/**
 * Check if a user is an EASE team member
 */
export async function isEaseTeamMember(userId: string): Promise<boolean> {
  try {
    const user = await ensureUserExists(userId)
    return user?.is_ease_team ?? false
  } catch (error) {
    console.error('Error checking EASE team membership:', error)
    return false
  }
}

/**
 * Ensure user exists in database
 * Returns null if user doesn't exist
 */
export async function ensureUserExists(cognitoUserId: string): Promise<{ is_ease_team: boolean; client_id: string | null } | null> {
  try {
    const users = await serverApi.get('/users', { cognito_sub: cognitoUserId })
    const user = Array.isArray(users) ? users[0] : users

    if (user) {
      return {
        is_ease_team: user.is_ease_team ?? false,
        client_id: user.client_id,
      }
    }

    console.log(`User ${cognitoUserId} not found in database`)
    return null
  } catch (error: any) {
    if (isDatabaseConnectionError(error)) {
      throw error
    }
    console.error('Error ensuring user exists:', error)
    return null
  }
}
