'use client'

import { useState, useEffect, useCallback } from 'react'
import { Loader2, Check, X, CalendarCheck } from 'lucide-react'
import { toastSuccess, toastError } from '@/components/ui/Toast'

const colors = {
  navy: '#1B3A5C',
  blue: '#035F9E',
  teal: '#4BACC6',
  green: '#28A745',
  orange: '#F5A623',
  red: '#DC3545',
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray900: '#111827',
  white: '#fff',
}

interface PTORequest {
  id: string
  employee_id: string
  employee_name: string
  request_type: 'VACATION' | 'SICK' | 'PERSONAL' | string
  start_date: string
  end_date: string
  total_days: number
  reason: string | null
  status: string
}

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
}

function formatDateRange(start: string, end: string, days: number): string {
  const s = new Date(start)
  const e = new Date(end)
  const fmtOpts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }
  if (s.toDateString() === e.toDateString()) {
    return `${s.toLocaleDateString(undefined, fmtOpts)} (1 day)`
  }
  return `${s.toLocaleDateString(undefined, fmtOpts)} – ${e.toLocaleDateString(undefined, { ...fmtOpts, year: s.getFullYear() !== e.getFullYear() ? 'numeric' : undefined })} (${days} days)`
}

function getPTOTypeBadge(type: string): React.CSSProperties {
  const base: React.CSSProperties = { padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }
  if (type === 'VACATION') return { ...base, background: '#CCFBF1', color: '#0F766E' }
  if (type === 'SICK') return { ...base, background: '#FEF3C7', color: '#92400E' }
  return { ...base, background: '#DBEAFE', color: '#1E40AF' }
}

