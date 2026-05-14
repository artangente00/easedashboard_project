'use client'

import { useState, useEffect, useCallback } from 'react'
import { Loader2, Check, X, Clock } from 'lucide-react'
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

interface TimeEntry {
  id: string
  employee_id: string
  employee_name: string
  date: string
  hours: number
  project_client: string | null
  description: string | null
  status: string
}

export default function TimeApprovalsView() {
  const [entries, setEntries] = useState<TimeEntry[]>([])
  const [loading, setLoading] = useState(true)

  const loadEntries = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/hr/time-entries?status=SUBMITTED')
      if (!res.ok) throw new Error('Failed to fetch time entries')
      const data = await res.json()
      // Normalize: handle both array and {entries: [...]} shapes
      const list: TimeEntry[] = Array.isArray(data) ? data : (data.entries || data.timeEntries || [])
      setEntries(list)
    } catch (err) {
      console.error(err)
      toastError('Failed to load time entries')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadEntries() }, [loadEntries])

  const handleApprove = async (id: string) => {
    try {
      const res = await fetch(`/api/hr/time-entries/${id}/approve`, { method: 'POST' })
      if (!res.ok) throw new Error('Failed to approve')
      setEntries(prev => prev.filter(e => e.id !== id))
      toastSuccess('Time entry approved')
    } catch (err) {
      toastError('Failed to approve time entry')
    }
  }

  const handleDeny = async (id: string) => {
    try {
      const res = await fetch(`/api/hr/time-entries/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'DRAFT' }),
      })
      if (!res.ok) throw new Error('Failed to deny')
      setEntries(prev => prev.filter(e => e.id !== id))
      toastSuccess('Time entry returned to draft')
    } catch (err) {
      toastError('Failed to deny time entry')
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 256 }}>
        <Loader2 style={{ width: 32, height: 32, color: colors.blue, animation: 'spin 1s linear infinite' }} />
        <span style={{ marginLeft: 12, color: colors.gray500 }}>Loading pending time entries...</span>
      </div>
    )
  }

  const totalHours = entries.reduce((sum, e) => sum + (e.hours || 0), 0)

  // Group by employee name
  const grouped: Record<string, TimeEntry[]> = {}
  for (const entry of entries) {
    const name = entry.employee_name || 'Unknown'
    if (!grouped[name]) grouped[name] = []
    grouped[name].push(entry)
  }

  const thStyle: React.CSSProperties = {
    padding: '10px 16px',
    textAlign: 'left',
    fontSize: 11,
    fontWeight: 500,
    color: colors.gray500,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    background: colors.gray50,
    borderBottom: `1px solid ${colors.gray200}`,
  }

  const tdStyle: React.CSSProperties = {
    padding: '12px 16px',
    fontSize: 14,
    color: colors.gray600,
    borderBottom: `1px solid ${colors.gray200}`,
    verticalAlign: 'middle',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div style={{ background: colors.white, borderRadius: 8, boxShadow: '0 4px 6px rgba(0,0,0,0.07)', padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: 13, color: colors.gray500, margin: 0 }}>Pending Entries</p>
              <p style={{ fontSize: 32, fontWeight: 700, color: colors.navy, margin: '4px 0 0 0' }}>{entries.length}</p>
            </div>
            <Clock style={{ width: 40, height: 40, color: colors.orange }} />
          </div>
        </div>
        <div style={{ background: colors.white, borderRadius: 8, boxShadow: '0 4px 6px rgba(0,0,0,0.07)', padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: 13, color: colors.gray500, margin: 0 }}>Total Hours Pending</p>
              <p style={{ fontSize: 32, fontWeight: 700, color: colors.navy, margin: '4px 0 0 0' }}>{totalHours.toFixed(1)}</p>
            </div>
            <Clock style={{ width: 40, height: 40, color: colors.teal }} />
          </div>
        </div>
      </div>

      {entries.length === 0 ? (
        <div style={{ background: colors.white, borderRadius: 8, boxShadow: '0 4px 6px rgba(0,0,0,0.07)', padding: 48, textAlign: 'center' }}>
          <Clock style={{ width: 48, height: 48, color: colors.gray400, margin: '0 auto 16px' }} />
          <p style={{ fontSize: 16, fontWeight: 500, color: colors.gray500 }}>No pending time approvals</p>
          <p style={{ fontSize: 14, color: colors.gray400, marginTop: 8 }}>All time entries have been reviewed.</p>
        </div>
      ) : (
        Object.entries(grouped).map(([employeeName, empEntries]) => (
          <div key={employeeName} style={{ background: colors.white, borderRadius: 8, boxShadow: '0 4px 6px rgba(0,0,0,0.07)', overflow: 'hidden' }}>
            {/* Group header */}
            <div style={{ padding: '12px 16px', background: colors.gray50, borderBottom: `1px solid ${colors.gray200}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 600, color: colors.navy, fontSize: 15 }}>{employeeName}</span>
              <span style={{ fontSize: 13, color: colors.gray500 }}>
                {empEntries.length} {empEntries.length === 1 ? 'entry' : 'entries'} • {empEntries.reduce((s, e) => s + (e.hours || 0), 0).toFixed(1)}h
              </span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={thStyle}>Date</th>
                  <th style={thStyle}>Hours</th>
                  <th style={thStyle}>Project / Client</th>
                  <th style={thStyle}>Description</th>
                  <th style={{ ...thStyle, textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {empEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td style={tdStyle}>{entry.date ? new Date(entry.date).toLocaleDateString() : '-'}</td>
                    <td style={{ ...tdStyle, fontWeight: 600, color: colors.navy }}>{entry.hours}</td>
                    <td style={tdStyle}>{entry.project_client || '-'}</td>
                    <td style={{ ...tdStyle, maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {entry.description || '-'}
                    </td>
                    <td style={{ ...tdStyle, textAlign: 'center' }}>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                        <button
                          onClick={() => handleApprove(entry.id)}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            padding: '6px 12px', fontSize: 13, fontWeight: 500,
                            background: colors.green, color: colors.white,
                            border: 'none', borderRadius: 6, cursor: 'pointer',
                          }}
                        >
                          <Check style={{ width: 14, height: 14 }} /> Approve
                        </button>
                        <button
                          onClick={() => handleDeny(entry.id)}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            padding: '6px 12px', fontSize: 13, fontWeight: 500,
                            background: colors.white, color: colors.red,
                            border: `1px solid #FECACA`, borderRadius: 6, cursor: 'pointer',
                          }}
                        >
                          <X style={{ width: 14, height: 14 }} /> Deny
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}
    </div>
  )
}
