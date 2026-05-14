'use client'

import { useEffect, useState, useRef } from 'react'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  Shield, LayoutDashboard, CheckSquare, Users, FileText,
  MessageSquare, Video, Grid, GraduationCap, Building2, Upload,
  AlertOctagon, FileWarning, Package, ClipboardCheck, ChevronDown, MoreHorizontal,
  Key, Scale, Calendar,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

// Default tab — kept eager since the user lands here 99% of the time on a
// client profile. Everything else is dynamic so we don't ship 30 tab
// implementations (~25k LOC combined) on every client profile page load.
import ComplianceCommandCenter from './client/ComplianceCommandCenter'

// Lazy-load every other tab. The dynamic import fires on first click and
// resolves in <100ms once the chunk is cached; subsequent activations are
// instant. ssr: false keeps the heavy children out of the SSR'd HTML.
const DocumentsView = dynamic(() => import('./client/DocumentsView'), { ssr: false })
const TrainingTab = dynamic(() => import('./client/TrainingTab'), { ssr: false })
const NMLSImportTab = dynamic(() => import('./client/NMLSImportTab'), { ssr: false })
const CompanyProfileTab = dynamic(() => import('./client/CompanyProfileTab'), { ssr: false })
const OverviewView = dynamic(() => import('./client/OverviewView'), { ssr: false })
const TasksView = dynamic(() => import('./client/TasksView'), { ssr: false })
const PeopleView = dynamic(() => import('./client/PeopleView'), { ssr: false })
const SupportDashboardView = dynamic(() => import('./client/SupportDashboardView'), { ssr: false })
const ProjectsView = dynamic(() => import('./client/ProjectsView'), { ssr: false })
const ComplianceHuddleView = dynamic(() => import('./tools/ComplianceHuddleView'), { ssr: false })
const ModulesAssessmentsTab = dynamic(() => import('./client/ModulesAssessmentsTab'), { ssr: false })
const ConsumerComplaintTrackerView = dynamic(() => import('./tools/ConsumerComplaintTrackerView'), { ssr: false })
const SuspiciousActivityTrackerView = dynamic(() => import('./tools/SuspiciousActivityTrackerView'), { ssr: false })
const VendorManagementView = dynamic(() => import('./tools/VendorManagementView'), { ssr: false })
const LoanAuditTab = dynamic(() => import('./client/LoanAuditTab'), { ssr: false })
const ClientTaskPortal = dynamic(() => import('./client/ClientTaskPortal'), { ssr: false })
const PoliciesView = dynamic(() => import('./client/PoliciesView'), { ssr: false })
const ExaminationsView = dynamic(() => import('./tools/ExaminationsView'), { ssr: false })
const ClientCalendarView = dynamic(() => import('./client/ClientCalendarView'), { ssr: false })

// Legacy / programmatic access (not in top nav but still routable)
const LicensesTab = dynamic(() => import('./client/LicensesTab'), { ssr: false })
const FilingsView = dynamic(() => import('./client/FilingsView'), { ssr: false })
const ServicesView = dynamic(() => import('./client/ServicesView'), { ssr: false })
const NotesView = dynamic(() => import('./client/NotesView'), { ssr: false })
const ContactsView = dynamic(() => import('./client/ContactsView'), { ssr: false })
const BrandingDBAsView = dynamic(() => import('./client/BrandingDBAsView'), { ssr: false })
const BranchesTeamsView = dynamic(() => import('./client/BranchesTeamsView'), { ssr: false })
const ActivityView = dynamic(() => import('./client/ActivityView'), { ssr: false })
const LoginsView = dynamic(() => import('./client/LoginsView'), { ssr: false })
const BillingView = dynamic(() => import('./client/BillingView'), { ssr: false })
const ClientFormsResourcesView = dynamic(() => import('./client/ClientFormsResourcesView'), { ssr: false })
const DashboardView = dynamic(() => import('./client/DashboardView'), { ssr: false })

interface NavItem {
  id: string
  label: string
  icon: React.ComponentType<{ style?: React.CSSProperties }>
  badge?: number
}

// ── Row 1: Core operations ───────────────────────────────────────────────────
const TABS_ROW1: NavItem[] = [
  { id: 'ccc',             label: 'Compliance',      icon: Shield },
  { id: 'overview',        label: 'Overview',        icon: LayoutDashboard },
  { id: 'tasks',           label: 'Tasks',           icon: CheckSquare },
  { id: 'people',          label: 'People',          icon: Users },
  { id: 'documents',       label: 'Documents',       icon: FileText },
  { id: 'tickets',         label: 'Tickets',         icon: MessageSquare },
  { id: 'huddles',         label: 'Huddles',         icon: Video },
  { id: 'calendar',        label: 'Calendar',        icon: Calendar },
]