export default function PTOApprovalsView() {
  const [requests, setRequests] = useState<PTORequest[]>([])
  const [loading, setLoading] = useState(true)
  const [denyTarget, setDenyTarget] = useState<string | null>(null)
  const [denyReason, setDenyReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/hr/pto-requests?status=PENDING')
      if (!res.ok) throw new Error('Failed to fetch PTO requests')
      const data = await res.json()
      const list: PTORequest[] = Array.isArray(data) ? data : (data.requests || data.ptoRequests || [])
      setRequests(list)
    } catch (err) {
      console.error(err)
      toastError('Failed to load PTO requests')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadRequests() }, [loadRequests])

  const handleApprove = async (id: string) => {
    try {
      const res = await fetch(`/api/hr/pto-requests/${id}/approve`, { method: 'POST' })
      if (!res.ok) throw new Error('Failed to approve')
      setRequests(prev => prev.filter(r => r.id !== id))
      toastSuccess('PTO request approved')
    } catch {
      toastError('Failed to approve PTO request')
    }
  }

  const handleDenyConfirm = async () => {
    if (!denyTarget) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/hr/pto-requests/${denyTarget}/deny`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ denial_reason: denyReason }),
      })
      if (!res.ok) throw new Error('Failed to deny')
      setRequests(prev => prev.filter(r => r.id !== denyTarget))
      toastSuccess('PTO request denied')
      setDenyTarget(null)
      setDenyReason('')
    } catch {
      toastError('Failed to deny PTO request')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 256 }}>
        <Loader2 style={{ width: 32, height: 32, color: colors.blue, animation: 'spin 1s linear infinite' }} />
        <span style={{ marginLeft: 12, color: colors.gray500 }}>Loading PTO requests...</span>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header count */}
      {requests.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 15, color: colors.gray600 }}>
            <strong style={{ color: colors.navy }}>{requests.length}</strong> pending PTO {requests.length === 1 ? 'request' : 'requests'}
          </span>
        </div>
      )}

      {requests.length === 0 ? (
        <div style={{ background: colors.white, borderRadius: 8, boxShadow: '0 4px 6px rgba(0,0,0,0.07)', padding: 48, textAlign: 'center' }}>
          <CalendarCheck style={{ width: 48, height: 48, color: colors.gray400, margin: '0 auto 16px' }} />
          <p style={{ fontSize: 16, fontWeight: 500, color: colors.gray500 }}>No pending PTO requests</p>
          <p style={{ fontSize: 14, color: colors.gray400, marginTop: 8 }}>All requests have been reviewed.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {requests.map((req) => (
            <div key={req.id} style={{
              background: colors.white, borderRadius: 10,
              boxShadow: '0 4px 6px rgba(0,0,0,0.07)',
              border: `1px solid ${colors.gray200}`,
              padding: 20,
              display: 'flex', flexDirection: 'column', gap: 14,
            }}>
              {/* Employee avatar + name */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 42, height: 42, borderRadius: '50%',
                  background: colors.navy, color: colors.white,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 15, fontWeight: 700, flexShrink: 0,
                }}>
                  {getInitials(req.employee_name || '?')}
                </div>
                <div>
                  <p style={{ fontWeight: 600, color: colors.navy, margin: 0 }}>{req.employee_name}</p>
                  <span style={getPTOTypeBadge(req.request_type)}>{req.request_type}</span>
                </div>
              </div>

              {/* Date range */}
              <div>
                <p style={{ fontSize: 14, fontWeight: 500, color: colors.gray900 }}>
                  {formatDateRange(req.start_date, req.end_date, req.total_days)}
                </p>
              </div>

              {/* Reason */}
              {req.reason && (
                <p style={{ fontSize: 13, color: colors.gray600, background: colors.gray50, borderRadius: 6, padding: '8px 12px', margin: 0 }}>
                  "{req.reason}"
                </p>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                <button
                  onClick={() => handleApprove(req.id)}
                  style={{
                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    padding: '9px 0', fontWeight: 500, fontSize: 13,
                    background: colors.green, color: colors.white,
                    border: 'none', borderRadius: 7, cursor: 'pointer',
                  }}
                >
                  <Check style={{ width: 14, height: 14 }} /> Approve
                </button>
                <button
                  onClick={() => setDenyTarget(req.id)}
                  style={{
                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    padding: '9px 0', fontWeight: 500, fontSize: 13,
                    background: colors.white, color: colors.red,
                    border: `1px solid #FECACA`, borderRadius: 7, cursor: 'pointer',
                  }}
                >
                  <X style={{ width: 14, height: 14 }} /> Deny
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Deny Reason Modal */}
      {denyTarget && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }}>
          <div style={{ background: colors.white, borderRadius: 12, padding: 28, width: 420, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: colors.navy, margin: '0 0 8px 0' }}>Deny PTO Request</h3>
            <p style={{ fontSize: 14, color: colors.gray600, margin: '0 0 20px 0' }}>
              Provide a reason for denial (optional but recommended):
            </p>
            <textarea
              value={denyReason}
              onChange={(e) => setDenyReason(e.target.value)}
              placeholder="Enter reason for denial..."
              rows={3}
              style={{
                width: '100%', padding: '10px 12px', fontSize: 14,
                border: `1px solid ${colors.gray200}`, borderRadius: 8,
                outline: 'none', resize: 'vertical', boxSizing: 'border-box',
                marginBottom: 20,
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                onClick={() => { setDenyTarget(null); setDenyReason('') }}
                style={{
                  padding: '9px 18px', fontSize: 14, fontWeight: 500,
                  color: colors.gray600, background: colors.white,
                  border: `1px solid ${colors.gray200}`, borderRadius: 8, cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleDenyConfirm}
                disabled={submitting}
                style={{
                  padding: '9px 18px', fontSize: 14, fontWeight: 500,
                  color: colors.white, background: colors.red,
                  border: 'none', borderRadius: 8, cursor: 'pointer',
                  opacity: submitting ? 0.6 : 1,
                }}
              >
                {submitting ? 'Denying...' : 'Confirm Deny'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
