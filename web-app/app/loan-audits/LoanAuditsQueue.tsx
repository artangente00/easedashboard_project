'use client'

import React, { useState, useMemo, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Search, Download, ExternalLink, ClipboardCheck, BarChart3, Users, CheckCircle, Clock, LayoutDashboard, TrendingUp, FileText, Building2, Upload, X } from 'lucide-react'
import Header from '@/components/Header'
import BackButton from '@/components/BackButton'
import LoanAuditBulkOperationsToolbar from '@/components/tools/LoanAuditBulkOperationsToolbar'
import OverviewTab from '@/components/loan-audits/OverviewTab'
import TeamPerformanceTab from '@/components/loan-audits/TeamPerformanceTab'
import ClientPerformanceTab from '@/components/loan-audits/ClientPerformanceTab'
import TimeAnalyticsTab from '@/components/loan-audits/TimeAnalyticsTab'
import FindingsAnalysisTab from '@/components/loan-audits/FindingsAnalysisTab'

// Type definitions for Loan Audit
export interface LoanAudit {
  id: string
  clientId: string
  clientName: string
  clientLogo?: string | null
  status: string
  loanNumber: string
  quarter?: string
  cycleId?: string
  dueDate?: string | null
  assignedTo?: {
    id: string
    name: string
    email: string
  } | null
  reviewedBy?: {
    id: string
    name: string
  } | null
  overallResult?: string | null
  riskScore?: number | null
  complianceScore?: number | null
  findingsCount?: number
  attachmentsCount?: number
  updatedAt: string
  createdAt: string
  completionPercent: number
}

interface Metrics {
  total: number
  statusBreakdown: Record<string, number>
  assigneeWorkload: Record<string, number>
  resultBreakdown: Record<string, number>
  readyForReview: number
  inProgress: number
  approved: number
}

type TabId = 'overview' | 'team-performance' | 'client-performance' | 'time-analytics' | 'findings-analysis' | 'queue' | 'upload-report'

// Status Badge Component
function LoanAuditStatusBadge({ status }: { status: string }) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED':
      case 'COMPLETE':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'IN_PROGRESS':
      case 'UNDER_REVIEW':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
      case 'READY_FOR_REVIEW':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
      case 'NEEDS_REVISION':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      case 'ON_HOLD':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400'
      case 'DRAFT':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }

  return (
    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(status)}`}>
      {status.replace(/_/g, ' ')}
    </span>
  )
}

// Completion Bar Component
function CompletionBar({ percent }: { percent: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
        <div
          className="h-full bg-[#035F9E] transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 min-w-[3rem] text-right">
        {percent}%
      </span>
    </div>
  )
}

// Queue Tab Component
function QueueTab({
  audits,
  loading,
  selectedAuditIds,
  handleSelectAll,
  handleSelectAudit,
  handleRowClick,
  handleViewClient,
  page,
  totalPages,
  setPage,
}: {
  audits: LoanAudit[]
  loading: boolean
  selectedAuditIds: Set<string>
  handleSelectAll: (checked: boolean) => void
  handleSelectAudit: (auditId: string, checked: boolean) => void
  handleRowClick: (audit: LoanAudit) => void
  handleViewClient: (e: React.MouseEvent, clientId: string) => void
  page: number
  totalPages: number
  setPage: (page: number | ((prev: number) => number)) => void
}) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-700/50">
            <tr>
              <th className="px-4 py-3 text-left">
                <input
                  type="checkbox"
                  checked={selectedAuditIds.size === audits.length && audits.length > 0}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="rounded"
                  onClick={(e) => e.stopPropagation()}
                />
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Client</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Loan Number</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Quarter</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Result</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Assigned To</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Findings</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Due Date</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">% Complete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {loading ? (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                  Loading...
                </td>
              </tr>
            ) : audits.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-12 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <ClipboardCheck className="w-16 h-16 text-gray-400 mb-4" />
                    <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">
                      No Loan Audits Found
                    </p>
                    <p className="text-gray-400 dark:text-gray-500 text-sm">
                      Try adjusting your filters to see more results.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              audits.map((audit) => (
                <tr
                  key={audit.id}
                  onClick={() => handleRowClick(audit)}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedAuditIds.has(audit.id)}
                      onChange={(e) => handleSelectAudit(audit.id, e.target.checked)}
                      className="rounded"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {audit.clientLogo && (
                        <img src={audit.clientLogo} alt="" className="w-6 h-6 rounded" />
                      )}
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {audit.clientName}
                      </span>
                      <button
                        onClick={(e) => handleViewClient(e, audit.clientId)}
                        className="text-[#035F9E] hover:text-blue-700 dark:hover:text-blue-400"
                        title="View Client Profile"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white font-medium">
                    {audit.loanNumber}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                    {audit.quarter || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <LoanAuditStatusBadge status={audit.status} />
                  </td>
                  <td className="px-4 py-3">
                    {audit.overallResult ? (
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        audit.overallResult === 'PASS'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                          : audit.overallResult === 'PASS_WITH_FINDINGS'
                          ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                      }`}>
                        {audit.overallResult.replace(/_/g, ' ')}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-sm">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                    {audit.assignedTo?.name || '—'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                    {audit.findingsCount || 0}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                    {audit.dueDate ? new Date(audit.dueDate).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <CompletionBar percent={audit.completionPercent} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            Page {page} of {totalPages}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Previous
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ── GlobalUploadForm ────────────────────────────────────────────────────────
// Upload an audit report from the global Loan Audits page with a client picker.