// ── Row 2: Tools & configuration ────────────────────────────────────────────
const TABS_ROW2: NavItem[] = [
  { id: 'modules',            label: 'Modules',             icon: Grid },
  { id: 'training',           label: 'Training',            icon: GraduationCap },
  { id: 'complaints',         label: 'Complaints',          icon: AlertOctagon },
  { id: 'sar-tracker',        label: 'SAR Tracker',         icon: FileWarning },
  { id: 'vendor-management',  label: 'Vendors',             icon: Package },
  { id: 'policies',           label: 'Policies',            icon: FileText },
  { id: 'company-profile',    label: 'Company Profile',     icon: Building2 },
  { id: 'loan-audits',        label: 'Loan Audits',         icon: ClipboardCheck },
  { id: 'examinations',       label: 'Exams',               icon: Scale },
  { id: 'passwords',          label: 'Passwords',           icon: Key },
]

// ── More overflow tabs (less-used) ──────────────────────────────────────────
// NMLS Import is intentionally NOT here — it's already a sub-tab of
// Company Profile. Showing it twice (sub-sub-tab + More dropdown) made
// bookmarks/links ambiguous (F-021). Reach it via Compliance > Company
// Profile > NMLS Import.
const TABS_MORE: NavItem[] = [
  { id: 'billing',            label: 'Billing',             icon: FileText },
]

// Combined for validation/routing purposes
const TABS: NavItem[] = [...TABS_ROW1, ...TABS_ROW2, ...TABS_MORE]

const clientAllowedTabIds = ['ccc', 'overview', 'tasks', 'tickets', 'documents']

const DEFAULT_TAB = 'ccc'

interface ClientTabsProps {
  clientId: string
  client?: any
  // Optional badge counts
  alertCount?: number
  taskCount?: number
  ticketCount?: number
}

