'use client'

import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  LayoutDashboard,
  Settings,
  UserPlus,
  User,
  Users,
  Search,
  Filter,
  MoreVertical,
  LogOut,
  UserCheck,
  FolderOpen,
  CheckSquare,
  Shield,
  Bell,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  FileText,
  Building2,
  ClipboardCheck,
  ClipboardList,
  UserCog,
  Library,
  FileBarChart,
  MessageSquare,
  Newspaper,
  Archive,
  Package,
  Folder,
  StickyNote,
  Activity,
  Key,
  CreditCard,
  Network,
  Mail,
  BarChart3,
  DollarSign,
  MapPin,
  GraduationCap,
  GanttChartSquare,
  Map,
  Wrench,
} from 'lucide-react'
import Logo from './Logo'
import LogoIcon from './LogoIcon'
import Avatar from './Avatar'
import NotificationBell from './NotificationBell'
import { useAuth } from '@/context/AuthContext'
import { useClients } from '@/context/ClientContext'
import { getRoutesForRole, canAccessRoute } from '@/lib/role-routes'
import type { UserRole } from '@/lib/permissions'
import SidebarNavigation from './SidebarNavigation'
import { QuickTaskModal, useQuickTaskModal } from './tasks/QuickTaskModal'

interface LayoutProps {
  children: React.ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const pathname = usePathname()
  const router = useRouter()
  
  // Quick Task Modal (Cmd+K)
  const quickTask = useQuickTaskModal()

