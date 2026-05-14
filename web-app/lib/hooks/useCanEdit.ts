/**
 * Hook to check if the current user can edit client data
 * Returns true for all roles except client_viewer
 */
import { useAuth } from '@/context/AuthContext'
import { canEditClientData, type UserRole } from '@/lib/permissions'

export function useCanEdit(): boolean {
  const { user } = useAuth()
  
  if (!user) {
    return false
  }
  
  // Convert ExtendedUserRole to UserRole for permission check
  // Map 'client' and 'compliance_officer' to appropriate roles or treat as non-editable
  const validUserRoles: UserRole[] = ['super_admin', 'admin', 'team_member', 'client_admin', 'client_viewer']
  const userRole = validUserRoles.includes(user.role as UserRole) ? (user.role as UserRole) : 'client_viewer'
  
  // Create a compatible user object for permission check
  const permissionUser = {
    id: user.id,
    role: userRole,
    is_ease_team: user.isEaseTeam,
    client_id: user.clientId,
  }
  
  return canEditClientData(permissionUser)
}
