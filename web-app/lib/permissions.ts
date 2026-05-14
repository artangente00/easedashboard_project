/**
 * Permission System for Role-Based Access Control
 * Defines permissions for all user roles in the system
 */

export type UserRole = 'super_admin' | 'admin' | 'team_member' | 'client_admin' | 'client_viewer'

export interface User {
  id: string
  role: UserRole
  is_ease_team?: boolean
  client_id?: string | null
  first_name?: string | null
  last_name?: string | null
}

export interface RolePermissions {
  canDeleteClients: boolean
  canAccessSuperAdminTabs: boolean
  canEditClientData: boolean
  canViewClientData: boolean
  canManageUsers: boolean
  canManageOrganizations: boolean
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  super_admin: {
    canDeleteClients: true,
    canAccessSuperAdminTabs: true,
    canEditClientData: true,
    canViewClientData: true,
    canManageUsers: true,
    canManageOrganizations: true,
  },
  admin: {
    canDeleteClients: true,
    canAccessSuperAdminTabs: false,
    canEditClientData: true,
    canViewClientData: true,
    canManageUsers: true,
    canManageOrganizations: true,
  },
  team_member: {
    canDeleteClients: false,
    canAccessSuperAdminTabs: false,
    canEditClientData: true,
    canViewClientData: true,
    canManageUsers: false,
    canManageOrganizations: false,
  },
  client_admin: {
    canDeleteClients: false,
    canAccessSuperAdminTabs: false,
    canEditClientData: true,
    canViewClientData: true,
    canManageUsers: false, // But can manage users in their org
    canManageOrganizations: false,
  },
  client_viewer: {
    canDeleteClients: false,
    canAccessSuperAdminTabs: false,
    canEditClientData: false,
    canViewClientData: true,
    canManageUsers: false,
    canManageOrganizations: false,
  },
}

/**
 * Check if user has a specific permission
 */
export function hasPermission(user: User, permission: keyof RolePermissions): boolean {
  const permissions = ROLE_PERMISSIONS[user.role]
  return permissions[permission] ?? false
}

/**
 * Check if user can access a specific client
 */
export function canAccessClient(user: User, clientId: string): boolean {
  // EASE team members can access all clients
  if (user.is_ease_team) {
    return true
  }
  
  // Client users can only access their own client
  return user.client_id === clientId
}

/**
 * Check if user can delete clients
 */
export function canDeleteClients(user: User): boolean {
  return hasPermission(user, 'canDeleteClients')
}

/**
 * Check if user can access super admin tabs
 */
export function canAccessSuperAdminTabs(user: User): boolean {
  return hasPermission(user, 'canAccessSuperAdminTabs')
}

/**
 * Check if user can edit client data
 */
export function canEditClientData(user: User): boolean {
  return hasPermission(user, 'canEditClientData')
}

/**
 * Check if user can view client data
 */
export function canViewClientData(user: User): boolean {
  return hasPermission(user, 'canViewClientData')
}