interface ClientOption { id: string; name: string }

function GlobalUploadForm() {
  const [clients, setClients] = React.useState<ClientOption[]>([])
  const [mloPersons, setMloPersons] = React.useState<Array<{ id: string; first_name: string; last_name: string; nmls_id?: string }>>([])
  const [form, setForm] = React.useState({
    client_id: '',
    loan_number: '',
    auditor_name: '',
    mlo_name: '',
    mlo_person_id: '',
    audit_compliance_date: '',
    findings_summary: '',
  })
  const [file, setFile] = React.useState<File | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [success, setSuccess] = React.useState(false)

  React.useEffect(() => {
    fetch('/api/clients?per_page=500')
      .then(r => r.json())
      .then(d => setClients(d.items || d || []))
      .catch(() => {})
  }, [])

  React.useEffect(() => {
    if (!form.client_id) { setMloPersons([]); return }
    fetch(`/api/clients/${form.client_id}/mlo-persons?per_page=200`)
      .then(r => r.json())
      .then(d => setMloPersons(d.items || []))
      .catch(() => {})
  }, [form.client_id])

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const handleMLOSelect = (personId: string) => {
    const person = mloPersons.find(p => p.id === personId)
    set('mlo_person_id', personId)
    if (person) set('mlo_name', `${person.first_name} ${person.last_name}`)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.client_id) { setError('Please select a client.'); return }
    if (!form.loan_number.trim()) { setError('Loan number is required.'); return }
    if (!form.auditor_name.trim()) { setError('Auditor name is required.'); return }
    setSaving(true); setError(null); setSuccess(false)
    try {
      let report_file_url: string | undefined
      let report_file_name: string | undefined
      if (file) {
        try {
          const uploadRes = await fetch(
            `/api/clients/${form.client_id}/documents/upload?filename=${encodeURIComponent(file.name)}&content_type=${encodeURIComponent(file.type || 'application/octet-stream')}`,
            { method: 'POST' }
          )
          if (uploadRes.ok) {
            const uploadData = await uploadRes.json()
            if (uploadData.presigned_url) {
              await fetch(uploadData.presigned_url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type || 'application/octet-stream' } })
            }
            report_file_url = uploadData.file_path || uploadData.presigned_url?.split('?')[0]
            report_file_name = file.name
          } else {
            report_file_url = `pending:${file.name}`; report_file_name = file.name
          }
        } catch { report_file_url = `pending:${file.name}`; report_file_name = file.name }
      }
      const body = {
        loan_number: form.loan_number, auditor_name: form.auditor_name,
        mlo_name: form.mlo_name || undefined, mlo_person_id: form.mlo_person_id || undefined,
        audit_compliance_date: form.audit_compliance_date || undefined,
        findings_summary: form.findings_summary || undefined,
        report_file_url, report_file_name,
      }
      const res = await fetch(`/api/clients/${form.client_id}/loan-audits`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      })
      if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.error || err.detail || 'Upload failed') }
      setSuccess(true)
      setForm({ client_id: form.client_id, loan_number: '', auditor_name: '', mlo_name: '', mlo_person_id: '', audit_compliance_date: '', findings_summary: '' })
      setFile(null)
    } catch (err: any) { setError(err.message || 'Something went wrong.') }
    finally { setSaving(false) }
  }

  const inputCls = "w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
  const labelCls = "block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1"

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden">
        <div className="bg-[#1B3A5C] px-6 py-4 flex items-center gap-3">
          <Upload className="w-5 h-5 text-white" />
          <h2 className="text-lg font-bold text-white">Upload Audit Report</h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-300 rounded-lg text-sm text-red-700">{error}</div>
          )}
          {success && (
            <div className="p-3 bg-green-50 border border-green-300 rounded-lg text-sm text-green-700">
              ✓ Audit report uploaded successfully.
            </div>
          )}
          {/* Client Selector */}
          <div>
            <label className={labelCls}>Client <span className="text-red-500">*</span></label>
            <select value={form.client_id} onChange={e => { set('client_id', e.target.value); set('mlo_person_id', ''); set('mlo_name', '') }} className={inputCls} required>
              <option value="">Select a client…</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {/* Loan Number */}
          <div>
            <label className={labelCls}>Loan Number <span className="text-red-500">*</span></label>
            <input type="text" value={form.loan_number} onChange={e => set('loan_number', e.target.value)} placeholder="e.g. 2024-001234" className={inputCls} required />
          </div>
          {/* Auditor Name */}
          <div>
            <label className={labelCls}>Auditor Name <span className="text-red-500">*</span></label>
            <input type="text" value={form.auditor_name} onChange={e => set('auditor_name', e.target.value)} placeholder="Name of the auditor" className={inputCls} required />
          </div>
          {/* MLO */}
          <div>
            <label className={labelCls}>MLO Name</label>
            <div className="flex gap-2">
              <input type="text" value={form.mlo_name} onChange={e => { set('mlo_name', e.target.value); set('mlo_person_id', '') }} placeholder="Type MLO name" className={inputCls} />
              {mloPersons.length > 0 && (
                <select value={form.mlo_person_id} onChange={e => handleMLOSelect(e.target.value)} className={inputCls}>
                  <option value="">Select MLO…</option>
                  {mloPersons.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}{p.nmls_id ? ` (${p.nmls_id})` : ''}</option>)}
                </select>
              )}
            </div>
          </div>
          {/* Audit Compliance Date */}
          <div>
            <label className={labelCls}>Audit Compliance Date</label>
            <input type="date" value={form.audit_compliance_date} onChange={e => set('audit_compliance_date', e.target.value)} className={inputCls} />
          </div>
          {/* Findings Summary */}
          <div>
            <label className={labelCls}>Findings Summary</label>
            <textarea value={form.findings_summary} onChange={e => set('findings_summary', e.target.value)} placeholder="Brief summary of audit findings…" rows={4} className={inputCls + " resize-y"} />
          </div>
          {/* File */}
          <div>
            <label className={labelCls}>Report File</label>
            <input type="file" accept=".pdf,.docx,.xlsx" onChange={e => setFile(e.target.files?.[0] ?? null)} className={inputCls + " cursor-pointer"} />
            {file && <p className="text-xs text-teal-600 mt-1">📎 {file.name} ({(file.size / 1024).toFixed(0)} KB)</p>}
            <p className="text-xs text-gray-400 mt-1">Accepted: PDF, DOCX, XLSX</p>
          </div>
          {/* Submit */}
          <button type="submit" disabled={saving} className={`w-full py-2.5 text-sm font-semibold text-white rounded-lg transition-colors ${saving ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#1B3A5C] hover:bg-[#15304e] cursor-pointer'}`}>
            {saving ? 'Uploading…' : 'Upload Report'}
          </button>
        </form>
      </div>
    </div>
  )
}

