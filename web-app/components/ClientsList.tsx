'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Search, Building2, AlertTriangle, X } from 'lucide-react'
import { useClients, Client } from '@/context/ClientContext'

// Helper to determine effective loading state
const getEffectiveLoading = (hasClients: boolean, loading: boolean) => {
  return hasClients ? false : loading
}

const STATUS_DOT_COLOR: Record<string, string> = {
  Active: '#16A34A',
  Inactive: '#9CA3AF',
  Onboarding: '#6366F1',
  Warning: '#F59E0B',
}

function getHealthColor(score: number): string {
  if (score > 66) return '#16A34A'
  if (score >= 34) return '#F59E0B'
  return '#EF4444'
}

function HealthCell({ score }: { score: number | null }) {
  if (score === null) return <span style={{ fontSize: 12, color: '#9CA3AF' }}>—</span>

  if (score === 0) return <span style={{ fontSize: 12, color: '#9CA3AF', fontStyle: 'italic' }}>Pending</span>

  return (
    <span style={{ fontSize: 14, fontWeight: 600, color: getHealthColor(score) }}>
      {score}%
    </span>
  )
}

function relativeTime(dateStr: string): string {
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return '—'
  const diffMs = Date.now() - date.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return 'just now'
  if (diffMin === 1) return '1 min ago'
  if (diffMin < 60) return `${diffMin} min ago`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours === 1) return '1 hour ago'
  if (diffHours < 24) return `${diffHours} hours ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return '1 day ago'
  if (diffDays < 7) return `${diffDays} days ago`
  const diffWeeks = Math.floor(diffDays / 7)
  if (diffWeeks === 1) return '1 week ago'
  if (diffWeeks < 4) return `${diffWeeks} weeks ago`
  const diffMonths = Math.floor(diffDays / 30)
  if (diffMonths === 1) return '1 month ago'
  if (diffMonths < 12) return `${diffMonths} months ago`
  const diffYears = Math.floor(diffDays / 365)
  return diffYears === 1 ? '1 year ago' : `${diffYears} years ago`
}

const DEFAULT_ITEMS_PER_PAGE = 25
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

const TABLE_COLS = '2fr 1fr 1fr 0.7fr 0.7fr 1.1fr 0.7fr'
const HEADERS = ['CLIENT', 'NMLS ID', 'STATUS', 'LICENSES', 'HEALTH', 'LAST UPDATED', 'ACTIONS']

export default function ClientsList() {
  const router = useRouter()
  const { clients, loading, error, refreshClients, healthScores } = useClients()
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE)

  const accessibleClients = clients || []

  const getClientStatus = (client: Client): string => {
    if (client.status) {
      const s = client.status.toUpperCase()
      if (s === 'ACTIVE') return 'Active'
      if (s === 'INACTIVE') return 'Inactive'
      if (s === 'ONBOARDING') return 'Onboarding'
      return client.status
    }
    return client.isActive !== undefined && client.isActive ? 'Active' : 'Inactive'
  }

  const stats = {
    total: accessibleClients.length,
    active: accessibleClients.filter(c => getClientStatus(c) === 'Active').length,
    onboarding: accessibleClients.filter(c => getClientStatus(c) === 'Onboarding').length,
    inactive: accessibleClients.filter(c => getClientStatus(c) === 'Inactive').length,
  }

  const filteredClients = [...accessibleClients]
    .sort((a, b) => a.name.localeCompare(b.name))
    .filter(client => {
      if (!client?.name) return false
      const matchesSearch =
        client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (client.nmlsId && client.nmlsId.includes(searchQuery))
      const status = getClientStatus(client)
      const matchesFilter =
        filterStatus === 'all' ||
        (filterStatus === 'active' && status === 'Active') ||
        (filterStatus === 'inactive' && status === 'Inactive') ||
        (filterStatus === 'onboarding' && status === 'Onboarding')
      return matchesSearch && matchesFilter
    })

  // Reset to page 1 when search or filter changes
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, filterStatus])

  const totalPages = Math.ceil(filteredClients.length / itemsPerPage)
  const startIdx = (currentPage - 1) * itemsPerPage
  const endIdx = Math.min(startIdx + itemsPerPage, filteredClients.length)
  const pagedClients = filteredClients.slice(startIdx, endIdx)

  const handleClientClick = (clientId: string) => {
    const client = accessibleClients.find(c => c.id === clientId)
    if (!client) return
    const status = getClientStatus(client)
    if (status === 'Onboarding') {
      router.push(`/clients/${clientId}/onboarding`)
    } else {
      router.push(`/clients/${clientId}`)
    }
  }

  const effectiveLoading = getEffectiveLoading(accessibleClients.length > 0, loading)
  const shouldShowLoading = accessibleClients.length === 0 && effectiveLoading && !error

  // ── Loading state ─────────────────────────────────────────────────────────
  if (shouldShowLoading) {
    return (
      <div>
        {/* Skeleton table */}
        <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: TABLE_COLS,
              background: '#FAFAFA',
              borderBottom: '1px solid #E5E7EB',
            }}
          >
            {HEADERS.map(h => (
              <div
                key={h}
                style={{
                  fontSize: 12, fontWeight: 600, textTransform: 'uppercase',
                  letterSpacing: '0.05em', color: '#6B7280', padding: '12px 16px',
                }}
              >
                {h}
              </div>
            ))}
          </div>
          {[1, 2, 3].map(i => (
            <div
              key={i}
              style={{
                display: 'grid',
                gridTemplateColumns: TABLE_COLS,
                height: 48,
                borderBottom: i < 3 ? '1px solid #F3F4F6' : 'none',
                alignItems: 'center',
                padding: '0 16px',
              }}
            >
              <div
                className="animate-pulse"
                style={{ background: '#F3F4F6', borderRadius: 4, height: 20, gridColumn: '1 / -1', margin: '0 4px' }}
              />
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ── Error state ───────────────────────────────────────────────────────────
  if (error && clients.length === 0) {
    return (
      <div>
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, padding: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
          <AlertTriangle style={{ width: 20, height: 20, color: '#DC2626', flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 600, color: '#991B1B', margin: 0 }}>Error loading clients</p>
            <p style={{ fontSize: 13, color: '#DC2626', margin: '4px 0 0' }}>{error}</p>
          </div>
          <button
            onClick={() => window.location.reload()}
            style={{ padding: '6px 14px', background: '#DC2626', color: 'white', border: 'none', borderRadius: 6, fontSize: 13, cursor: 'pointer' }}
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  // ── Main render ───────────────────────────────────────────────────────────
  return (
    <div>
      {/* Search bar */}
      <div style={{ position: 'relative', marginBottom: 10 }}>
        <Search
          style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 15, height: 15, color: '#9CA3AF', pointerEvents: 'none' }}
        />
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search by client name or NMLS ID..."
          style={{
            width: '100%', height: 34, paddingLeft: 32, paddingRight: searchQuery ? 30 : 12,
            border: '1px solid #E5E7EB', borderRadius: 6, fontSize: 13,
            color: '#111827', background: 'white', outline: 'none', boxSizing: 'border-box',
          }}
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'flex', alignItems: 'center' }}
          >
            <X style={{ width: 13, height: 13, color: '#9CA3AF' }} />
          </button>
        )}
      </div>

      {/* Filter pills */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {[
          { value: 'all', label: 'All', count: stats.total },
          { value: 'active', label: 'Active', count: stats.active },
          { value: 'onboarding', label: 'Onboarding', count: stats.onboarding },
          { value: 'inactive', label: 'Inactive', count: stats.inactive },
        ].map(f => {
          const isActive = filterStatus === f.value
          return (
            <button
              key={f.value}
              onClick={() => setFilterStatus(f.value)}
              style={{
                fontSize: 14, borderRadius: 16, padding: '6px 16px', cursor: 'pointer',
                border: isActive ? '1px solid #035F9E' : '1px solid #E5E7EB',
                background: isActive ? '#035F9E' : 'white',
                color: isActive ? '#FFFFFF' : '#4B5563',
                fontWeight: 500, lineHeight: '1',
              }}
            >
              {f.label} {f.count}
            </button>
          )
        })}
      </div>

      {/* Table container */}
      <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
        {/* Table header */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: TABLE_COLS,
            background: '#FAFAFA',
            borderBottom: '1px solid #E5E7EB',
          }}
        >
          {HEADERS.map(h => (
            <div
              key={h}
              style={{
                fontSize: 12, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.05em', color: '#6B7280', padding: '12px 16px',
              }}
            >
              {h}
            </div>
          ))}
        </div>

        {/* Rows */}
        {pagedClients.length > 0 ? (
          pagedClients.map((client, idx) => {
            const status = getClientStatus(client)
            const dotColor = STATUS_DOT_COLOR[status] || '#9CA3AF'
            const licenseCount = typeof client.statesLicensed === 'number'
              ? client.statesLicensed
              : typeof client.statesLicensed === 'string' && client.statesLicensed
                ? client.statesLicensed.split(',').filter((s: string) => s.trim()).length
                : ((client as any).license_count ?? 0)
            const isLast = idx === pagedClients.length - 1

            return (
              <TableRow
                key={client.id}
                isLast={isLast}
                onClick={() => handleClientClick(client.id)}
              >
                {/* CLIENT */}
                <div style={{ padding: '0 16px', display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
                  <span
                    style={{ fontSize: 13, fontWeight: 500, color: '#035F9E', cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                  >
                    {client.name}
                  </span>
                </div>

                {/* NMLS ID */}
                <div style={{ padding: '0 16px', display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: '#6B7280', fontVariantNumeric: 'tabular-nums' }}>
                    {client.nmlsId || '—'}
                  </span>
                </div>

                {/* STATUS */}
                <div style={{ padding: '0 16px', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: dotColor, display: 'inline-block', flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: '#374151' }}>{status}</span>
                </div>


                {/* LICENSES */}
                <div style={{ padding: '0 16px', display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, background: '#F3F4F6', color: '#374151', borderRadius: 4, padding: '1px 8px' }}>
                    {licenseCount}
                  </span>
                </div>

                {/* HEALTH */}
                <div style={{ padding: '0 16px', display: 'flex', alignItems: 'center' }}>
                  <HealthCell score={healthScores[client.id] ?? null} />
                </div>

                {/* LAST UPDATED */}
                <div style={{ padding: '0 16px', display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: '#9CA3AF' }}>
                    {client.updatedAt ? relativeTime(client.updatedAt) : client.engagementStart ? relativeTime(client.engagementStart) : '--'}
                  </span>
                </div>

                {/* ACTIONS */}
                <div style={{ padding: '0 16px', display: 'flex', alignItems: 'center' }}>
                  <button
                    onClick={e => { e.stopPropagation(); handleClientClick(client.id) }}
                    className="hover:underline"
                    style={{ fontSize: 14, fontWeight: 500, color: '#035F9E', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    View →
                  </button>
                </div>
              </TableRow>
            )
          })
        ) : (
          /* Empty state */
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 48 }}>
            <Building2 style={{ width: 32, height: 32, color: '#D1D5DB', marginBottom: 12 }} />
            <p style={{ fontSize: 14, color: '#6B7280', margin: '0 0 4px' }}>No clients found</p>
            <p style={{ fontSize: 13, color: '#9CA3AF', margin: 0 }}>Try adjusting your search or filters</p>
          </div>
        )}

        {/* Pagination row */}
        {filteredClients.length > 0 && (
          <div
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '12px 16px', borderTop: '1px solid #E5E7EB',
            }}
          >
            <span style={{ fontSize: 12, color: '#6B7280' }}>
              Showing {filteredClients.length === 0 ? 0 : startIdx + 1}–{endIdx} of {filteredClients.length}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ fontSize: 12, color: '#6B7280' }}>Items per page</span>
                <select
                  value={itemsPerPage}
                  onChange={e => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1) }}
                  style={{
                    height: 28, fontSize: 12, border: '1px solid #E5E7EB',
                    borderRadius: 4, background: 'white', padding: '0 6px',
                    color: '#374151', cursor: 'pointer',
                  }}
                >
                  {PAGE_SIZE_OPTIONS.map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
              <span style={{ fontSize: 12, color: '#9CA3AF' }}>
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                style={{
                  height: 28, padding: '0 10px', fontSize: 12,
                  border: '1px solid #E5E7EB', background: 'white', borderRadius: 4,
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                  opacity: currentPage === 1 ? 0.4 : 1,
                }}
              >
                Prev
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                style={{
                  height: 28, padding: '0 10px', fontSize: 12,
                  border: '1px solid #E5E7EB', background: 'white', borderRadius: 4,
                  cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                  opacity: currentPage >= totalPages ? 0.4 : 1,
                }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Hover-capable table row ────────────────────────────────────────────────
function TableRow({
  children,
  isLast,
  onClick,
}: {
  children: React.ReactNode
  isLast: boolean
  onClick: () => void
}) {
  const [hovered, setHovered] = useState(false)

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'grid',
        gridTemplateColumns: TABLE_COLS,
        height: 48,
        borderBottom: isLast ? 'none' : '1px solid #F3F4F6',
        background: hovered ? '#F9FAFB' : 'transparent',
        cursor: 'pointer',
        transition: 'background 0.1s',
      }}
    >
      {children}
    </div>
  )
}
