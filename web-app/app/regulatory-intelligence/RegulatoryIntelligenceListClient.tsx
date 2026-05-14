'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Search, Filter, Plus, Edit, Trash2, FileText } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { RegulatoryIntelligence } from '@/lib/regulatory-intelligence/types'

const STATE_OPTIONS = [
  { value: 'AL', label: 'Alabama' },
  { value: 'AK', label: 'Alaska' },
  { value: 'AZ', label: 'Arizona' },
  { value: 'AR', label: 'Arkansas' },
  { value: 'CA', label: 'California' },
  { value: 'CO', label: 'Colorado' },
  { value: 'CT', label: 'Connecticut' },
  { value: 'DE', label: 'Delaware' },
  { value: 'FL', label: 'Florida' },
  { value: 'GA', label: 'Georgia' },
  { value: 'HI', label: 'Hawaii' },
  { value: 'ID', label: 'Idaho' },
  { value: 'IL', label: 'Illinois' },
  { value: 'IN', label: 'Indiana' },
  { value: 'IA', label: 'Iowa' },
  { value: 'KS', label: 'Kansas' },
  { value: 'KY', label: 'Kentucky' },
  { value: 'LA', label: 'Louisiana' },
  { value: 'ME', label: 'Maine' },
  { value: 'MD', label: 'Maryland' },
  { value: 'MA', label: 'Massachusetts' },
  { value: 'MI', label: 'Michigan' },
  { value: 'MN', label: 'Minnesota' },
  { value: 'MS', label: 'Mississippi' },
  { value: 'MO', label: 'Missouri' },
  { value: 'MT', label: 'Montana' },
  { value: 'NE', label: 'Nebraska' },
  { value: 'NV', label: 'Nevada' },
  { value: 'NH', label: 'New Hampshire' },
  { value: 'NJ', label: 'New Jersey' },
  { value: 'NM', label: 'New Mexico' },
  { value: 'NY', label: 'New York' },
  { value: 'NC', label: 'North Carolina' },
  { value: 'ND', label: 'North Dakota' },
  { value: 'OH', label: 'Ohio' },
  { value: 'OK', label: 'Oklahoma' },
  { value: 'OR', label: 'Oregon' },
  { value: 'PA', label: 'Pennsylvania' },
  { value: 'RI', label: 'Rhode Island' },
  { value: 'SC', label: 'South Carolina' },
  { value: 'SD', label: 'South Dakota' },
  { value: 'TN', label: 'Tennessee' },
  { value: 'TX', label: 'Texas' },
  { value: 'UT', label: 'Utah' },
  { value: 'VT', label: 'Vermont' },
  { value: 'VA', label: 'Virginia' },
  { value: 'WA', label: 'Washington' },
  { value: 'WV', label: 'West Virginia' },
  { value: 'WI', label: 'Wisconsin' },
  { value: 'WY', label: 'Wyoming' },
  { value: 'DC', label: 'District of Columbia' },
  { value: 'FEDERAL', label: 'Federal' },
]

const getStateName = (code: string) =>
  STATE_OPTIONS.find((s) => s.value === code)?.label || code

const ENFORCEMENT_TYPES = [
  'CONSENT_ORDER',
  'CEASE_AND_DESIST',
  'SETTLEMENT',
  'ADMINISTRATIVE_FINDING',
  'PENALTY_ASSESSMENT',
  'LICENSE_REVOCATION',
  'LICENSE_SUSPENSION',
  'LICENSE_RESTRICTION',
  'CIVIL_PENALTY',
  'OTHER',
]

const formatEnforcementType = (type: string) =>
  type.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())

const getTypeBadge = (type: string): React.CSSProperties => {
  const base: React.CSSProperties = {
    fontSize: 11,
    fontWeight: 500,
    borderRadius: 4,
    padding: '2px 6px',
    whiteSpace: 'nowrap',
    display: 'inline-block',
  }
  switch (type) {
    case 'CONSENT_ORDER':
    case 'CEASE_AND_DESIST':
    case 'LICENSE_REVOCATION':
      return { ...base, background: '#FEF2F2', color: '#991B1B', border: '1px solid #FECACA' }
    case 'SETTLEMENT':
    case 'CIVIL_PENALTY':
    case 'PENALTY_ASSESSMENT':
      return { ...base, background: '#FFF7ED', color: '#9A3412', border: '1px solid #FED7AA' }
    case 'ADMINISTRATIVE_FINDING':
      return { ...base, background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE' }
    case 'LICENSE_SUSPENSION':
    case 'LICENSE_RESTRICTION':
      return { ...base, background: '#FEF9C3', color: '#92400E', border: '1px solid #FDE68A' }
    default:
      return { ...base, background: '#F3F4F6', color: '#374151', border: '1px solid #E5E7EB' }
  }
}

const TH: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  textTransform: 'uppercase',
  color: '#9CA3AF',
  letterSpacing: '0.06em',
  padding: '10px 16px',
  textAlign: 'left',
  whiteSpace: 'nowrap',
  background: '#FAFAFA',
}