// ── Main Queue Component ──────────────────────────────────────────────────────

export default function LoanAuditsQueue() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<TabId>('overview')
  const [audits, setAudits] = useState<LoanAudit[]>([])
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedAuditIds, setSelectedAuditIds] = useState<Set<string>>(new Set())
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [assignedToFilter, setAssignedToFilter] = useState<string>('all')
  const [clientFilter, setClientFilter] = useState<string>('all')
  const [cycleFilter, setCycleFilter] = useState<string>('all')
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')

  // Build filters object for tabs
  const filters = useMemo(() => ({
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    clientId: clientFilter !== 'all' ? clientFilter : undefined,
    assignedTo: assignedToFilter !== 'all' ? assignedToFilter : undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
  }), [startDate, endDate, clientFilter, assignedToFilter, statusFilter])

  // Load audits from API (only for queue tab)
  useEffect(() => {
    if (activeTab === 'queue') {
      loadAudits()
    }
  }, [statusFilter, assignedToFilter, clientFilter, cycleFilter, startDate, endDate, page, activeTab])

  const loadAudits = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.append('status', statusFilter)
      if (assignedToFilter !== 'all') params.append('assignedTo', assignedToFilter)
      if (clientFilter !== 'all') params.append('clientId', clientFilter)
      if (cycleFilter !== 'all') params.append('cycleId', cycleFilter)
      if (startDate) params.append('startDate', startDate)
      if (endDate) params.append('endDate', endDate)
      if (searchQuery) params.append('search', searchQuery)
      params.append('page', page.toString())
      params.append('limit', '50')
      params.append('includeMetrics', 'true')

      const response = await fetch(`/api/loan-audits/all?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setAudits(data.audits || [])
        setMetrics(data.metrics || null)
        if (data.pagination) {
          setTotalPages(data.pagination.totalPages || 1)
        }
      } else {
        console.error('Error loading loan audits:', await response.text())
        setAudits([])
      }
    } catch (error) {
      console.error('Error loading loan audits:', error)
      setAudits([])
    } finally {
      setLoading(false)
    }
  }

  // Get unique values for filters
  const allStatuses = useMemo(() => {
    const statuses = new Set(audits.map(a => a.status))
    return Array.from(statuses).sort()
  }, [audits])

  const allAssignedTo = useMemo(() => {
    const assigned = new Set(audits.map(a => a.assignedTo?.id).filter(Boolean))
    return Array.from(assigned)
  }, [audits])

  const allClients = useMemo(() => {
    const clients = new Set(audits.map(a => a.clientId))
    return Array.from(clients)
  }, [audits])

  const allCycles = useMemo(() => {
    const cycles = new Set(audits.map(a => a.cycleId).filter(Boolean))
    return Array.from(cycles)
  }, [audits])

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedAuditIds(new Set(audits.map(a => a.id)))
    } else {
      setSelectedAuditIds(new Set())
    }
  }

  const handleSelectAudit = (auditId: string, checked: boolean) => {
    const newSelected = new Set(selectedAuditIds)
    if (checked) {
      newSelected.add(auditId)
    } else {
      newSelected.delete(auditId)
    }
    setSelectedAuditIds(newSelected)
  }

  const handleExport = () => {
    // Create CSV
    const headers = ['Client', 'Loan Number', 'Status', 'Assigned To', 'Due Date', 'Completion %', 'Findings', 'Updated']
    const rows = audits.map(audit => [
      audit.clientName,
      audit.loanNumber,
      audit.status,
      audit.assignedTo?.name || 'Unassigned',
      audit.dueDate || '',
      `${audit.completionPercent}%`,
      audit.findingsCount || 0,
      new Date(audit.updatedAt).toLocaleDateString(),
    ])

    const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `loan-audits-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Reload when search changes (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (page === 1 && activeTab === 'queue') {
        loadAudits()
      } else if (activeTab === 'queue') {
        setPage(1) // Reset to first page when search changes
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery, activeTab])

  const handleRowClick = async (audit: LoanAudit) => {
    // Navigate to client profile with loan audits service order open and auditId
    router.push(`/clients/${audit.clientId}/services/loan-audits?auditId=${audit.id}`)
  }

  const handleViewClient = (e: React.MouseEvent, clientId: string) => {
    e.stopPropagation()
    router.push(`/clients/${clientId}`)
  }

  const tabs = [
    { id: 'overview' as TabId, name: 'Overview', icon: LayoutDashboard },
    { id: 'team-performance' as TabId, name: 'Team Performance', icon: Users },
    { id: 'client-performance' as TabId, name: 'Client Performance', icon: Building2 },
    { id: 'time-analytics' as TabId, name: 'Time Analytics', icon: TrendingUp },
    { id: 'findings-analysis' as TabId, name: 'Findings Analysis', icon: FileText },
    { id: 'queue' as TabId, name: 'Queue', icon: ClipboardCheck },
    { id: 'upload-report' as TabId, name: 'Upload Report', icon: Upload },
  ]

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewTab filters={filters} />
      case 'team-performance':
        return <TeamPerformanceTab filters={filters} />
      case 'client-performance':
        return <ClientPerformanceTab filters={filters} />
      case 'time-analytics':
        return <TimeAnalyticsTab filters={filters} />
      case 'findings-analysis':
        return <FindingsAnalysisTab filters={filters} />
      case 'queue':
        return (
          <div className="space-y-6">
            {/* Bulk Operations Toolbar */}
            {selectedAuditIds.size > 0 && (
              <LoanAuditBulkOperationsToolbar
                selectedAuditIds={Array.from(selectedAuditIds)}
                clientId={clientFilter !== 'all' ? clientFilter : undefined}
                onOperationComplete={() => {
                  loadAudits()
                  setSelectedAuditIds(new Set())
                }}
                onClearSelection={() => setSelectedAuditIds(new Set())}
              />
            )}

            {/* Filter Row */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search loans..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <select
                  value={clientFilter}
                  onChange={(e) => {
                    setClientFilter(e.target.value)
                    setPage(1)
                  }}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                >
                  <option value="all">All Clients</option>
                  {allClients.map(clientId => {
                    const client = audits.find(a => a.clientId === clientId)
                    return client ? (
                      <option key={clientId} value={clientId}>{client.clientName}</option>
                    ) : null
                  })}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value)
                    setPage(1)
                  }}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                >
                  <option value="all">All Statuses</option>
                  {allStatuses.map(status => (
                    <option key={status} value={status}>{status.replace(/_/g, ' ')}</option>
                  ))}
                </select>
                <select
                  value={assignedToFilter}
                  onChange={(e) => {
                    setAssignedToFilter(e.target.value)
                    setPage(1)
                  }}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                >
                  <option value="all">All Assignees</option>
                  {allAssignedTo.map(assigneeId => {
                    const audit = audits.find(a => a.assignedTo?.id === assigneeId)
                    return audit?.assignedTo ? (
                      <option key={assigneeId} value={assigneeId}>{audit.assignedTo.name}</option>
                    ) : null
                  })}
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <select
                  value={cycleFilter}
                  onChange={(e) => {
                    setCycleFilter(e.target.value)
                    setPage(1)
                  }}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                >
                  <option value="all">All Cycles</option>
                  {allCycles.map(cycleId => {
                    const audit = audits.find(a => a.cycleId === cycleId)
                    return audit?.quarter ? (
                      <option key={cycleId} value={cycleId}>{audit.quarter}</option>
                    ) : null
                  })}
                </select>
                <input
                  type="date"
                  placeholder="Start Date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value)
                    setPage(1)
                  }}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
                <input
                  type="date"
                  placeholder="End Date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value)
                    setPage(1)
                  }}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>

            {/* Queue Table */}
            <QueueTab
              audits={audits}
              loading={loading}
              selectedAuditIds={selectedAuditIds}
              handleSelectAll={handleSelectAll}
              handleSelectAudit={handleSelectAudit}
              handleRowClick={handleRowClick}
              handleViewClient={handleViewClient}
              page={page}
              totalPages={totalPages}
              setPage={setPage}
            />
          </div>
        )
      case 'upload-report':
        return <GlobalUploadForm />
      default:
        return null
    }
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header 
        title="Loan Audits" 
        subtitle="Centralized management for all loan audits across all clients"
      />
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="space-y-6">
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Loan Audits Management</h1>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Centralized management for all loan audits across all clients. Click any audit to view details and make updates.
              </p>
            </div>
            {activeTab === 'queue' && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExport}
                  className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Export CSV
                </button>
              </div>
            )}
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="flex space-x-8 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap flex items-center gap-2 ${
                      activeTab === tab.id
                        ? 'border-[#035F9E] text-[#035F9E] dark:text-blue-400'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.name}
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="mt-6">
            {renderTabContent()}
          </div>
        </div>
      </div>
    </div>
  )
}
