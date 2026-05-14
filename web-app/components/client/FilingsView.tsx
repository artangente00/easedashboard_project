'use client'

import { useState, useEffect } from 'react'
import { FileText, RefreshCw, AlertCircle, CheckCircle, Clock, XCircle } from 'lucide-react'
import { apiClient } from '@/lib/api-client'
import ClientTabHeader, { clientSecondaryButtonStyle } from './ClientTabHeader'

interface FilingsViewProps {
  clientId: string
}

interface Filing {
  id: string
  client_id: string
  state?: string
  filing_type?: string
  period?: string
  year?: number
  quarter?: number
  status?: string
  due_date?: string
  filed_date?: string
  notes?: string
  created_at: string
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  filed:      { label: 'Filed',       color: 'bg-green-100 text-green-800',  icon: <CheckCircle size={12} /> },
  accepted:   { label: 'Accepted',    color: 'bg-green-100 text-green-800',  icon: <CheckCircle size={12} /> },
  pending:    { label: 'Pending',     color: 'bg-amber-100 text-amber-800',  icon: <Clock size={12} /> },
  in_progress:{ label: 'In Progress', color: 'bg-blue-100 text-blue-800',    icon: <Clock size={12} /> },
  overdue:    { label: 'Overdue',     color: 'bg-red-100 text-red-800',      icon: <XCircle size={12} /> },
  rejected:   { label: 'Rejected',    color: 'bg-red-100 text-red-800',      icon: <XCircle size={12} /> },
  not_started:{ label: 'Not Started', color: 'bg-gray-100 text-gray-600',    icon: <FileText size={12} /> },
}

function StatusBadge({ status }: { status?: string }) {
  const key = (status || 'not_started').toLowerCase().replace(/\s+/g, '_')
  const cfg = STATUS_CONFIG[key] ?? { label: 'Not Started', color: 'bg-gray-100 text-gray-600', icon: null }
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${cfg.color}`}>
      {cfg.icon}
      {cfg.label}
    </span>
  )
}

function formatDate(d?: string) {
  if (!d) return '—'
  try { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) }
  catch { return d }
}

export default function FilingsView({ clientId }: FilingsViewProps) {
  const [filings, setFilings] = useState<Filing[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchFilings = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await apiClient('/state-filings', { params: { client_id: clientId } })
      const items = Array.isArray(data) ? data : (data.items || [])
      setFilings(items)
    } catch (err: any) {
      setError(err?.message || 'Failed to load filings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchFilings() }, [clientId])

  return (
    <div className="w-full">
      <ClientTabHeader
        title="State Filings"
        subtitle="MCR, annual reports, and state regulatory filings"
        actions={
          <button onClick={fetchFilings} style={clientSecondaryButtonStyle}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        }
      />
      <div style={{ padding: 24 }} className="space-y-6">
      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#2E75B6]" />
        </div>
      ) : error ? (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          <AlertCircle size={16} />
          <span className="text-sm">{error}</span>
        </div>
      ) : filings.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <FileText size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium text-gray-500">No filings on record</p>
          <p className="text-sm mt-1">State filings will appear here once submitted</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 font-semibold text-gray-600">State</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Filing Type</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Period</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Due Date</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Filed Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filings.map((filing) => (
                <tr key={filing.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{filing.state || '—'}</td>
                  <td className="px-4 py-3 text-gray-700">{filing.filing_type || '—'}</td>
                  <td className="px-4 py-3 text-gray-500">
                    {filing.period || (filing.year ? `${filing.year}${filing.quarter ? ` Q${filing.quarter}` : ''}` : '—')}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={filing.status} /></td>
                  <td className="px-4 py-3 text-gray-500 tabular-nums">{formatDate(filing.due_date)}</td>
                  <td className="px-4 py-3 text-gray-500 tabular-nums">{formatDate(filing.filed_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-2 border-t border-gray-100 text-xs text-gray-400">
            {filings.length} filing{filings.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}
      </div>
    </div>
  )
}
