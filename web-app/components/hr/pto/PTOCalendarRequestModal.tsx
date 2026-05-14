'use client'

import { useState } from 'react'
import { X, Loader2, CheckCircle2, XCircle, AlertCircle, Calendar, User, Clock } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { PTORequest } from '@/lib/pto-helpers'
import { formatDateRange, getRequestTypeColor } from '@/lib/pto-helpers'

interface PTOCalendarRequestModalProps {
  isOpen: boolean
  onClose: () => void
  request: PTORequest | null
  onUpdate: () => void
}

const statusStyles: Record<string, React.CSSProperties> = {
  APPROVED: { background: '#DCFCE7', color: '#166534' },
  SUBMITTED: { background: '#FEF9C3', color: '#92400E' },
  PENDING_APPROVAL: { background: '#FEF9C3', color: '#92400E' },
  DENIED: { background: '#FEE2E2', color: '#991B1B' },
  CANCELLED: { background: '#F3F4F6', color: '#374151' },
}

export default function PTOCalendarRequestModal({
  isOpen,
  onClose,
  request,
  onUpdate,
}: PTOCalendarRequestModalProps) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [action, setAction] = useState<'approve' | 'deny' | null>(null)
  const [denialReason, setDenialReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'
  const canApprove = isAdmin

  const handleApprove = async () => {
    if (!request) return

    setLoading(true)
    setError(null)
    setAction('approve')

    try {
      const response = await fetch(`/api/hr/pto-requests/${request.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to approve request')
      }

      onUpdate()
      onClose()
    } catch (err: any) {
      console.error('Error approving request:', err)
      setError(err.message || 'Failed to approve request')
    } finally {
      setLoading(false)
      setAction(null)
    }
  }

  const handleDeny = async () => {
    if (!request) return

    if (!denialReason.trim()) {
      setError('Please provide a reason for denial')
      return
    }

    setLoading(true)
    setError(null)
    setAction('deny')

    try {
      const response = await fetch(`/api/hr/pto-requests/${request.id}/deny`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ denial_reason: denialReason }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to deny request')
      }

      onUpdate()
      onClose()
      setDenialReason('')
    } catch (err: any) {
      console.error('Error denying request:', err)
      setError(err.message || 'Failed to deny request')
    } finally {
      setLoading(false)
      setAction(null)
    }
  }

  if (!isOpen || !request) return null

  const canEdit = request.status === 'SUBMITTED' || request.status === 'PENDING_APPROVAL'
  const canDelete = canEdit

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
      <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 8px 16px rgba(0,0,0,0.15)', maxWidth: 672, width: '100%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 24, borderBottom: '1px solid #E2E8F0' }}>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>PTO Request Details</h2>
            <p style={{ fontSize: 13, color: '#4B5563', marginTop: 4 }}>
              View and manage PTO request
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ padding: 8, borderRadius: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
          >
            <X style={{ width: 24, height: 24, color: '#4B5563' }} />
          </button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Employee Info */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 16, background: '#FAFBFC', borderRadius: 6 }}>
              <div style={{ width: 48, height: 48, background: '#035F9E', borderRadius: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', fontWeight: 600, flexShrink: 0 }}>
                {request.employee.first_name[0]}{request.employee.last_name[0]}
              </div>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 600, color: '#111827' }}>
                  {request.employee.first_name} {request.employee.last_name}
                </h3>
                <p style={{ fontSize: 13, color: '#4B5563' }}>
                  {request.employee.employee_id}
                  {request.employee.department && ` • ${request.employee.department}`}
                  {request.employee.position && ` • ${request.employee.position}`}
                </p>
              </div>
            </div>

            {/* Request Details */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 16 }}>
              <div style={{ padding: 16, border: '1px solid #E2E8F0', borderRadius: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Calendar style={{ width: 16, height: 16, color: '#6B7280' }} />
                  <p style={{ fontSize: 13, color: '#4B5563' }}>Date Range</p>
                </div>
                <p style={{ fontSize: 18, fontWeight: 600, color: '#111827' }}>
                  {formatDateRange(request.start_date, request.end_date)}
                </p>
              </div>

              <div style={{ padding: 16, border: '1px solid #E2E8F0', borderRadius: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Clock style={{ width: 16, height: 16, color: '#6B7280' }} />
                  <p style={{ fontSize: 13, color: '#4B5563' }}>Total Days</p>
                </div>
                <p style={{ fontSize: 18, fontWeight: 600, color: '#111827' }}>
                  {request.total_days} {request.total_days === 1 ? 'day' : 'days'}
                </p>
              </div>

              <div style={{ padding: 16, border: '1px solid #E2E8F0', borderRadius: 6 }}>
                <p style={{ fontSize: 13, color: '#4B5563', marginBottom: 8 }}>Request Type</p>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '4px 12px',
                    borderRadius: 4,
                    fontSize: 13,
                    fontWeight: 500,
                    backgroundColor: `${getRequestTypeColor(request.request_type)}20`,
                    color: getRequestTypeColor(request.request_type),
                  }}
                >
                  {request.request_type}
                </div>
              </div>

              <div style={{ padding: 16, border: '1px solid #E2E8F0', borderRadius: 6 }}>
                <p style={{ fontSize: 13, color: '#4B5563', marginBottom: 8 }}>Status</p>
                <span
                  style={{
                    display: 'inline-flex',
                    padding: '4px 12px',
                    borderRadius: 9999,
                    fontSize: 13,
                    fontWeight: 500,
                    ...(statusStyles[request.status] || statusStyles.SUBMITTED),
                  }}
                >
                  {request.status.replace('_', ' ')}
                </span>
              </div>
            </div>

            {/* Reason */}
            {request.reason && (
              <div>
                <p style={{ fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 8 }}>Reason</p>
                <p style={{ fontSize: 13, color: '#111827', padding: 16, background: '#FAFBFC', borderRadius: 6 }}>
                  {request.reason}
                </p>
              </div>
            )}

            {/* Timeline */}
            <div>
              <p style={{ fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 12 }}>Timeline</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {request.submitted_at && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                    <div style={{ width: 8, height: 8, background: '#035F9E', borderRadius: 9999 }} />
                    <span style={{ color: '#4B5563' }}>Submitted:</span>
                    <span style={{ color: '#111827' }}>
                      {new Date(request.submitted_at).toLocaleString()}
                    </span>
                  </div>
                )}
                {request.approved_at && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                    <div style={{ width: 8, height: 8, background: '#28A745', borderRadius: 9999 }} />
                    <span style={{ color: '#4B5563' }}>Approved:</span>
                    <span style={{ color: '#111827' }}>
                      {new Date(request.approved_at).toLocaleString()}
                    </span>
                  </div>
                )}
                {request.denied_at && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                    <div style={{ width: 8, height: 8, background: '#DC3545', borderRadius: 9999 }} />
                    <span style={{ color: '#4B5563' }}>Denied:</span>
                    <span style={{ color: '#111827' }}>
                      {new Date(request.denied_at).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Denial Reason (if denied) */}
            {request.status === 'DENIED' && request.denial_reason && (
              <div style={{ padding: 16, background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6 }}>
                <p style={{ fontSize: 13, fontWeight: 500, color: '#991B1B', marginBottom: 4 }}>Denial Reason</p>
                <p style={{ fontSize: 13, color: '#B91C1C' }}>{request.denial_reason}</p>
              </div>
            )}

            {/* Denial Form (if denying) */}
            {action === 'deny' && (
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 8 }}>
                  Denial Reason <span style={{ color: '#DC3545' }}>*</span>
                </label>
                <textarea
                  value={denialReason}
                  onChange={(e) => setDenialReason(e.target.value)}
                  rows={3}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: 6, background: '#FFFFFF', color: '#111827', fontSize: 13, boxSizing: 'border-box' }}
                  placeholder="Please provide a reason for denying this request..."
                />
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle style={{ width: 20, height: 20, color: '#DC3545' }} />
                  <p style={{ fontSize: 13, color: '#991B1B' }}>{error}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 24, borderTop: '1px solid #E2E8F0' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {canEdit && (
              <button
                onClick={() => {
                  console.log('Edit request:', request.id)
                }}
                style={{ padding: '8px 16px', color: '#374151', background: 'transparent', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13 }}
              >
                Edit
              </button>
            )}
            {canDelete && (
              <button
                onClick={async () => {
                  if (confirm('Are you sure you want to delete this request?')) {
                    try {
                      const response = await fetch(`/api/hr/pto-requests/${request.id}`, {
                        method: 'DELETE',
                      })
                      if (response.ok) {
                        onUpdate()
                        onClose()
                      }
                    } catch (err) {
                      console.error('Error deleting request:', err)
                    }
                  }
                }}
                style={{ padding: '8px 16px', color: '#DC3545', background: 'transparent', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13 }}
              >
                Delete
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={onClose}
              style={{ padding: '8px 16px', color: '#374151', background: 'transparent', border: 'none', borderRadius: 6, cursor: 'pointer' }}
            >
              Close
            </button>
            {canApprove && canEdit && (
              <>
                {action !== 'deny' && (
                  <button
                    onClick={handleApprove}
                    disabled={loading}
                    style={{ padding: '8px 16px', background: '#28A745', color: '#FFFFFF', borderRadius: 6, border: 'none', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: 8 }}
                  >
                    {loading && action === 'approve' ? (
                      <>
                        <Loader2 style={{ width: 16, height: 16, animation: 'spin 1s linear infinite' }} />
                        Approving...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 style={{ width: 16, height: 16 }} />
                        Approve
                      </>
                    )}
                  </button>
                )}
                {action !== 'approve' && (
                  <button
                    onClick={() => setAction(action === 'deny' ? null : 'deny')}
                    disabled={loading}
                    style={{ padding: '8px 16px', background: '#DC3545', color: '#FFFFFF', borderRadius: 6, border: 'none', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: 8 }}
                  >
                    <XCircle style={{ width: 16, height: 16 }} />
                    {action === 'deny' ? 'Cancel' : 'Deny'}
                  </button>
                )}
                {action === 'deny' && (
                  <button
                    onClick={handleDeny}
                    disabled={loading || !denialReason.trim()}
                    style={{ padding: '8px 16px', background: '#DC3545', color: '#FFFFFF', borderRadius: 6, border: 'none', cursor: (loading || !denialReason.trim()) ? 'not-allowed' : 'pointer', opacity: (loading || !denialReason.trim()) ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: 8 }}
                  >
                    {loading ? (
                      <>
                        <Loader2 style={{ width: 16, height: 16, animation: 'spin 1s linear infinite' }} />
                        Denying...
                      </>
                    ) : (
                      <>
                        <XCircle style={{ width: 16, height: 16 }} />
                        Confirm Denial
                      </>
                    )}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
