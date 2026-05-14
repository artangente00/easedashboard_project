/**
 * Role-Based Route Configuration
 * Defines which routes/pages are accessible to each user role
 */

import { UserRole } from './permissions'

export interface RouteConfig {
  href: string
  name: string
  roles: UserRole[]
}

/**
 * All available routes in the application
 */
export const ALL_ROUTES: RouteConfig[] = [
  { href: '/dashboard', name: 'Dashboard', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/clients', name: 'Clients', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/leads', name: 'Leads', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/projects', name: 'Projects', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/tasks', name: 'Tasks', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/support-center', name: 'Client Support', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/licensing-queue', name: 'Licensing Queue', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/mlo-licensing-orders', name: 'MLO Licensing Orders', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/company-licensing-orders', name: 'Company Licensing Orders', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/company-licensing-management', name: 'Company Licensing Management', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/service-management', name: 'Service Management', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/loan-audits', name: 'Loan Audits', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/mortgage-call-report', name: 'Mortgage Call Reports', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/state-filings', name: 'State Filings', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/training', name: 'Training', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/compliance-command-center', name: 'Compliance Command Center', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/elite-registered-agent', name: 'Elite Registered Agent', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/compliance-alerts', name: 'Compliance Alerts', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/compliance-news-feed', name: 'Compliance News Feed', roles: ['super_admin', 'admin', 'team_member', 'client_admin', 'client_viewer'] },
  { href: '/regulatory-intelligence', name: 'Regulatory Intelligence', roles: ['super_admin', 'admin', 'team_member', 'client_admin', 'client_viewer'] },
  // EASE Team Mgmt: admins + super_admins only. Team members cannot access.
  { href: '/hr-team-management', name: 'HR & Team Management', roles: ['super_admin', 'admin'] },
  // Client Revenue: super_admin only. Admin + team_member are excluded here AND
  // in Layout.tsx navigation filter. Mirror any change in both places.
  { href: '/client-revenue', name: 'Client Revenue', roles: ['super_admin'] },
  { href: '/activity-logs', name: 'Activity Logs', roles: ['super_admin'] }, // Not accessible to team_member or admin
  { href: '/forms-resources-library', name: 'Forms & Resources Library', roles: ['super_admin', 'admin', 'team_member'] },
  { href: '/partner-directory', name: 'Partner Directory', roles: ['super_admin'] }, // Not accessible to team_member or admin
  { href: '/billing', name: 'Billing', roles: ['super_admin'] }, // Not accessible to team_member or admin
  { href: '/requirements-admin', name: 'Requirements Admin', roles: ['super_admin', 'admin'] },
]

/**
 * Get routes accessible to a specific role
 */
export function getRoutesForRole(role: UserRole): RouteConfig[] {
  return ALL_ROUTES.filter(route => route.roles.includes(role))
}

/**
 * Check if a route is accessible to a specific role
 * Handles nested routes (e.g., /clients/[id] is allowed if /clients is allowed)
 */
export function canAccessRoute(role: UserRole, href: string): boolean {
  // Special case: client_admin and client_viewer can access /clients/[id] routes
  // even though /clients is not in their navigation menu
  if ((role === 'client_admin' || role === 'client_viewer') && href.startsWith('/clients/')) {
    return true
  }

  // Remove query parameters for route matching
  const hrefWithoutQuery = href.split('?')[0] ?? href

  // Check exact match first
  const exactRoute = ALL_ROUTES.find(r => r.href === hrefWithoutQuery)
  if (exactRoute) {
    return exactRoute.roles.includes(role)
  }

  // Check if this is a nested route under an allowed parent route
  // For example, /clients/123 should be allowed if /clients is allowed
  const parentRoute = ALL_ROUTES.find(r => {
    // Check if href starts with the route href followed by /
    return hrefWithoutQuery.startsWith(r.href + '/') || hrefWithoutQuery === r.href
  })

  if (parentRoute) {
    return parentRoute.roles.includes(role)
  }

  // Deny access by default for unknown routes
  return false
}

/**
 * Get all route paths for a specific role
 */
export function getRoutePathsForRole(role: UserRole): string[] {
  return getRoutesForRole(role).map(route => route.href)
}
