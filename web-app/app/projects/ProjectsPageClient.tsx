'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'
import { 
  Plus, Search, Filter, ArrowUpDown, List, Columns, 
  MoreVertical, Edit, Archive, Trash2, Eye,
  CheckCircle, Clock, AlertCircle, TrendingUp, Calendar,
  Bookmark, BookmarkCheck, ChevronDown, ChevronRight, X, Lock, FileText
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { formatDate, daysUntilDue, isOverdue, isDueWithinDays } from '@/lib/project-utils'
import ProjectsBoardView from './components/ProjectsBoardView'
import FilterModal from './components/FilterModal'
import SortModal from './components/SortModal'

// ─── Design Tokens ─────────────────────────────────────────────────────────────
const NAVY   = '#1B3A5C'
const BLUE   = '#035F9E'
const TEAL   = '#2E75B6'
const GREEN  = '#16A34A'
const ORANGE = '#F97316'
const RED    = '#DC3545'

// ─── Types ─────────────────────────────────────────────────────────────────────
type TabType = 'my-projects' | 'my-projects-week' | 'all' | 'completed'
type ViewType = 'list' | 'board'

interface Project {
  id: string
  name: string
  slug: string
  clientName?: string | null
  isInternal: boolean
  projectType: string
  status: string
  priority: string
  healthStatus: string
  computedHealth?: string | null
  dueDate?: string | null
  progressPercent: number
  projectOwnerId?: string | null
  projectOwnerName?: string | null
  createdById?: string | null
  serviceOrderName?: string | null
  taskCounts?: {
    open: number
    overdue: number
  }
  canEdit?: boolean
  updatedAt?: string
}

interface ProjectStats {
  inProgress: number
  offTrack: number
  dueThisWeek: number
  avgCompletion: number
}

interface SavedView {
  id: string
  name: string
  viewType: string
  config: any
}

interface ProjectTemplate {
  id: string
  name: string
  category: string
  estimatedDays: number
  taskCount: number
  isSystem: boolean
  description?: string | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function effectiveHealth(project: Project): string {
  return project.computedHealth || project.healthStatus || 'UNKNOWN'
}

function getHealthStyle(health: string): React.CSSProperties {
  switch (health) {
    case 'ON_TRACK':  return { background: '#DCFCE7', color: '#166534' }
    case 'AT_RISK':   return { background: '#FEF9C3', color: '#854D0E' }
    case 'OFF_TRACK': return { background: '#FEE2E2', color: '#991B1B' }
    default:          return { background: '#F3F4F6', color: '#374151' }
  }
}

function getStatusStyle(status: string): React.CSSProperties {
  switch (status) {
    case 'IN_PROGRESS': return { background: '#DBEAFE', color: '#1E40AF' }
    case 'COMPLETED':   return { background: '#DCFCE7', color: '#166534' }
    case 'BLOCKED':     return { background: '#FEE2E2', color: '#991B1B' }
    case 'ON_HOLD':     return { background: '#FEF9C3', color: '#854D0E' }
    case 'CANCELLED':   return { background: '#F3F4F6', color: '#6B7280' }
    default:            return { background: '#F3F4F6', color: '#374151' }
  }
}

function getPriorityStyle(priority: string): React.CSSProperties {
  switch (priority) {
    case 'CRITICAL': return { background: '#FEE2E2', color: '#991B1B' }
    case 'HIGH':     return { background: '#FFEDD5', color: '#9A3412' }
    case 'MEDIUM':   return { background: '#FEF9C3', color: '#854D0E' }
    default:         return { background: '#F3F4F6', color: '#374151' }
  }
}

function categoryColor(cat: string): string {
  switch ((cat || '').toUpperCase()) {
    case 'LICENSING':  return BLUE
    case 'AUDIT':      return TEAL
    case 'FILINGS':    return ORANGE
    case 'COMPLIANCE': return NAVY
    case 'TRAINING':   return GREEN
    default:           return '#6B7280'
  }
}

// ─── Use Template Modal ────────────────────────────────────────────────────────
function UseTemplateModal({
  onClose,
  onBlank,
}: {
  onClose: () => void
  onBlank: () => void
}) {
  const router = useRouter()
  const [tab, setTab] = useState<'template' | 'blank'>('template')
  const [templates, setTemplates] = useState<ProjectTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetch('/api/project-templates')
      .then(r => r.json())
      .then(d => setTemplates(Array.isArray(d) ? d : (d.templates || d.data || [])))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filtered = templates.filter(t =>
    !search || t.name.toLowerCase().includes(search.toLowerCase())
  )

  const handleApplyTemplate = (template: ProjectTemplate) => {
    onClose()
    router.push(`/project-templates?apply=${template.id}`)
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div style={{
        background: '#fff', borderRadius: 12, width: '100%', maxWidth: 680,
        maxHeight: '85vh', display: 'flex', flexDirection: 'column',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
      }}>
        {/* Header */}
        <div style={{ padding: '24px 28px 0', borderBottom: '1px solid #E5E7EB' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: NAVY }}>New Project</h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280' }}>
              <X size={20} />
            </button>
          </div>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 0 }}>
            {(['template', 'blank'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)}
                style={{
                  padding: '10px 20px', background: 'none', border: 'none', cursor: 'pointer',
                  borderBottom: tab === t ? `3px solid ${BLUE}` : '3px solid transparent',
                  color: tab === t ? BLUE : '#6B7280', fontWeight: tab === t ? 700 : 500,
                  fontSize: 14, marginBottom: -1
                }}
              >
                {t === 'template' ? 'Start from Template' : 'Blank Project'}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 28px' }}>
          {tab === 'blank' ? (
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <FileText size={40} color="#9CA3AF" style={{ marginBottom: 12 }} />
              <p style={{ color: '#374151', fontSize: 14, marginBottom: 20 }}>
                Start with a blank project and build your task list from scratch.
              </p>
              <button
                onClick={() => { onClose(); onBlank() }}
                style={{
                  padding: '10px 28px', borderRadius: 8, border: 'none',
                  background: NAVY, color: '#fff', fontWeight: 600, fontSize: 14, cursor: 'pointer'
                }}
              >
                Create Blank Project
              </button>
            </div>
          ) : (
            <>
              <input
                type="text"
                placeholder="Search templates…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{
                  width: '100%', padding: '9px 14px', borderRadius: 8, boxSizing: 'border-box',
                  border: '1px solid #D1D5DB', fontSize: 14, marginBottom: 16
                }}
              />
              {loading ? (
                <div style={{ textAlign: 'center', padding: 32, color: '#9CA3AF' }}>Loading templates…</div>
              ) : filtered.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 32, color: '#9CA3AF' }}>No templates found.</div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
                  {filtered.map(t => (
                    <button
                      key={t.id}
                      onClick={() => handleApplyTemplate(t)}
                      style={{
                        padding: '14px 16px', borderRadius: 10, border: '1px solid #E5E7EB',
                        background: '#fff', textAlign: 'left', cursor: 'pointer',
                        transition: 'border-color 0.15s, box-shadow 0.15s'
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.borderColor = BLUE
                        e.currentTarget.style.boxShadow = `0 0 0 3px ${BLUE}22`
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.borderColor = '#E5E7EB'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                        <span style={{
                          padding: '2px 8px', borderRadius: 9999, fontSize: 10, fontWeight: 700,
                          background: categoryColor(t.category), color: '#fff', textTransform: 'uppercase'
                        }}>
                          {t.category}
                        </span>
                        {t.isSystem && <Lock size={11} color="#9CA3AF" />}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: NAVY, marginBottom: 4 }}>{t.name}</div>
                      {t.description && (
                        <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 6, lineHeight: 1.4 }}>{t.description}</div>
                      )}
                      <div style={{ fontSize: 11, color: '#9CA3AF', display: 'flex', gap: 10 }}>
                        <span>{t.taskCount} tasks</span>
                        <span>~{t.estimatedDays} days</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Saved Views Dropdown ──────────────────────────────────────────────────────
function SavedViewsDropdown({
  onApply,
  onClose,
  anchorRef,
}: {
  onApply: (view: SavedView) => void
  onClose: () => void
  anchorRef: React.RefObject<HTMLButtonElement | null>
}) {
  const [views, setViews] = useState<SavedView[]>([])
  const [loading, setLoading] = useState(true)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/saved-views?view_type=projects')
      .then(r => r.json())
      .then(d => setViews(Array.isArray(d) ? d : (d.views || d.data || [])))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) &&
          anchorRef.current && !anchorRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [onClose, anchorRef])

  const rect = anchorRef.current?.getBoundingClientRect()

  return (
    <div
      ref={ref}
      style={{
        position: 'fixed',
        top: rect ? rect.bottom + 8 : 0,
        left: rect ? rect.left : 0,
        width: 240,
        background: '#fff',
        borderRadius: 10,
        border: '1px solid #E5E7EB',
        boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
        zIndex: 9999,
        overflow: 'hidden'
      }}
    >
      <div style={{ padding: '10px 14px 6px', fontSize: 11, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        Saved Views
      </div>
      {loading ? (
        <div style={{ padding: '12px 14px', fontSize: 13, color: '#9CA3AF' }}>Loading…</div>
      ) : views.length === 0 ? (
        <div style={{ padding: '12px 14px', fontSize: 13, color: '#9CA3AF' }}>No saved views yet.</div>
      ) : (
        views.map(v => (
          <button
            key={v.id}
            onClick={() => { onApply(v); onClose() }}
            style={{
              width: '100%', padding: '9px 14px', textAlign: 'left', border: 'none',
              background: 'none', fontSize: 13, color: '#111827', cursor: 'pointer',
              borderTop: '1px solid #F3F4F6', display: 'flex', alignItems: 'center', gap: 8
            }}
            onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
            onMouseLeave={e => (e.currentTarget.style.background = 'none')}
          >
            <BookmarkCheck size={13} color={BLUE} />
            {v.name}
          </button>
        ))
      )}
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function ProjectsPageClient() {
  const router = useRouter()
  const { user } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [stats, setStats] = useState<ProjectStats>({ inProgress: 0, offTrack: 0, dueThisWeek: 0, avgCompletion: 0 })
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabType>('my-projects')
  const [viewType, setViewType] = useState<ViewType>('list')
  const [search, setSearch] = useState('')
  const [showFilterModal, setShowFilterModal] = useState(false)
  const [showSortModal, setShowSortModal] = useState(false)
  const [actionMenuOpen, setActionMenuOpen] = useState<string | null>(null)
  const [menuPosition, setMenuPosition] = useState<{ top: number; right?: number; left?: number } | null>(null)
  const [showUseTemplate, setShowUseTemplate] = useState(false)
  const [showSavedViews, setShowSavedViews] = useState(false)
  const menuRefs = useRef<{ [key: string]: HTMLDivElement | null }>({})
  const buttonRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({})
  const savedViewsButtonRef = useRef<HTMLButtonElement | null>(null)

  // Filter state
  const [filters, setFilters] = useState({
    status: [] as string[],
    priority: [] as string[],
    healthStatus: [] as string[],
    projectType: [] as string[],
    clientId: [] as string[],
  })

  // Sort state
  const [sortBy, setSortBy] = useState<{ field: string; direction: 'asc' | 'desc' }>({
    field: 'updatedAt',
    direction: 'desc',
  })

  const userId = user?.id || '1'

  const [allProjects, setAllProjects] = useState<Project[]>([])

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({ tab: activeTab, userId })
      if (search) params.set('search', search)
      const response = await fetch(`/api/projects?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setAllProjects(Array.isArray(data) ? data : (data.projects || data.data || []))
      }
    } catch (error) {
      console.error('Error fetching projects:', error)
    } finally {
      setLoading(false)
    }
  }, [activeTab, userId, search])

  const fetchStats = useCallback(async () => {
    try {
      const params = new URLSearchParams({ userId })
      const response = await fetch(`/api/projects/stats?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }, [userId])

  useEffect(() => {
    fetchProjects()
    fetchStats()
  }, [activeTab, userId])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProjects()
    }, 300)
    return () => clearTimeout(timer)
  }, [search, activeTab])

  // ─── Filter + Sort ─────────────────────────────────────────────────────────
  const filteredAndSortedProjects = (() => {
    let filtered = [...allProjects]

    if (filters.status.length > 0)       filtered = filtered.filter(p => filters.status.includes(p.status))
    if (filters.priority.length > 0)     filtered = filtered.filter(p => filters.priority.includes(p.priority))
    if (filters.healthStatus.length > 0) filtered = filtered.filter(p => filters.healthStatus.includes(effectiveHealth(p)))
    if (filters.projectType.length > 0)  filtered = filtered.filter(p => filters.projectType.includes(p.projectType))

    filtered.sort((a, b) => {
      const aValue = (a as any)[sortBy.field]
      const bValue = (b as any)[sortBy.field]
      if (aValue == null && bValue == null) return 0
      if (aValue == null) return 1
      if (bValue == null) return -1
      let comparison = 0
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        const aDate = new Date(aValue), bDate = new Date(bValue)
        if (!isNaN(aDate.getTime()) && !isNaN(bDate.getTime())) {
          comparison = aDate.getTime() - bDate.getTime()
        } else {
          comparison = aValue.localeCompare(bValue)
        }
      } else if (typeof aValue === 'number' && typeof bValue === 'number') {
        comparison = aValue - bValue
      }
      return sortBy.direction === 'asc' ? comparison : -comparison
    })

    return filtered
  })()

  const displayProjects = filteredAndSortedProjects

  // ─── Saved Views apply ──────────────────────────────────────────────────────
  const handleApplySavedView = (view: SavedView) => {
    const cfg = view.config || {}
    if (cfg.filters) setFilters(cfg.filters)
    if (cfg.sortBy)  setSortBy(cfg.sortBy)
    if (cfg.tab)     setActiveTab(cfg.tab as TabType)
    if (cfg.view)    setViewType(cfg.view as ViewType)
  }

  // ─── Project actions ────────────────────────────────────────────────────────
  const handleArchive = async (projectId: string) => {
    if (!confirm('Archive this project?')) return
    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          archived: true,
          lastModifiedById: userId,
          lastModifiedByName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Admin User',
        }),
      })
      if (response.ok) {
        await fetchProjects(); await fetchStats()
        setActionMenuOpen(null); setMenuPosition(null)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to archive project')
      }
    } catch {
      alert('Failed to archive project')
    }
  }

  const handleDelete = async (projectId: string) => {
    if (!confirm('Delete this project? This cannot be undone.')) return
    try {
      const response = await fetch(`/api/projects/${projectId}`, { method: 'DELETE' })
      if (response.ok) {
        await fetchProjects(); await fetchStats()
        setActionMenuOpen(null); setMenuPosition(null)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to delete project')
      }
    } catch {
      alert('Failed to delete project')
    }
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (actionMenuOpen) {
        const target = event.target as Node
        if (menuRefs.current[actionMenuOpen]?.contains(target)) return
        if (buttonRefs.current[actionMenuOpen]?.contains(target)) return
        setActionMenuOpen(null)
        setMenuPosition(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [actionMenuOpen])

  // ─── Tab counts ─────────────────────────────────────────────────────────────
  const myProjectsCount = allProjects.filter(p => p.projectOwnerId === userId || p.createdById === userId).length
  const myProjectsWeekCount = allProjects.filter(p => {
    if (p.projectOwnerId !== userId && p.createdById !== userId) return false
    if (!p.dueDate) return false
    const now = new Date(); now.setHours(0,0,0,0)
    return new Date(p.dueDate) <= new Date(now.getTime() + 7 * 86400000) && new Date(p.dueDate) >= now
  }).length
  const completedCount = allProjects.filter(p => p.status === 'COMPLETED').length
  const inProgressTotal = allProjects.filter(p => p.status === 'IN_PROGRESS' || p.status === 'NOT_STARTED').length

  const activeFiltersCount = Object.values(filters).reduce((s, a) => s + a.length, 0)

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Header title="Projects" subtitle="Manage and track all projects across clients" />
      <div style={{ flex: 1, overflowY: 'auto', background: '#F9FAFB' }}>

        {/* ── Toolbar ─────────────────────────────────────────────────────── */}
        <div style={{ background: '#fff', padding: '20px 32px', borderBottom: '1px solid #E5E7EB' }}>

          {/* Toolbar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10 }}>
              {/* Search */}
              <div style={{ position: 'relative', flex: 1, maxWidth: 380 }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                <input
                  type="text"
                  placeholder="Search projects…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{
                    width: '100%', paddingLeft: 38, paddingRight: 14, paddingTop: 9, paddingBottom: 9,
                    borderRadius: 8, border: '1px solid #D1D5DB', fontSize: 14, color: '#111827',
                    background: '#fff', boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Filter */}
              <button
                onClick={() => setShowFilterModal(true)}
                style={{
                  padding: '9px 16px', borderRadius: 8, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 500,
                  border: activeFiltersCount > 0 ? `1px solid ${BLUE}` : '1px solid #D1D5DB',
                  background: activeFiltersCount > 0 ? '#EFF6FF' : '#fff',
                  color: activeFiltersCount > 0 ? BLUE : '#374151'
                }}
              >
                <Filter size={14} />
                Filter
                {activeFiltersCount > 0 && (
                  <span style={{
                    padding: '1px 6px', borderRadius: 9999, background: BLUE,
                    color: '#fff', fontSize: 11, fontWeight: 700
                  }}>{activeFiltersCount}</span>
                )}
              </button>

              {/* Sort */}
              <button
                onClick={() => setShowSortModal(true)}
                style={{
                  padding: '9px 16px', borderRadius: 8, border: '1px solid #D1D5DB',
                  background: '#fff', color: '#374151', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 500
                }}
              >
                <ArrowUpDown size={14} /> Sort
              </button>

              {/* Saved Views */}
              <div style={{ position: 'relative' }}>
                <button
                  ref={savedViewsButtonRef}
                  onClick={() => setShowSavedViews(v => !v)}
                  style={{
                    padding: '9px 14px', borderRadius: 8, border: '1px solid #D1D5DB',
                    background: showSavedViews ? '#F3F4F6' : '#fff', color: '#374151',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 500
                  }}
                >
                  <Bookmark size={14} /> Saved
                </button>
                {showSavedViews && (
                  <SavedViewsDropdown
                    onApply={handleApplySavedView}
                    onClose={() => setShowSavedViews(false)}
                    anchorRef={savedViewsButtonRef}
                  />
                )}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* View toggle */}
              <div style={{ display: 'flex', border: '1px solid #D1D5DB', borderRadius: 8, overflow: 'hidden' }}>
                {(['list', 'board'] as ViewType[]).map(v => (
                  <button
                    key={v}
                    onClick={() => setViewType(v)}
                    style={{
                      padding: '8px 12px', border: 'none', cursor: 'pointer',
                      background: viewType === v ? BLUE : '#fff',
                      color: viewType === v ? '#fff' : '#374151'
                    }}
                  >
                    {v === 'list' ? <List size={16} /> : <Columns size={16} />}
                  </button>
                ))}
              </div>

              {/* Add Project */}
              <button
                onClick={() => setShowUseTemplate(true)}
                style={{
                  padding: '9px 20px', borderRadius: 8, border: 'none',
                  background: BLUE, color: '#fff', fontWeight: 600, fontSize: 14,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8
                }}
              >
                <Plus size={16} /> Add Project
              </button>
            </div>
          </div>
        </div>

        {/* ── Tabs ───────────────────────────────────────────────────────── */}
        <div style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '0 32px' }}>
          <div style={{ display: 'flex', gap: 24 }}>
            {[
              { id: 'my-projects',      label: 'My Projects', count: myProjectsCount },
              { id: 'my-projects-week', label: 'This Week',   count: myProjectsWeekCount },
              { id: 'all',              label: 'All',         count: allProjects.length },
              { id: 'completed',        label: 'Completed',   count: completedCount },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                style={{
                  paddingBottom: 12, paddingTop: 12, background: 'none', cursor: 'pointer',
                  border: 'none', borderBottom: activeTab === tab.id ? `2px solid ${BLUE}` : '2px solid transparent',
                  color: activeTab === tab.id ? BLUE : '#6B7280',
                  fontWeight: activeTab === tab.id ? 600 : 400, fontSize: 14
                }}
              >
                {tab.label} {tab.count > 0 && `(${tab.count})`}
              </button>
            ))}
          </div>
        </div>

        {/* ── KPI Cards ──────────────────────────────────────────────────── */}
        <div style={{ padding: '24px 32px 16px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
          {[
            { label: 'In Progress', value: `${stats.inProgress}/${inProgressTotal || stats.inProgress}` },
            { label: 'Off Track', value: String(stats.offTrack) },
            { label: 'Due This Week', value: String(stats.dueThisWeek) },
            { label: 'Avg Completion', value: `${stats.avgCompletion}%` },
          ].map(card => (
            <div key={card.label} style={{
              background: '#FFFFFF', borderRadius: 8, padding: '20px 24px',
              border: '1px solid #E5E7EB',
            }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', marginBottom: 8 }}>
                {card.label}
              </div>
              <p style={{ margin: 0, fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>{card.value}</p>
            </div>
          ))}
        </div>

        {/* ── Project Table / Board ───────────────────────────────────────── */}
        <div style={{ padding: '0 32px 32px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 64, color: '#9CA3AF' }}>
              <div style={{ width: 40, height: 40, borderRadius: '50%', border: `3px solid #E5E7EB`, borderTopColor: BLUE, animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
              Loading projects…
            </div>
          ) : viewType === 'list' ? (
            <div style={{
              background: '#fff', borderRadius: 8, border: '1px solid #E5E7EB',
              overflowX: 'auto'
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                    {['Project Name', "Broker's Shop", 'Project Type', 'Health', 'Due Date', 'Status', 'Priority', ''].map((h, i) => (
                      <th key={h + i} style={{
                        padding: '11px 16px', textAlign: i === 7 ? 'right' : 'left',
                        fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em',
                        whiteSpace: 'nowrap'
                      }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {displayProjects.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: '48px 16px', textAlign: 'center', color: '#9CA3AF', fontSize: 14 }}>
                        No projects found
                      </td>
                    </tr>
                  ) : displayProjects.map(project => {
                    const overdue = isOverdue(project.dueDate)
                    const dueSoon = isDueWithinDays(project.dueDate, 7)
                    const health = effectiveHealth(project)

                    return (
                      <tr
                        key={project.id}
                        style={{ borderBottom: '1px solid #F3F4F6', cursor: 'pointer' }}
                        onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                        onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
                        onClick={() => router.push(`/projects/${project.id}`)}
                      >
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ fontWeight: 600, color: '#111827' }}>{project.name}</div>
                          {project.taskCounts && (
                            <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>
                              {project.taskCounts.open} open · {project.taskCounts.overdue > 0 && (
                                <span style={{ color: RED }}>{project.taskCounts.overdue} overdue</span>
                              )}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                          {project.isInternal ? (
                            <span style={{ padding: '2px 8px', borderRadius: 9999, background: '#F3E8FF', color: '#7C3AED', fontSize: 11, fontWeight: 600 }}>
                              Internal
                            </span>
                          ) : (
                            <span style={{ fontSize: 13, color: '#374151' }}>{project.clientName || '—'}</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                          {project.isInternal ? (
                            <span style={{ fontSize: 13, color: '#374151' }}>{project.projectType.replace(/_/g, ' ')}</span>
                          ) : project.serviceOrderName ? (
                            <span style={{ fontSize: 13, color: '#374151' }}>{project.serviceOrderName}</span>
                          ) : (
                            <span style={{ fontSize: 13, color: '#9CA3AF', fontStyle: 'italic' }}>No service order</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                          <span style={{
                            padding: '3px 10px', borderRadius: 9999,
                            fontSize: 11, fontWeight: 600,
                            ...getHealthStyle(health)
                          }}>
                            {health.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                          {project.dueDate ? (
                            <span style={{ fontSize: 13, color: overdue ? RED : dueSoon ? ORANGE : '#374151' }}>
                              {formatDate(project.dueDate)}{overdue && ' (Overdue)'}
                            </span>
                          ) : (
                            <span style={{ fontSize: 13, color: '#9CA3AF' }}>No due date</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                          <span style={{ padding: '3px 10px', borderRadius: 9999, fontSize: 11, fontWeight: 600, ...getStatusStyle(project.status) }}>
                            {project.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                          <span style={{ padding: '3px 10px', borderRadius: 9999, fontSize: 11, fontWeight: 600, ...getPriorityStyle(project.priority) }}>
                            {project.priority}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ position: 'relative', display: 'inline-block' }}>
                            <button
                              ref={el => { buttonRefs.current[project.id] = el }}
                              onClick={e => {
                                e.stopPropagation()
                                if (actionMenuOpen === project.id) {
                                  setActionMenuOpen(null); setMenuPosition(null)
                                } else {
                                  const rect = e.currentTarget.getBoundingClientRect()
                                  const menuWidth = 192
                                  const vw = window.innerWidth
                                  setMenuPosition(
                                    vw - rect.right < menuWidth + 20
                                      ? { top: rect.bottom + 8, left: rect.left - menuWidth + rect.width }
                                      : { top: rect.bottom + 8, right: vw - rect.right }
                                  )
                                  setActionMenuOpen(project.id)
                                }
                              }}
                              style={{
                                background: 'none', border: 'none', cursor: 'pointer',
                                padding: '4px', borderRadius: 6, color: '#9CA3AF'
                              }}
                            >
                              <MoreVertical size={16} />
                            </button>
                            {actionMenuOpen === project.id && menuPosition && (
                              <div
                                ref={el => { menuRefs.current[project.id] = el }}
                                onClick={e => e.stopPropagation()}
                                style={{
                                  position: 'fixed', minWidth: 192, background: '#fff',
                                  borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                                  border: '1px solid #E5E7EB', zIndex: 9999,
                                  top: menuPosition.top,
                                  ...(menuPosition.right !== undefined ? { right: menuPosition.right } : { left: menuPosition.left })
                                }}
                              >
                                {[
                                  { label: 'View Details', icon: <Eye size={14} color={BLUE} />, action: () => router.push(`/projects/${project.id}`) },
                                ].map(item => (
                                  <button key={item.label}
                                    onClick={() => { item.action(); setActionMenuOpen(null); setMenuPosition(null) }}
                                    style={{
                                      width: '100%', padding: '10px 14px', textAlign: 'left',
                                      border: 'none', background: 'none', cursor: 'pointer',
                                      display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#374151'
                                    }}
                                    onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                                    onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                                  >
                                    {item.icon} {item.label}
                                  </button>
                                ))}
                                {project.canEdit !== false && (
                                  <>
                                    <button onClick={() => { router.push(`/projects/${project.id}/edit`); setActionMenuOpen(null); setMenuPosition(null) }}
                                      style={{ width: '100%', padding: '10px 14px', textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#374151' }}
                                      onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                                    >
                                      <Edit size={14} color="#6B7280" /> Edit Project
                                    </button>
                                    <button onClick={() => handleArchive(project.id)}
                                      style={{ width: '100%', padding: '10px 14px', textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#374151' }}
                                      onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                                    >
                                      <Archive size={14} color="#6B7280" /> Archive
                                    </button>
                                    <div style={{ height: 1, background: '#E5E7EB', margin: '4px 0' }} />
                                    <button onClick={() => handleDelete(project.id)}
                                      style={{ width: '100%', padding: '10px 14px', textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: RED }}
                                      onMouseEnter={e => (e.currentTarget.style.background = '#FFF5F5')}
                                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                                    >
                                      <Trash2 size={14} /> Delete
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <ProjectsBoardView
              projects={displayProjects}
              onStatusChange={async (projectId, newStatus) => {
                try {
                  const res = await fetch(`/api/projects/${projectId}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      status: newStatus,
                      lastModifiedById: userId,
                      lastModifiedByName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Admin User',
                    }),
                  })
                  if (res.ok) { await fetchProjects(); await fetchStats() }
                } catch (e) { console.error('Error updating project status:', e) }
              }}
            />
          )}
        </div>
      </div>

      {/* ── Modals ──────────────────────────────────────────────────────────── */}
      <FilterModal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        filters={filters}
        onApply={newFilters => setFilters(newFilters)}
        onReset={() => setFilters({ status: [], priority: [], healthStatus: [], projectType: [], clientId: [] })}
      />
      <SortModal
        isOpen={showSortModal}
        onClose={() => setShowSortModal(false)}
        sortBy={sortBy}
        onApply={newSort => setSortBy(newSort)}
      />
      {showUseTemplate && (
        <UseTemplateModal
          onClose={() => setShowUseTemplate(false)}
          onBlank={() => router.push('/projects/new')}
        />
      )}
    </div>
  )
}