export default function ClientTabs({ clientId, client, alertCount = 0, taskCount = 0, ticketCount = 0 }: ClientTabsProps) {
  const { user } = useAuth()
  const userRole = user?.role
  const isClientUser =
    Boolean(user?.clientId && user?.isEaseTeam !== true) ||
    userRole === 'client_admin' ||
    userRole === 'client_viewer'

  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const tabParam = searchParams?.get('tab') || DEFAULT_TAB
  const validTabIds = isClientUser ? clientAllowedTabIds : TABS.map(t => t.id)
  const activeTab = validTabIds.includes(tabParam) ? tabParam : DEFAULT_TAB

  const handleTabClick = (tabId: string) => {
    router.push(`${pathname}?tab=${tabId}`)
  }

  // Redirect client users away from restricted tabs
  useEffect(() => {
    if (isClientUser && tabParam && !clientAllowedTabIds.includes(tabParam)) {
      router.replace(`${pathname}?tab=${DEFAULT_TAB}`)
    }
  }, [isClientUser, tabParam, router, pathname])

  // Listen for programmatic tab switches
  useEffect(() => {
    const handleTabSwitch = (event: Event) => {
      const customEvent = event as CustomEvent
      if (customEvent.detail?.tabId) {
        router.push(`${pathname}?tab=${customEvent.detail.tabId}`)
      }
    }
    window.addEventListener('switchClientTab', handleTabSwitch)
    return () => window.removeEventListener('switchClientTab', handleTabSwitch)
  }, [router, pathname])

  const getBadge = (tabId: string): number => {
    if (tabId === 'ccc')     return alertCount
    if (tabId === 'tasks')   return taskCount
    if (tabId === 'tickets') return ticketCount
    return 0
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'ccc':             return <ComplianceCommandCenter clientId={clientId} client={client} />
      case 'overview':        return <OverviewView clientId={clientId} />
      case 'tasks':           return <TasksView clientId={clientId} />
      case 'client-tasks':   return <TasksView clientId={clientId} />
      case 'people':          return <PeopleView clientId={clientId} />
      case 'documents':       return <DocumentsView clientId={clientId} />
      case 'tickets':         return <SupportDashboardView clientId={clientId} />
      case 'huddles':         return <ComplianceHuddleView clientId={clientId} />
      case 'calendar':        return <ClientCalendarView clientId={clientId} />
      case 'modules':            return <ModulesAssessmentsTab clientId={clientId} />
      case 'training':           return <TrainingTab clientId={clientId} nmlsId={client?.nmlsId || client?.nmls_id || client?.nmls_number} />
      case 'complaints':         return <ConsumerComplaintTrackerView clientId={clientId} />
      case 'sar-tracker':        return <SuspiciousActivityTrackerView clientId={clientId} />
      case 'vendor-management':  return <VendorManagementView clientId={clientId} />
      case 'nmls-import':        return <NMLSImportTab clientId={clientId} />
      case 'company-profile':    return <CompanyProfileTab clientId={clientId} />
      case 'loan-audits':        return <LoanAuditTab clientId={clientId} />
      case 'examinations':       return <ExaminationsView clientId={clientId} />
      case 'policies':           return <PoliciesView clientId={clientId} />
      case 'passwords':          return <LoginsView clientId={clientId} />
      // Legacy routes kept for programmatic access
      case 'dashboard':       return <DashboardView clientId={clientId} />
      case 'licensing':       return <LicensesTab clientId={clientId} />
      case 'filings':         return <FilingsView clientId={clientId} />
      case 'services':        return <ServicesView clientId={clientId} />
      case 'notes':           return <NotesView clientId={clientId} />
      case 'contacts':        return <ContactsView clientId={clientId} />
      case 'branding':        return <BrandingDBAsView clientId={clientId} />
      case 'branches':        return <BranchesTeamsView clientId={clientId} />
      case 'activity':        return <ActivityView clientId={clientId} />
      case 'logins':          return <LoginsView clientId={clientId} />
      case 'billing':         return <BillingView clientId={clientId} />
      case 'forms-resources': return <ClientFormsResourcesView clientId={clientId} />
      default:                return <ComplianceCommandCenter clientId={clientId} client={client} />
    }
  }

  // ── Client metadata ──────────────────────────────────────────────────────
  const clientName = client?.name || ''
  const nmlsId = client?.nmlsId || client?.nmls_id || client?.nmls_number || ''
  const status: string = client?.status || ''

  const statusStyle = (() => {
    const s = status.toLowerCase()
    if (s === 'active')   return { color: '#28A745', bg: '#ECFDF5' }
    if (s === 'at risk')  return { color: '#F5A623', bg: '#FFF7ED' }
    if (s === 'inactive') return { color: '#DC3545', bg: '#FEF2F2' }
    if (s === 'churned')  return { color: '#6B7280', bg: '#F3F4F6' }
    return { color: '#6B7280', bg: '#F3F4F6' }
  })()

  const visibleTabsRow1 = isClientUser ? TABS_ROW1.filter(t => clientAllowedTabIds.includes(t.id)) : TABS_ROW1
  const visibleTabsRow2 = isClientUser ? TABS_ROW2.filter(t => clientAllowedTabIds.includes(t.id)) : TABS_ROW2
  const visibleTabsMore = isClientUser ? [] : TABS_MORE
  const [showMoreMenu, setShowMoreMenu] = useState(false)
  const moreRef = useRef<HTMLDivElement>(null)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* ── Client Header ── */}
      {client && (
        <div style={{
          background: 'white',
          borderBottom: '1px solid #E5E7EB',
          padding: '12px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#1B3A5C' }}>{clientName}</span>
            {nmlsId && (
              <span style={{
                fontSize: 13, color: '#6B7280',
                background: '#F3F4F6', padding: '3px 10px', borderRadius: 6,
                fontWeight: 500,
              }}>
                NMLS #{nmlsId}
              </span>
            )}
            {status && (
              <span style={{
                fontSize: 12, fontWeight: 600,
                color: statusStyle.color, background: statusStyle.bg,
                padding: '3px 10px', borderRadius: 20,
              }}>
                {status}
              </span>
            )}
          </div>
        </div>
      )}

      {/* ── Tab Bar (two rows) ── */}
      <div style={{
        background: 'white',
        borderBottom: '1px solid #E5E7EB',
        flexShrink: 0,
      }}>
        {/* Row 1 — core operations (full width, evenly distributed) */}
        <div style={{
          display: 'flex',
          alignItems: 'stretch',
          borderBottom: '1px solid #F3F4F6',
          width: '100%',
        }}>
          {visibleTabsRow1.map(tab => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            const badge = getBadge(tab.id)
            return (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab.id)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  flex: 1, height: 40, fontSize: 13,
                  fontWeight: isActive ? 600 : 400,
                  color: isActive ? '#035F9E' : '#6B7280',
                  background: 'transparent', border: 'none',
                  borderBottom: isActive ? '2px solid #035F9E' : '2px solid transparent',
                  cursor: 'pointer', whiteSpace: 'nowrap',
                }}
                onMouseEnter={e => { if (!isActive) e.currentTarget.style.color = '#374151' }}
                onMouseLeave={e => { if (!isActive) e.currentTarget.style.color = '#6B7280' }}
              >
                <Icon style={{ width: 14, height: 14, flexShrink: 0 }} />
                {tab.label}
                {badge > 0 && (
                  <span style={{
                    fontSize: 10, fontWeight: 700,
                    background: '#DC3545', color: 'white',
                    padding: '1px 5px', borderRadius: 10,
                    lineHeight: 1.4, marginLeft: 2,
                  }}>{badge}</span>
                )}
              </button>
            )
          })}
        </div>

        {/* Row 2 — Compliance sub-tabs. Only render when the user is on the
            Compliance top-level tab (or one of its sub-views), not when on
            Overview / Tasks / People / etc. Otherwise the sub-tabs were
            visible on every top-level tab and made it look like the user
            was on "Tasks + Compliance" simultaneously (F-024). */}
        {visibleTabsRow2.length > 0 && (
          activeTab === 'ccc' ||
          TABS_ROW2.some(t => t.id === activeTab) ||
          TABS_MORE.some(t => t.id === activeTab)
        ) && (
          <div style={{
            display: 'flex', alignItems: 'stretch',
            background: '#FAFAFA', width: '100%',
          }}>
            {visibleTabsRow2.map(tab => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              const badge = getBadge(tab.id)
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabClick(tab.id)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                    flex: 1, height: 38, fontSize: 12,
                    fontWeight: isActive ? 600 : 400,
                    color: isActive ? '#035F9E' : '#6B7280',
                    background: 'transparent', border: 'none',
                    borderBottom: isActive ? '2px solid #035F9E' : '2px solid transparent',
                    cursor: 'pointer', whiteSpace: 'nowrap',
                  }}
                  onMouseEnter={e => { if (!isActive) e.currentTarget.style.color = '#374151' }}
                  onMouseLeave={e => { if (!isActive) e.currentTarget.style.color = '#6B7280' }}
                >
                  <Icon style={{ width: 13, height: 13, flexShrink: 0 }} />
                  {tab.label}
                  {badge > 0 && (
                    <span style={{
                      fontSize: 10, fontWeight: 700,
                      background: '#DC3545', color: 'white',
                      padding: '1px 5px', borderRadius: 10,
                      lineHeight: 1.4, marginLeft: 2,
                    }}>{badge}</span>
                  )}
                </button>
              )
            })}
            {/* More dropdown for overflow tabs */}
            {visibleTabsMore.length > 0 && (
              <div ref={moreRef} style={{ position: 'relative' }}>
                <button
                  onClick={() => setShowMoreMenu(!showMoreMenu)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                    padding: '0 16px', height: 38, fontSize: 12,
                    fontWeight: TABS_MORE.some(t => t.id === activeTab) ? 600 : 500,
                    color: TABS_MORE.some(t => t.id === activeTab) ? '#035F9E' : '#6B7280',
                    background: 'transparent', border: 'none',
                    borderBottom: TABS_MORE.some(t => t.id === activeTab) ? '2px solid #035F9E' : '2px solid transparent',
                    cursor: 'pointer', whiteSpace: 'nowrap',
                  }}
                >
                  <MoreHorizontal style={{ width: 13, height: 13, flexShrink: 0 }} />
                  More
                  <ChevronDown style={{ width: 10, height: 10 }} />
                </button>
                {showMoreMenu && (
                  <>
                    <div style={{ position: 'fixed', inset: 0, zIndex: 10 }} onClick={() => setShowMoreMenu(false)} />
                    <div style={{
                      position: 'absolute', top: '100%', right: 0, zIndex: 20,
                      background: 'white', border: '1px solid #E5E7EB', borderRadius: 6,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)', minWidth: 180, padding: '4px 0',
                    }}>
                      {visibleTabsMore.map(tab => {
                        const Icon = tab.icon
                        const isActive = activeTab === tab.id
                        return (
                          <button
                            key={tab.id}
                            onClick={() => { handleTabClick(tab.id); setShowMoreMenu(false) }}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 8,
                              width: '100%', padding: '8px 14px', fontSize: 12,
                              fontWeight: isActive ? 600 : 400,
                              color: isActive ? '#035F9E' : '#374151',
                              background: isActive ? '#EFF6FF' : 'transparent',
                              border: 'none', cursor: 'pointer', textAlign: 'left',
                            }}
                          >
                            <Icon style={{ width: 14, height: 14, flexShrink: 0 }} />
                            {tab.label}
                          </button>
                        )
                      })}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Content Area ── */}
      <div style={{ flex: 1, background: '#FAFBFC', overflowY: 'auto' }}>
        {renderContent()}
      </div>

    </div>
  )
}
