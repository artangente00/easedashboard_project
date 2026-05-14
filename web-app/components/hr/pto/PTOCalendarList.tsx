'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, ChevronDown, ChevronUp, ArrowUpDown } from 'lucide-react'
import type { PTORequest, Conflict } from '@/lib/pto-helpers'
import { getRequestTypeColor, getStatusStyle, hasConflict, formatDateRange } from '@/lib/pto-helpers'

interface PTOCalendarListProps {
  requests: PTORequest[]
  conflicts: Conflict[]
  onRequestClick: (request: PTORequest) => void
}

type SortField = 'date' | 'employee' | 'type' | 'status' | 'days'
type SortDirection = 'asc' | 'desc'

const getStatusBadgeStyle = (status: string): React.CSSProperties => {
  switch (status) {
    case 'APPROVED':
      return { background: '#DCFCE7', color: '#166534' }
    case 'SUBMITTED':
    case 'PENDING_APPROVAL':
      return { background: '#FEF9C3', color: '#92400E' }
    case 'DENIED':
      return { background: '#FEE2E2', color: '#991B1B' }
    case 'CANCELLED':
    default:
      return { background: '#F3F4F6', color: '#374151' }
  }
}

export default function PTOCalendarList({
  requests,
  conflicts,
  onRequestClick,
}: PTOCalendarListProps) {
  const [sortField, setSortField] = useState<SortField>('date')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [expandedRequest, setExpandedRequest] = useState<string | null>(null)

  const sortedRequests = useMemo(() => {
    const sorted = [...requests].sort((a, b) => {
      let comparison = 0

      switch (sortField) {
        case 'date':
          comparison = new Date(a.start_date).getTime() - new Date(b.start_date).getTime()
          break
        case 'employee':
          comparison = `${a.employee.first_name} ${a.employee.last_name}`.localeCompare(
            `${b.employee.first_name} ${b.employee.last_name}`
          )
          break
        case 'type':
          comparison = a.request_type.localeCompare(b.request_type)
          break
        case 'status':
          comparison = a.status.localeCompare(b.status)
          break
        case 'days':
          comparison = a.total_days - b.total_days
          break
      }

      return sortDirection === 'asc' ? comparison : -comparison
    })

    return sorted
  }, [requests, sortField, sortDirection])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const getRequestStyle = (request: PTORequest) => {
    const color = getRequestTypeColor(request.request_type)
    const statusStyle = getStatusStyle(request.status)
    const hasConflictFlag = hasConflict(request.id, conflicts)

    return {
      borderLeftColor: hasConflictFlag ? '#ef4444' : color,
      borderLeftWidth: '4px',
    }
  }

  return (
    <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 2px 4px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12,1fr)', gap: 16, padding: 16, background: '#FAFBFC', borderBottom: '1px solid #E2E8F0', fontSize: 13, fontWeight: 600, color: '#374151' }}>
        <div
          style={{ gridColumn: 'span 3', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
          onClick={() => handleSort('date')}
        >
          Date
          <ArrowUpDown style={{ width: 16, height: 16 }} />
        </div>
        <div
          style={{ gridColumn: 'span 3', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
          onClick={() => handleSort('employee')}
        >
          Employee
          <ArrowUpDown style={{ width: 16, height: 16 }} />
        </div>
        <div
          style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
          onClick={() => handleSort('type')}
        >
          Type
          <ArrowUpDown style={{ width: 16, height: 16 }} />
        </div>
        <div
          style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
          onClick={() => handleSort('status')}
        >
          Status
          <ArrowUpDown style={{ width: 16, height: 16 }} />
        </div>
        <div
          style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
          onClick={() => handleSort('days')}
        >
          Days
          <ArrowUpDown style={{ width: 16, height: 16 }} />
        </div>
      </div>

      {/* Requests List */}
      <div>
        {sortedRequests.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#6B7280' }}>
            No PTO requests found
          </div>
        ) : (
          sortedRequests.map(request => {
            const hasConflictFlag = hasConflict(request.id, conflicts)
            const isExpanded = expandedRequest === request.id

            return (
              <div
                key={request.id}
                style={{
                  padding: 16,
                  cursor: 'pointer',
                  borderLeft: '4px solid',
                  borderBottom: '1px solid #E2E8F0',
                  ...getRequestStyle(request),
                }}
                onClick={() => setExpandedRequest(isExpanded ? null : request.id)}
              >
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12,1fr)', gap: 16, alignItems: 'center' }}>
                  <div style={{ gridColumn: 'span 3' }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>
                      {formatDateRange(request.start_date, request.end_date)}
                    </div>
                  </div>
                  <div style={{ gridColumn: 'span 3' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {hasConflictFlag && (
                        <AlertTriangle style={{ width: 16, height: 16, color: '#DC3545', flexShrink: 0 }} />
                      )}
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>
                          {request.employee.first_name} {request.employee.last_name}
                        </div>
                        {request.employee.department && (
                          <div style={{ fontSize: 11, color: '#6B7280' }}>
                            {request.employee.department}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '4px 8px',
                        borderRadius: 4,
                        fontSize: 11,
                        fontWeight: 500,
                        backgroundColor: `${getRequestTypeColor(request.request_type)}20`,
                        color: getRequestTypeColor(request.request_type),
                      }}
                    >
                      {request.request_type}
                    </div>
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        padding: '4px 8px',
                        borderRadius: 9999,
                        fontSize: 11,
                        fontWeight: 500,
                        ...getStatusBadgeStyle(request.status),
                      }}
                    >
                      {request.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 13, color: '#111827' }}>
                      {request.total_days} {request.total_days === 1 ? 'day' : 'days'}
                    </span>
                    {isExpanded ? (
                      <ChevronUp style={{ width: 16, height: 16, color: '#9CA3AF' }} />
                    ) : (
                      <ChevronDown style={{ width: 16, height: 16, color: '#9CA3AF' }} />
                    )}
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #E2E8F0' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 16, fontSize: 13 }}>
                      <div>
                        <p style={{ color: '#6B7280', marginBottom: 4 }}>Employee ID</p>
                        <p style={{ color: '#111827' }}>{request.employee.employee_id}</p>
                      </div>
                      <div>
                        <p style={{ color: '#6B7280', marginBottom: 4 }}>Department</p>
                        <p style={{ color: '#111827' }}>
                          {request.employee.department || 'Unassigned'}
                        </p>
                      </div>
                      {request.employee.position && (
                        <div>
                          <p style={{ color: '#6B7280', marginBottom: 4 }}>Position</p>
                          <p style={{ color: '#111827' }}>{request.employee.position}</p>
                        </div>
                      )}
                      {request.reason && (
                        <div style={{ gridColumn: 'span 2' }}>
                          <p style={{ color: '#6B7280', marginBottom: 4 }}>Reason</p>
                          <p style={{ color: '#111827' }}>{request.reason}</p>
                        </div>
                      )}
                      {hasConflictFlag && (
                        <div style={{ gridColumn: 'span 2' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 4 }}>
                            <AlertTriangle style={{ width: 16, height: 16, color: '#DC3545' }} />
                            <p style={{ fontSize: 13, color: '#991B1B' }}>
                              This request overlaps with another request for the same employee
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                    <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          onRequestClick(request)
                        }}
                        style={{ padding: '6px 12px', fontSize: 13, background: '#035F9E', color: '#FFFFFF', borderRadius: 6, border: 'none', cursor: 'pointer' }}
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