  // Sidebar collapsed state seeds to false (expanded) so SSR and first
  // client paint match — the localStorage value is applied via
  // useLayoutEffect below, synchronously before browser paint, so the
  // user never sees the expanded → collapsed flash. Reading localStorage
  // in the useState initializer was the root cause of React #418/#423
  // mismatches across every authenticated page (sidebar nav items
  // multiplied the mismatch by ~8).
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false)
  const [isNavigating, setIsNavigating] = useState(false)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [showClientSelector, setShowClientSelector] = useState(false)
  const [clientSearchQuery, setClientSearchQuery] = useState('')
  const isNavigatingRef = useRef(false)

  const collapsedStateRef = useRef(false)
  const sidebarRef = useRef<HTMLElement>(null)

  // Read the saved sidebar state and apply it synchronously after the
  // first paint matches the server-rendered HTML. useLayoutEffect runs
  // before the browser paints, so the user sees the saved state from
  // the first frame they perceive — no visual flash.
  useLayoutEffect(() => {
    try {
      const saved = window.localStorage.getItem('sidebarCollapsed')
      if (saved === 'true') {
        setIsCollapsed(true)
        collapsedStateRef.current = true
      }
    } catch {
      /* localStorage may be disabled — fall back to expanded default */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Enforce collapsed state when pathname changes or when collapsed
  useEffect(() => {
    if (isCollapsed) {
      collapsedStateRef.current = true
      if (typeof window !== 'undefined') {
        localStorage.setItem('sidebarCollapsed', 'true')
      }
    }
  }, [pathname, isCollapsed])

  // Use layout effect to directly manipulate DOM before paint to prevent any visual expansion
  useLayoutEffect(() => {
    const element = sidebarRef.current
    if (!element) return

    const actuallyCollapsed = collapsedStateRef.current || isCollapsed
    if (actuallyCollapsed) {
      // Simple, efficient width locking for collapsed state
      element.classList.remove('transition-all', 'duration-150')
      element.classList.add('sidebar-no-transition', 'sidebar-locked-width')
      element.style.width = '56px'
      element.style.minWidth = '56px'
      element.style.maxWidth = '56px'
      element.style.transition = 'none'
    } else {
      // When expanded, set explicit width and allow transitions
      element.classList.remove('sidebar-no-transition', 'sidebar-locked-width')
      element.style.width = '260px'
      element.style.minWidth = '260px'
      element.style.maxWidth = '260px'
      element.style.transition = 'all 0.15s'
    }
  }, [isCollapsed, pathname])

  // Ensure collapsed state is maintained during navigation
  useEffect(() => {
    if (isNavigatingRef.current && collapsedStateRef.current) {
      // Force collapsed state to be maintained
      setIsCollapsed(true)
      setIsNavigating(true)
      // Reset navigation flag after navigation completes (longer delay to prevent expansion)
      const timer = setTimeout(() => {
        isNavigatingRef.current = false
        setIsNavigating(false)
      }, 500) // Increased delay to ensure navigation completes
      return () => clearTimeout(timer)
    }
  }, [pathname])

  // Save sidebar state to localStorage
  const toggleSidebar = () => {
    // Don't toggle if we're navigating (prevents expansion during navigation)
    if (isNavigatingRef.current && collapsedStateRef.current) {
      return
    }
    const newState = !isCollapsed
    setIsCollapsed(newState)
    collapsedStateRef.current = newState
    if (typeof window !== 'undefined') {
      localStorage.setItem('sidebarCollapsed', String(newState))
    }
  }
  
  // Safely get auth context with error handling
  let user = null
  let logout = () => {}
  let authIsLoading = true
  try {
    const auth = useAuth()
    user = auth.user
    authIsLoading = auth.isLoading
    logout = auth.logout || (() => {})
  } catch (err) {
    console.warn('AuthContext not available in Layout:', err)
    // Fail closed: no localStorage fallback. The previous fallback let
    // anyone with DevTools spoof a role by writing to localStorage.user,
    // which the sidebar would honor (UI-only leak — backend is locked
    // by Cognito JWT). Stay unauthenticated until AuthContext recovers.
  }
  
  // Get client context for client users and EASE team client selector
  let currentClient = null
  let allClients: Array<{ id: string; name: string }> = []
  try {
    const { useClients } = require('@/context/ClientContext')
    const clientContext = useClients()
    if (user?.clientId) {
      currentClient = clientContext.getClient(user.clientId)
    }
    if (clientContext.clients) {
      allClients = clientContext.clients
    }
  } catch (err) {
    // ClientContext might not be available, that's okay
  }

  // Map route hrefs to icons
  const routeIconMap: Record<string, any> = {
    '/dashboard': LayoutDashboard,
    '/clients': User,
    '/leads': UserCheck,
    '/projects': FolderOpen,
    '/tasks': CheckSquare,
    '/support-center': MessageSquare,
    '/mlo-licensing-orders': FileText,
    '/company-licensing-orders': Building2,
    '/licensing-queue': ClipboardList,
    '/loan-audits': ClipboardCheck,
    '/mortgage-call-report': FileBarChart,
    '/state-filings': MapPin,
    '/elite-registered-agent': Shield,
    '/client-compliance-alerts': Bell,
    '/compliance-alerts': Bell,
    '/compliance-news-feed': Newspaper,
    '/regulatory-intelligence': Archive,
    '/hr-team-management': UserCog,
    '/client-revenue': DollarSign,
    '/activity-logs': Activity,
    '/forms-resources-library': Library,
    '/partner-directory': Network,
    '/billing': DollarSign,
    '/training': GraduationCap,
    '/requirements-admin': Wrench,
  }

  // Get user role and filter navigation based on role
  const userRole = user?.role as UserRole | undefined
  const allowedRoutes = userRole ? getRoutesForRole(userRole) : []
  
  // Function to get role display label
  const getRoleLabel = (role: string | undefined): string => {
    if (!role) return 'User'
    
    const roleMap: Record<string, string> = {
      'super_admin': 'Super Admin',
      'admin': 'Administrator',
      'team_member': 'Team Member',
      'compliance_officer': 'Compliance Officer',
      'client_admin': 'Client Administrator',
      'client_viewer': 'Client Viewer',
      'client': 'Client User'
    }
    
    return roleMap[role] || 'User'
  }
  
  // Function to get role color classes for badge background
  const getRoleColor = (role: string | undefined): string => {
    if (!role) return 'bg-gray-100 text-gray-800'
    
    const colorMap: Record<string, string> = {
      'super_admin': 'bg-red-100 text-red-800 border border-red-200',
      'admin': 'bg-purple-100 text-purple-800 border border-purple-200',
      'team_member': 'bg-blue-100 text-blue-800 border border-blue-200',
      'compliance_officer': 'bg-orange-100 text-orange-800 border border-orange-200',
      'client_admin': 'bg-green-100 text-green-800 border border-green-200',
      'client_viewer': 'bg-gray-100 text-gray-800 border border-gray-200',
      'client': 'bg-slate-100 text-slate-800 border border-slate-200'
    }
    
    return colorMap[role] || 'bg-gray-100 text-gray-800 border border-gray-200'
  }
  
  // Treat any non-EASE user with a clientId as a "client-linked user" for routing purposes.
  // This guarantees /dashboard won't be a landing page for client users.
  const isClientLinkedUser = Boolean(user?.clientId && user?.isEaseTeam !== true)
  
  // Explicitly check for client_admin or client_viewer roles to ensure they get the same navigation
  const isClientRole = userRole === 'client_admin' || userRole === 'client_viewer'

  // Client profile tabs for client_admin and client_viewer
  // Show only scoped tabs — hide internal EASE tools, other clients, etc.
  const clientProfileTabs =
    (isClientLinkedUser || isClientRole) ? [
    { id: 'dashboard', name: 'Compliance Dashboard', icon: BarChart3 },
    { id: 'licensing', name: 'Licensing', icon: FileText },
    { id: 'tasks', name: 'Tasks', icon: CheckSquare },
    { id: 'tickets', name: 'Support / Tickets', icon: Mail },
    { id: 'documents', name: 'Documents', icon: Folder },
    { id: 'forms-resources', name: 'Forms & Resources', icon: Library },
    ] : []
  
  // Define the full navigation menu (same for super_admin and admin, but admin excludes Growth)
  const fullNavigationMenu = [
    // Home
    {
      name: 'Home',
      href: '/dashboard',
      icon: LayoutDashboard,
      groupLabel: 'OVERVIEW',
    },
    // Clients
    {
      name: 'Clients',
      href: '/clients',
      icon: User,
    },
    // Client Support
    {
      name: 'Client Support',
      href: '/support-center',
      icon: MessageSquare,
    },
    // Projects & Tasks (with children)
    {
      name: 'Projects & Tasks',
      icon: FolderOpen,
      groupLabel: 'OPERATIONS',
      children: [
        {
          name: 'Projects',
          href: '/projects',
          icon: FolderOpen,
        },
        {
          name: 'Tasks',
          href: '/tasks',
          icon: CheckSquare,
        },
        {
          name: 'Timeline',
          href: '/timeline',
          icon: GanttChartSquare,
        },
      ],
    },
    // Licensing Queue (MLO + Company orders unified)
    {
      name: 'Licensing Queue',
      href: '/licensing-queue',
      icon: ClipboardList,
    },
    // Loan Audits
    {
      name: 'Loan Audits',
      href: '/loan-audits',
      icon: ClipboardCheck,
    },
    // Mortgage Call Reports
    {
      name: 'Mortgage Call Reports',
      href: '/mortgage-call-report',
      icon: FileBarChart,
    },
    // State Filings
    {
      name: 'State Filings',
      href: '/state-filings',
      icon: MapPin,
    },
    // Training
    {
      name: 'Training',
      href: '/training',
      icon: GraduationCap,
      groupLabel: 'COMPLIANCE',
    },
    // Policies now lives under Client Profile → Policies tab (per-client CMS index).
    // Removed the global /policies shortcut — it was a redundant client-picker.
    // Company Licensing Management
    {
      name: 'Command Center',
      href: '/compliance-command-center',
      icon: Building2,
    },
    // Elite Registered Agent (with children)
    {
      name: 'Elite Registered Agent',
      icon: Shield,
      children: [
        {
          name: 'Filing Services Queue',
          href: '/elite-registered-agent?tab=filing-services',
          icon: FileText,
        },
        {
          name: 'Billing',
          href: '/elite-registered-agent?tab=billing',
          icon: DollarSign,
        },
      ],
    },
    // Compliance Intelligence (with children)
    {
      name: 'Compliance Intelligence',
      icon: Archive,
      children: [
        {
          name: 'Compliance News Feed',
          href: '/compliance-news-feed',
          icon: Newspaper,
        },
        {
          name: 'Regulatory Intelligence',
          href: '/regulatory-intelligence',
          icon: Archive,
        },
        {
          name: 'License Explorer',
          href: '/license-explorer',
          icon: Map,
        },
        {
          name: 'Partner Directory',
          href: '/partner-directory',
          icon: Network,
        },
      ],
    },
    // Growth (with children) - Only for super_admin
    {
      name: 'Growth',
      icon: BarChart3,
      children: [
        {
          name: 'Leads',
          href: '/leads',
          icon: UserCheck,
        },
        {
          name: 'Client Revenue',
          href: '/client-revenue',
          icon: DollarSign,
        },
      ],
    },
    // Client Compliance Alerts
    {
      name: 'Compliance Alerts',
      href: '/compliance-alerts',
      icon: Bell,
    },
    // Forms & Resources Library
    {
      name: 'Forms & Resources',
      href: '/forms-resources-library',
      icon: Library,
    },
    // EASE Team Management
    {
      name: 'EASE Team Mgmt',
      href: '/hr-team-management',
      icon: UserCog,
    },
    // User Management
    {
      name: 'User Management',
      href: '/users',
      icon: Users,
    },
    // Requirements Admin (config tables for licensing engine)
    {
      name: 'Requirements Admin',
      href: '/requirements-admin',
      icon: Wrench,
    },
    // Activity Logs
    {
      name: 'Activity Logs',
      href: '/activity-logs',
      icon: Activity,
    },
  ]

  // Build navigation items with icons, filtered by role
  // For client admins/viewers, use client profile tabs + additional routes
  // IMPORTANT: default to fullNavigationMenu when user/role not yet loaded to prevent blank nav
  // Role-based nav visibility matrix
  // (keep in sync with infra/INFRA_SUMMARY.md §role-matrix if it exists):
  //  super_admin  — full menu
  //  admin        — everything except Client Revenue (child of Growth)
  //  team_member  — everything except Client Revenue AND EASE Team Mgmt
  const stripClientRevenue = (items: typeof fullNavigationMenu) =>
    items.map(item => {
      if (item.name === 'Growth' && 'children' in item && item.children) {
        return {
          ...item,
          children: item.children.filter(
            (child: any) => child.name !== 'Client Revenue'
          ),
        }
      }
      return item
    })

  const finalNavigation = clientProfileTabs.length > 0
    ? [
        ...clientProfileTabs.map(tab => ({
          name: tab.name,
          href: `/clients/${user?.clientId}?tab=${tab.id}`,
          icon: tab.icon,
        })),
      ]
    : !userRole
    // Role still loading — render empty nav rather than flash the full
    // super_admin menu. The role-protection useEffect below redirects
    // unauthorized users; until role resolves, empty is the safe default.
    ? []
    : userRole === 'super_admin'
    ? fullNavigationMenu
    : userRole === 'admin'
    ? stripClientRevenue(fullNavigationMenu)
    : userRole === 'team_member'
    ? stripClientRevenue(
        fullNavigationMenu.filter(item => item.name !== 'EASE Team Mgmt')
      )
    // Non-EASE-staff roles (compliance_officer, client, future custom
    // roles): drive strictly from role-routes.ts. Previously fell back to
    // fullNavigationMenu when allowedRoutes was empty, which leaked the
    // entire super_admin menu (incl. /requirements-admin, /activity-logs,
    // /client-revenue) to compliance_officer and client roles since
    // role-routes.ts has no entries for them.
    : allowedRoutes
        .map(route => ({
          name: route.name,
          href: route.href,
          icon: routeIconMap[route.href] || LayoutDashboard,
        }))

  // Route protection: redirect if user doesn't have access to current route
  useEffect(() => {
    if (!user || !userRole || !pathname) return
    
    // Skip protection for public routes
    const publicRoutes = ['/', '/login', '/sign-up', '/settings']
    if (publicRoutes.some(route => pathname.startsWith(route))) {
      return
    }

    // Check if user can access current route
    if (!canAccessRoute(userRole, pathname)) {
      // Redirect based on user role
      // Client users go to their client dashboard, others go to /dashboard
      if ((isClientLinkedUser || isClientRole) && user?.clientId) {
        router.replace(`/clients/${user.clientId}`)
      } else {
        router.replace('/dashboard')
      }
    }
  }, [user, userRole, pathname, router, isClientLinkedUser, isClientRole])

  const homeHref =
    (isClientLinkedUser || isClientRole)
      ? user?.clientId
        ? `/clients/${user.clientId}`
        : '/continue'
      : '/dashboard'

  // Determine sidebar width - use ref value to avoid state timing issues
  // Always check ref first to ensure we have the most up-to-date collapsed state
  const actuallyCollapsed = collapsedStateRef.current || isCollapsed
  const sidebarWidth = actuallyCollapsed ? 64 : 250
  const sidebarClasses = actuallyCollapsed
    ? 'flex flex-col h-full overflow-hidden z-10 sidebar-no-transition sidebar-locked-width'
    : 'flex flex-col h-full overflow-hidden z-10 transition-all duration-150'

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#FAFBFC' }}>
      {/* Left Sidebar */}
      <aside
        ref={sidebarRef}
        className={sidebarClasses}
        style={{
          backgroundColor: '#FFFFFF',
          borderRight: '1px solid #E2E8F0',
          width: `${sidebarWidth}px`,
          minWidth: `${sidebarWidth}px`,
          maxWidth: `${sidebarWidth}px`,
          flexShrink: 0,
          flexGrow: 0,
          transition: actuallyCollapsed ? 'none' : 'all 0.15s',
        } as React.CSSProperties}
        data-collapsed={actuallyCollapsed ? 'true' : 'false'}
      >
        {/* Logo & Toggle Button */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          flexShrink: 0,
          position: 'relative',
          padding: isCollapsed ? '12px 0' : '0 12px',
          justifyContent: isCollapsed ? 'center' : 'space-between',
          minHeight: '48px',
        }}>
          {isCollapsed ? (
            /* Collapsed: just the expand button centered — logo doesn't fit in 64px */
            <button
              onClick={toggleSidebar}
              style={{
                width: 32, height: 32, borderRadius: 8,
                border: '1px solid #E5E7EB', background: '#F9FAFB',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', color: '#6B7280', transition: 'all 0.15s',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#EFF6FF'; (e.currentTarget as HTMLElement).style.color = '#035F9E'; (e.currentTarget as HTMLElement).style.borderColor = '#BFDBFE' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#F9FAFB'; (e.currentTarget as HTMLElement).style.color = '#6B7280'; (e.currentTarget as HTMLElement).style.borderColor = '#E5E7EB' }}
              title="Expand sidebar"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <>
              {/* Expanded: logo centered, collapse button absolute right */}
              <Link
                href={homeHref}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', textDecoration: 'none', padding: '20px 0' }}
                onMouseEnter={e => (e.currentTarget.style.opacity = '0.8')}
                onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
              >
                <Logo size="xl" />
              </Link>
              <button
                onClick={toggleSidebar}
                style={{
                  position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                  width: 24, height: 24, borderRadius: 6, flexShrink: 0,
                  border: '1px solid #E5E7EB', background: '#F9FAFB',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', color: '#9CA3AF', transition: 'all 0.15s',
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#EFF6FF'; (e.currentTarget as HTMLElement).style.color = '#035F9E'; (e.currentTarget as HTMLElement).style.borderColor = '#BFDBFE' }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#F9FAFB'; (e.currentTarget as HTMLElement).style.color = '#9CA3AF'; (e.currentTarget as HTMLElement).style.borderColor = '#E5E7EB' }}
                title="Collapse sidebar"
              >
                <ChevronLeft className="w-3 h-3" />
              </button>
            </>
          )}
        </div>

        {/* Client Portal indicator for client users */}
        {(isClientLinkedUser || isClientRole) && !isCollapsed && (
          <div style={{ padding: '8px 10px 2px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '5px 10px', borderRadius: '6px', background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
              <Shield className="w-3 h-3 flex-shrink-0" style={{ color: '#035F9E' }} />
              <span style={{ fontSize: '10px', fontWeight: 600, color: '#035F9E', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Client Portal</span>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 sidebar-scroll" role="navigation" aria-label="Main navigation" style={{ display: 'flex', flexDirection: 'column', gap: '1px', padding: '8px 8px', overflowY: isCollapsed ? 'hidden' : 'auto', overflowX: 'hidden', minHeight: 0, scrollbarWidth: 'thin', scrollbarColor: '#D1D5DB transparent' }}>
          <SidebarNavigation
            items={finalNavigation}
            isCollapsed={isCollapsed}
            user={user}
            userRole={userRole}
            onNavInteraction={() => {
              // Lock collapsed state before click to prevent expansion
              if (isCollapsed || collapsedStateRef.current) {
                collapsedStateRef.current = true
                setIsCollapsed(true)
                if (typeof window !== 'undefined') {
                  localStorage.setItem('sidebarCollapsed', 'true')
                }
              }
            }}
          />
        </nav>

        {/* Your Team Section - Only for client users */}
        {currentClient && (userRole === 'client_admin' || userRole === 'client_viewer') && (
          <div style={{ padding: '12px', borderTop: '1px solid #E2E8F0' }}>
            {!isCollapsed ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h3 style={{ fontSize: '11px', fontWeight: 600, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>Your Team</h3>
                {currentClient.name && (
                  <div>
                    <p style={{ fontSize: '11px', color: '#94A3B8', margin: '0 0 2px' }}>Client Service Team</p>
                    <a href={`mailto:${currentClient.email || currentClient.primaryContactEmail || ''}`}
                       style={{ fontSize: '13px', color: '#035F9E', textDecoration: 'none' }}>
                      {currentClient.name}
                    </a>
                  </div>
                )}
                {currentClient.phone && (
                  <div>
                    <p style={{ fontSize: '11px', color: '#94A3B8', margin: '0 0 2px' }}>Phone</p>
                    <a href={`tel:${currentClient.phone.replace(/\D/g, '')}`}
                       style={{ fontSize: '13px', color: '#0F172A', textDecoration: 'none' }}>
                      {currentClient.phone}
                    </a>
                  </div>
                )}
                {(currentClient.email || currentClient.primaryContactEmail) && (
                  <div>
                    <p style={{ fontSize: '11px', color: '#94A3B8', margin: '0 0 2px' }}>Email</p>
                    <a href={`mailto:${currentClient.email || currentClient.primaryContactEmail}`}
                       style={{ fontSize: '13px', color: '#035F9E', textDecoration: 'none', wordBreak: 'break-all' }}>
                      {currentClient.email || currentClient.primaryContactEmail}
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <Users className="w-4 h-4" style={{ color: '#94A3B8' }} />
              </div>
            )}
          </div>
        )}

        {/* Keyboard shortcut hint */}
        {!isCollapsed && user && (
          <div style={{ padding: '6px 12px' }}>
            <button
              onClick={quickTask.open}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 6,
                background: 'none', border: '1px solid #E5E7EB', borderRadius: 6,
                padding: '5px 10px', cursor: 'pointer', color: '#9CA3AF',
                fontSize: 11, fontWeight: 500, transition: 'all 0.15s',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#035F9E'; (e.currentTarget as HTMLElement).style.color = '#035F9E' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#E5E7EB'; (e.currentTarget as HTMLElement).style.color = '#9CA3AF' }}
            >
              <span style={{ flex: 1, textAlign: 'left' }}>Quick task…</span>
              <kbd style={{ background: '#F3F4F6', border: '1px solid #E5E7EB', borderRadius: 3, padding: '1px 4px', fontSize: 10 }}>⌘K</kbd>
            </button>
          </div>
        )}

        {/* User Footer — always shown for logged-in users */}
        {(user || authIsLoading) && (
          <div style={{ borderTop: '1px solid #E5E7EB', padding: isCollapsed ? '10px 8px' : '10px 12px', background: '#FAFAFA', flexShrink: 0 }}>
            {!isCollapsed ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {user ? (
                  <>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', background: '#035F9E',
                  color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 600, flexShrink: 0, letterSpacing: '0.02em',
                }}>
                  {(user?.firstName?.[0] || '?')}{(user?.lastName?.[0] || '')}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {`${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.email}
                  </div>
                  <div style={{ fontSize: 11, color: '#9CA3AF' }} title={user?.email}>{getRoleLabel(userRole)}</div>
                </div>
                <div style={{ display: 'flex', gap: 2 }}>
                  <Link href="/settings" title="Settings" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 6, color: '#9CA3AF', textDecoration: 'none', transition: 'all 0.15s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#4B5563'; (e.currentTarget as HTMLElement).style.background = '#F3F4F6' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#9CA3AF'; (e.currentTarget as HTMLElement).style.background = 'transparent' }}>
                    <Settings size={15} />
                  </Link>
                  <button onClick={logout} title="Sign out" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 6, background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', transition: 'all 0.15s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#4B5563'; (e.currentTarget as HTMLElement).style.background = '#F3F4F6' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#9CA3AF'; (e.currentTarget as HTMLElement).style.background = 'none' }}>
                    <LogOut size={15} />
                  </button>
                </div>
                  </>
                ) : (
                  /* Loading skeleton while auth is resolving */
                  <>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#E5E7EB', flexShrink: 0, opacity: 0.6 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ height: 13, width: 100, background: '#E5E7EB', borderRadius: 4, marginBottom: 4, opacity: 0.6 }} />
                      <div style={{ height: 11, width: 140, background: '#F3F4F6', borderRadius: 4, opacity: 0.6 }} />
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                {user ? (
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', background: '#035F9E',
                  color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 600,
                }}>
                  {(user?.firstName?.[0] || '?')}{(user?.lastName?.[0] || '')}
                </div>
                ) : (
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#E5E7EB', opacity: 0.6 }} />
                )}
              </div>
            )}
          </div>
        )}

      </aside>

      {/* Global Quick Task Modal (Cmd+K) */}
      <QuickTaskModal isOpen={quickTask.isOpen} onClose={quickTask.close} />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        <div className="flex-1 flex flex-col overflow-hidden">
          {children}
        </div>
      </main>

    </div>
  )
}