export default function RegulatoryIntelligenceListClient() {
  const router = useRouter()
  const { user } = useAuth()
  const [records, setRecords] = useState<RegulatoryIntelligence[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    state: '',
    enforcement_type: '',
    violation_category: '',
    tag: '',
    search: '',
    date_from: '',
    date_to: '',
    is_client_safe: '',
  })
  const [showFilters, setShowFilters] = useState(false)
  const [quickLookupState, setQuickLookupState] = useState('')
  const [quickExamState, setQuickExamState] = useState('')

  const isEase =
    user?.isEaseTeam === true ||
    (user?.role && ['super_admin', 'admin', 'team_member'].includes(user.role))

  const fetchRecords = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value)
      })
      const response = await fetch(`/api/regulatory-intelligence?${params}`)
      if (response.ok) {
        const data = await response.json()
        setRecords(data)
      } else {
        console.error('Failed to fetch records')
      }
    } catch (error) {
      console.error('Error fetching records:', error)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    fetchRecords()
  }, [fetchRecords])

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this record?')) return
    try {
      const response = await fetch(`/api/regulatory-intelligence/${id}`, { method: 'DELETE' })
      if (response.ok) {
        fetchRecords()
      } else {
        alert('Failed to delete record')
      }
    } catch (error) {
      console.error('Error deleting record:', error)
      alert('Failed to delete record')
    }
  }

  const clearFilters = () =>
    setFilters({
      state: '',
      enforcement_type: '',
      violation_category: '',
      tag: '',
      search: '',
      date_from: '',
      date_to: '',
      is_client_safe: '',
    })

  const formatDate = (date: string | Date) =>
    new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })

  const activeFilterCount = useMemo(() => {
    const { search, ...rest } = filters
    return Object.values(rest).filter((v) => v !== '').length
  }, [filters])

  const stateSummary = useMemo(() => {
    if (!filters.state || records.length === 0) return null
    const categories = [
      ...new Set(records.map((r) => r.violation_category).filter(Boolean)),
    ] as string[]
    const mostRecent = records.reduce((latest, r) => {
      const d = new Date(r.date_issued)
      return d > latest ? d : latest
    }, new Date(0))
    return { categories, count: records.length, mostRecent, stateName: getStateName(filters.state) }
  }, [filters.state, records])

  return (
    <div
      style={{
        backgroundColor: '#FAFBFC',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Page Header */}
      <div
        style={{
          backgroundColor: 'white',
          borderBottom: '1px solid #E5E7EB',
          padding: '20px 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 600, color: '#111827', margin: 0 }}>
            Regulatory Intelligence
          </h1>
          <p style={{ fontSize: 13, color: '#6B7280', margin: '2px 0 0' }}>
            Exam findings, enforcement actions, and state regulator focus areas
          </p>
        </div>
        {isEase && (
          <button
            onClick={() => router.push('/regulatory-intelligence/new')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              backgroundColor: '#035F9E',
              color: 'white',
              borderRadius: 6,
              fontSize: 13,
              padding: '6px 14px',
              border: 'none',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <Plus style={{ width: 16, height: 16 }} />
            Add Finding
          </button>
        )}
      </div>

      {/* Main scroll area */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: 32,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        {/* Quick Answer Bar */}
        <div
          style={{
            backgroundColor: 'white',
            border: '1px solid #E5E7EB',
            borderRadius: 8,
            padding: '16px 20px',
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0 }}>
            {/* State Licensing Lookup */}
            <div style={{ paddingRight: 24 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#9CA3AF',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  marginBottom: 6,
                }}
              >
                State Licensing Lookup
              </div>
              <p style={{ fontSize: 12, color: '#6B7280', margin: '0 0 10px' }}>
                What should we watch out for when licensing in a new state?
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <select
                  value={quickLookupState}
                  onChange={(e) => setQuickLookupState(e.target.value)}
                  style={{
                    flex: 1,
                    height: 34,
                    border: '1px solid #E5E7EB',
                    borderRadius: 6,
                    fontSize: 13,
                    padding: '0 8px',
                    color: '#374151',
                    backgroundColor: 'white',
                  }}
                >
                  <option value="">Select a state...</option>
                  {STATE_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    if (quickLookupState) setFilters((f) => ({ ...f, state: quickLookupState }))
                  }}
                  disabled={!quickLookupState}
                  style={{
                    height: 34,
                    padding: '0 12px',
                    fontSize: 13,
                    borderRadius: 6,
                    border: `1px solid ${quickLookupState ? '#035F9E' : '#E5E7EB'}`,
                    color: quickLookupState ? '#035F9E' : '#9CA3AF',
                    backgroundColor: 'white',
                    cursor: quickLookupState ? 'pointer' : 'default',
                    whiteSpace: 'nowrap',
                  }}
                >
                  View Findings
                </button>
              </div>
            </div>

            {/* Exam Prep */}
            <div style={{ borderLeft: '1px solid #E5E7EB', paddingLeft: 24 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#9CA3AF',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  marginBottom: 6,
                }}
              >
                Exam Prep
              </div>
              <p style={{ fontSize: 12, color: '#6B7280', margin: '0 0 10px' }}>
                What is this regulator&apos;s known focus area?
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <select
                  value={quickExamState}
                  onChange={(e) => setQuickExamState(e.target.value)}
                  style={{
                    flex: 1,
                    height: 34,
                    border: '1px solid #E5E7EB',
                    borderRadius: 6,
                    fontSize: 13,
                    padding: '0 8px',
                    color: '#374151',
                    backgroundColor: 'white',
                  }}
                >
                  <option value="">Select a state...</option>
                  {STATE_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    if (quickExamState) setFilters((f) => ({ ...f, state: quickExamState }))
                  }}
                  disabled={!quickExamState}
                  style={{
                    height: 34,
                    padding: '0 12px',
                    fontSize: 13,
                    borderRadius: 6,
                    border: `1px solid ${quickExamState ? '#035F9E' : '#E5E7EB'}`,
                    color: quickExamState ? '#035F9E' : '#9CA3AF',
                    backgroundColor: 'white',
                    cursor: quickExamState ? 'pointer' : 'default',
                    whiteSpace: 'nowrap',
                  }}
                >
                  View Findings
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: showFilters ? 8 : 0 }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <Search
                style={{
                  position: 'absolute',
                  left: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 16,
                  height: 16,
                  color: '#9CA3AF',
                }}
              />
              <input
                type="text"
                placeholder="Search findings, keywords, regulators..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                style={{
                  width: '100%',
                  height: 34,
                  paddingLeft: 36,
                  paddingRight: 12,
                  border: '1px solid #E5E7EB',
                  borderRadius: 6,
                  fontSize: 13,
                  color: '#111827',
                  backgroundColor: 'white',
                  boxSizing: 'border-box',
                  outline: 'none',
                }}
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                height: 34,
                padding: '0 12px',
                border: '1px solid #E5E7EB',
                borderRadius: 6,
                fontSize: 13,
                color: '#374151',
                backgroundColor: showFilters ? '#F9FAFB' : 'white',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <Filter style={{ width: 16, height: 16 }} />
              Filters
              {activeFilterCount > 0 && (
                <span
                  style={{
                    backgroundColor: '#035F9E',
                    color: 'white',
                    borderRadius: 10,
                    fontSize: 10,
                    fontWeight: 600,
                    padding: '1px 6px',
                    lineHeight: '1.4',
                  }}
                >
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {showFilters && (
            <div
              style={{
                backgroundColor: 'white',
                border: '1px solid #E5E7EB',
                borderRadius: 8,
                padding: 16,
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 16,
                  marginBottom: 12,
                }}
              >
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#6B7280',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      marginBottom: 4,
                    }}
                  >
                    State
                  </label>
                  <select
                    value={filters.state}
                    onChange={(e) => setFilters({ ...filters, state: e.target.value })}
                    style={{
                      width: '100%',
                      height: 34,
                      border: '1px solid #E5E7EB',
                      borderRadius: 6,
                      fontSize: 13,
                      padding: '0 8px',
                      color: '#374151',
                      backgroundColor: 'white',
                    }}
                  >
                    <option value="">All States</option>
                    {STATE_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#6B7280',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      marginBottom: 4,
                    }}
                  >
                    Enforcement Type
                  </label>
                  <select
                    value={filters.enforcement_type}
                    onChange={(e) => setFilters({ ...filters, enforcement_type: e.target.value })}
                    style={{
                      width: '100%',
                      height: 34,
                      border: '1px solid #E5E7EB',
                      borderRadius: 6,
                      fontSize: 13,
                      padding: '0 8px',
                      color: '#374151',
                      backgroundColor: 'white',
                    }}
                  >
                    <option value="">All Types</option>
                    {ENFORCEMENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {formatEnforcementType(t)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#6B7280',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      marginBottom: 4,
                    }}
                  >
                    Category
                  </label>
                  <input
                    type="text"
                    value={filters.violation_category}
                    onChange={(e) => setFilters({ ...filters, violation_category: e.target.value })}
                    placeholder="Filter by category..."
                    style={{
                      width: '100%',
                      height: 34,
                      border: '1px solid #E5E7EB',
                      borderRadius: 6,
                      fontSize: 13,
                      padding: '0 8px',
                      color: '#374151',
                      backgroundColor: 'white',
                      boxSizing: 'border-box',
                      outline: 'none',
                    }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#6B7280',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      marginBottom: 4,
                    }}
                  >
                    Date From
                  </label>
                  <input
                    type="date"
                    value={filters.date_from}
                    onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
                    style={{
                      width: '100%',
                      height: 34,
                      border: '1px solid #E5E7EB',
                      borderRadius: 6,
                      fontSize: 13,
                      padding: '0 8px',
                      color: '#374151',
                      backgroundColor: 'white',
                      boxSizing: 'border-box',
                      outline: 'none',
                    }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#6B7280',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      marginBottom: 4,
                    }}
                  >
                    Date To
                  </label>
                  <input
                    type="date"
                    value={filters.date_to}
                    onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
                    style={{
                      width: '100%',
                      height: 34,
                      border: '1px solid #E5E7EB',
                      borderRadius: 6,
                      fontSize: 13,
                      padding: '0 8px',
                      color: '#374151',
                      backgroundColor: 'white',
                      boxSizing: 'border-box',
                      outline: 'none',
                    }}
                  />
                </div>
                {isEase && (
                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: 11,
                        fontWeight: 600,
                        color: '#6B7280',
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        marginBottom: 4,
                      }}
                    >
                      Client Safe
                    </label>
                    <select
                      value={filters.is_client_safe}
                      onChange={(e) => setFilters({ ...filters, is_client_safe: e.target.value })}
                      style={{
                        width: '100%',
                        height: 34,
                        border: '1px solid #E5E7EB',
                        borderRadius: 6,
                        fontSize: 13,
                        padding: '0 8px',
                        color: '#374151',
                        backgroundColor: 'white',
                      }}
                    >
                      <option value="">All</option>
                      <option value="true">Visible to Clients</option>
                      <option value="false">Internal Only</option>
                    </select>
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  onClick={clearFilters}
                  style={{
                    fontSize: 12,
                    color: '#6B7280',
                    cursor: 'pointer',
                    background: 'none',
                    border: 'none',
                    textDecoration: 'underline',
                    padding: 0,
                  }}
                >
                  Clear Filters
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Table / Empty State */}
        {loading ? (
          <div
            style={{ textAlign: 'center', padding: '48px 0', color: '#9CA3AF', fontSize: 13 }}
          >
            Loading findings...
          </div>
        ) : records.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 0' }}>
            <FileText
              style={{
                width: 32,
                height: 32,
                color: '#D1D5DB',
                margin: '0 auto 12px',
                display: 'block',
              }}
            />
            <p style={{ fontSize: 14, fontWeight: 500, color: '#374151', margin: '0 0 4px' }}>
              No findings yet
            </p>
            <p style={{ fontSize: 13, color: '#9CA3AF', margin: 0 }}>
              {Object.values(filters).some((v) => v)
                ? 'Try adjusting your filters.'
                : 'No regulatory findings have been added.'}
            </p>
            {isEase && !Object.values(filters).some((v) => v) && (
              <button
                onClick={() => router.push('/regulatory-intelligence/new')}
                style={{
                  marginTop: 12,
                  fontSize: 13,
                  backgroundColor: '#035F9E',
                  color: 'white',
                  borderRadius: 6,
                  padding: '6px 14px',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Add the first regulatory finding
              </button>
            )}
          </div>
        ) : (
          <div
            style={{
              backgroundColor: 'white',
              border: '1px solid #E5E7EB',
              borderRadius: 8,
              overflow: 'hidden',
            }}
          >
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #E5E7EB' }}>
                    <th style={TH}>Finding</th>
                    <th style={TH}>State</th>
                    <th style={TH}>Type</th>
                    <th style={TH}>Category</th>
                    <th style={TH}>Date</th>
                    <th style={TH}>Client Visible</th>
                    <th style={{ ...TH, textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr
                      key={record.id}
                      onClick={() => router.push(`/regulatory-intelligence/${record.id}`)}
                      style={{ borderBottom: '1px solid #F3F4F6', cursor: 'pointer', height: 44 }}
                      onMouseEnter={(e) => {
                        ;(e.currentTarget as HTMLTableRowElement).style.backgroundColor =
                          '#F9FAFB'
                      }}
                      onMouseLeave={(e) => {
                        ;(e.currentTarget as HTMLTableRowElement).style.backgroundColor =
                          'transparent'
                      }}
                    >
                      <td style={{ padding: '0 16px', maxWidth: 300 }}>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 500,
                            color: '#111827',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {record.title.length > 60
                            ? record.title.slice(0, 60) + '…'
                            : record.title}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: '#9CA3AF',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {record.regulator_name}
                        </div>
                      </td>
                      <td style={{ padding: '0 16px', whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            color: '#374151',
                            backgroundColor: '#F3F4F6',
                            border: '1px solid #E5E7EB',
                            borderRadius: 4,
                            padding: '2px 6px',
                          }}
                        >
                          {record.state}
                        </span>
                      </td>
                      <td style={{ padding: '0 16px', whiteSpace: 'nowrap' }}>
                        <span style={getTypeBadge(record.enforcement_type)}>
                          {formatEnforcementType(record.enforcement_type)}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: '0 16px',
                          fontSize: 12,
                          color: '#6B7280',
                          maxWidth: 200,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {record.violation_category || '—'}
                      </td>
                      <td
                        style={{
                          padding: '0 16px',
                          fontSize: 12,
                          color: '#9CA3AF',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {formatDate(record.date_issued)}
                      </td>
                      <td style={{ padding: '0 16px' }}>
                        <span
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 12,
                            color: record.is_client_safe ? '#16A34A' : '#9CA3AF',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              backgroundColor: record.is_client_safe ? '#16A34A' : '#D1D5DB',
                              flexShrink: 0,
                            }}
                          />
                          {record.is_client_safe ? 'Visible' : 'Internal'}
                        </span>
                      </td>
                      <td
                        style={{ padding: '0 16px', textAlign: 'right' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            gap: 12,
                          }}
                        >
                          <button
                            onClick={() =>
                              router.push(`/regulatory-intelligence/${record.id}`)
                            }
                            style={{
                              fontSize: 12,
                              color: '#035F9E',
                              cursor: 'pointer',
                              backgroundColor: 'transparent',
                              border: 'none',
                              padding: 0,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            View →
                          </button>
                          {isEase && (
                            <>
                              <button
                                onClick={() =>
                                  router.push(`/regulatory-intelligence/${record.id}/edit`)
                                }
                                style={{
                                  color: '#9CA3AF',
                                  cursor: 'pointer',
                                  backgroundColor: 'transparent',
                                  border: 'none',
                                  padding: 0,
                                  display: 'flex',
                                  alignItems: 'center',
                                }}
                              >
                                <Edit style={{ width: 16, height: 16 }} />
                              </button>
                              <button
                                onClick={() => handleDelete(record.id)}
                                style={{
                                  color: '#EF4444',
                                  cursor: 'pointer',
                                  backgroundColor: 'transparent',
                                  border: 'none',
                                  padding: 0,
                                  display: 'flex',
                                  alignItems: 'center',
                                }}
                              >
                                <Trash2 style={{ width: 16, height: 16 }} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* State Summary Card */}
        {stateSummary && (
          <div
            style={{
              backgroundColor: 'white',
              border: '1px solid #E5E7EB',
              borderRadius: 8,
              padding: 20,
            }}
          >
            <h3 style={{ fontSize: 14, fontWeight: 600, color: '#111827', margin: '0 0 12px' }}>
              Known Focus Areas in {stateSummary.stateName}
            </h3>
            {stateSummary.categories.length > 0 ? (
              <ul style={{ margin: '0 0 12px', padding: 0, listStyle: 'none' }}>
                {stateSummary.categories.map((cat) => (
                  <li key={cat} style={{ fontSize: 13, color: '#374151', marginBottom: 4 }}>
                    &bull; {cat}
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ fontSize: 13, color: '#9CA3AF', margin: '0 0 12px' }}>
                No specific violation categories recorded.
              </p>
            )}
            <p style={{ fontSize: 12, color: '#9CA3AF', margin: '0 0 8px' }}>
              {stateSummary.count} finding{stateSummary.count !== 1 ? 's' : ''} &bull; Most
              recent: {formatDate(stateSummary.mostRecent)}
            </p>
            <button
              onClick={() => setFilters((f) => ({ ...f, state: filters.state }))}
              style={{
                fontSize: 12,
                color: '#035F9E',
                cursor: 'pointer',
                backgroundColor: 'transparent',
                border: 'none',
                padding: 0,
              }}
            >
              View all {stateSummary.stateName} findings →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
