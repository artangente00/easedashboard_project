'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Download, Upload, X, ClipboardCheck, FileText, ExternalLink, ChevronRight } from 'lucide-react'
import LoanAuditDetailView from '@/components/tools/LoanAuditDetailView'
import ClientTabHeader, { clientPrimaryButtonStyle } from './ClientTabHeader'

// ── EASE design tokens ─────────────────────────────────────────────
const T = {
  navy:   '#1B3A5C',
  blue:   '#035F9E',
  teal:   '#4BACC6',
  green:  '#28A745',
  orange: '#F5A623',
  red:    '#DC3545',
  gray50: '#F9FAFB',
  gray100:'#F3F4F6',
  gray200:'#E5E7EB',
  gray400:'#9CA3AF',
  gray500:'#6B7280',
  gray700:'#374151',
  gray900:'#111827',
}

// ── Types ──────────────────────────────────────────────────────────

interface MLOPerson {
  id: string
  first_name: string
  last_name: string
  nmls_id?: string
}

interface LoanAudit {
  id: string
  loan_number: string
  auditor_name?: string
  mlo_name?: string
  mlo_person_id?: string
  audit_compliance_date?: string
  upload_date?: string
  findings_summary?: string
  report_file_url?: string
  report_file_name?: string
  status?: string
}

interface LoanAuditTabProps {
  clientId: string
}

// ── Helpers ────────────────────────────────────────────────────────

function fmtDate(iso?: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function truncate(s?: string, n = 60): string {
  if (!s) return '—'
  return s.length > n ? s.slice(0, n) + '…' : s
}

// ── Empty state ────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '60px 24px', gap: 12,
    }}>
      <ClipboardCheck style={{ width: 48, height: 48, color: T.gray200 }} />
      <p style={{ fontSize: 15, color: T.gray500, margin: 0, fontWeight: 500 }}>
        No audit reports uploaded yet
      </p>
      <p style={{ fontSize: 13, color: T.gray400, margin: 0 }}>
        Click "Upload Report" to add the first audit PDF for this client.
      </p>
    </div>
  )
}

// ── Upload Panel ───────────────────────────────────────────────────

interface UploadPanelProps {
  clientId: string
  mloPersons: MLOPerson[]
  onClose: () => void
  onSuccess: () => void
}

interface TeamMember {
  id: string
  full_name?: string | null
  name?: string | null
  email: string
}

function UploadPanel({ clientId, mloPersons, onClose, onSuccess }: UploadPanelProps) {
  const [form, setForm] = useState({
    loan_number: '',
    auditor_name: '',
    mlo_name: '',
    mlo_person_id: '',
    audit_compliance_date: '',
    findings_summary: '',
  })
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Source data for dropdowns
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [loanOfficers, setLoanOfficers] = useState<MLOPerson[]>([])

  // UI state — when user picks "Other / custom", reveal a free-text input
  const [auditorMode, setAuditorMode] = useState<'select' | 'custom'>('select')
  const [mloMode, setMloMode] = useState<'select' | 'custom'>('select')

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  // Load EASE team members (for Auditor dropdown)
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/admin/team-members')
        if (!res.ok) return
        const data = await res.json()
        const list: TeamMember[] = Array.isArray(data) ? data : (data?.items ?? data?.teamMembers ?? [])
        if (!cancelled) setTeamMembers(list)
      } catch { /* non-critical */ }
    })()
    return () => { cancelled = true }
  }, [])

  // Load client's people — filter to Loan Officer / LO Assistant for the MLO dropdown.
  // Falls back to the mloPersons prop (from the legacy /mlo-persons route) if /people is empty.
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(`/api/clients/${clientId}/people`)
        if (!res.ok) return
        const data = await res.json()
        const list: any[] = Array.isArray(data) ? data : (data?.items ?? [])
        const los: MLOPerson[] = list
          .filter(p => p?.role === 'Loan Officer' || p?.role === 'LO Assistant')
          .map(p => {
            const full = (p.fullName || p.full_name || '').trim()
            const [first = '', ...rest] = full.split(/\s+/)
            return {
              id: String(p.id),
              first_name: first,
              last_name: rest.join(' '),
              nmls_id: p.nmlsId || p.nmls_id || undefined,
            } as MLOPerson
          })
        if (!cancelled) setLoanOfficers(los.length > 0 ? los : mloPersons)
      } catch {
        if (!cancelled) setLoanOfficers(mloPersons)
      }
    })()
    return () => { cancelled = true }
  }, [clientId, mloPersons])

  const teamMemberLabel = (m: TeamMember) => (m.full_name || m.name || m.email).trim()

  const handleAuditorSelect = (value: string) => {
    if (value === '__custom__') {
      setAuditorMode('custom')
      set('auditor_name', '')
      return
    }
    const member = teamMembers.find(m => m.id === value)
    if (member) set('auditor_name', teamMemberLabel(member))
  }

  const handleMLOSelect = (personId: string) => {
    if (personId === '__custom__') {
      setMloMode('custom')
      set('mlo_name', '')
      set('mlo_person_id', '')
      return
    }
    const person = loanOfficers.find(p => p.id === personId)
    set('mlo_person_id', personId)
    if (person) set('mlo_name', `${person.first_name} ${person.last_name}`.trim())
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.loan_number.trim()) { setError('Loan number is required.'); return }
    if (!form.auditor_name.trim()) { setError('Auditor name is required.'); return }
    setSaving(true)
    setError(null)

    try {
      // If there's a file, get a presigned URL first via the documents upload API
      let report_file_url: string | undefined
      let report_file_name: string | undefined

      if (file) {
        try {
          const uploadRes = await fetch(
            `/api/clients/${clientId}/documents/upload?filename=${encodeURIComponent(file.name)}&content_type=${encodeURIComponent(file.type || 'application/octet-stream')}`,
            { method: 'POST' }
          )
          if (uploadRes.ok) {
            const uploadData = await uploadRes.json()
            // uploadData should have presigned_url and file_path / file_url
            if (uploadData.presigned_url) {
              await fetch(uploadData.presigned_url, {
                method: 'PUT',
                body: file,
                headers: { 'Content-Type': file.type || 'application/octet-stream' },
              })
            }
            report_file_url = uploadData.file_path || uploadData.presigned_url?.split('?')[0]
            report_file_name = file.name
          } else {
            // Fallback: store filename, mark upload pending
            report_file_url = `pending:${file.name}`
            report_file_name = file.name
          }
        } catch {
          report_file_url = `pending:${file.name}`
          report_file_name = file.name
        }
      }

      const body: Record<string, string | undefined> = {
        loan_number: form.loan_number,
        auditor_name: form.auditor_name,
        mlo_name: form.mlo_name || undefined,
        mlo_person_id: form.mlo_person_id || undefined,
        audit_compliance_date: form.audit_compliance_date || undefined,
        findings_summary: form.findings_summary || undefined,
        report_file_url,
        report_file_name,
      }

      const res = await fetch(`/api/clients/${clientId}/loan-audits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        // Prefer the specific backend detail over the generic wrapper message
        // so errors like "UndefinedColumnError: column ... does not exist" or
        // Pydantic field validation messages surface to the user.
        const msg =
          (typeof err.detail === 'string' && err.detail) ||
          (Array.isArray(err.detail) && err.detail.map((d: any) => `${d.loc?.join('.')}: ${d.msg}`).join('; ')) ||
          err.error ||
          'Upload failed'
        throw new Error(msg)
      }

      onSuccess()
    } catch (err: any) {
      setError(err.message || 'Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '8px 10px', fontSize: 13,
    border: `1px solid ${T.gray200}`, borderRadius: 6,
    outline: 'none', boxSizing: 'border-box',
    fontFamily: 'inherit', color: T.gray900,
    background: 'white',
  }

  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: 12, fontWeight: 600,
    color: T.gray700, marginBottom: 4, textTransform: 'uppercase',
    letterSpacing: '0.04em',
  }

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)',
          zIndex: 1000,
        }}
      />
      {/* Slide-out panel */}
      <div style={{
        position: 'fixed', top: 0, right: 0, bottom: 0,
        width: 480, background: 'white', zIndex: 1001,
        display: 'flex', flexDirection: 'column',
        boxShadow: '-4px 0 24px rgba(0,0,0,0.15)',
        overflowY: 'auto',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '20px 24px', borderBottom: `1px solid ${T.gray200}`,
          background: T.navy, flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Upload style={{ width: 18, height: 18, color: 'white' }} />
            <span style={{ fontSize: 16, fontWeight: 700, color: 'white' }}>Upload Audit Report</span>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer',
              color: 'rgba(255,255,255,0.7)', padding: 4, display: 'flex',
              borderRadius: 4,
            }}
          >
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18, flex: 1 }}>
          {error && (
            <div style={{
              padding: '10px 14px', background: '#FEF2F2', border: `1px solid ${T.red}`,
              borderRadius: 6, fontSize: 13, color: T.red,
            }}>
              {error}
            </div>
          )}

          {/* Loan Number */}
          <div>
            <label style={labelStyle}>Loan Number <span style={{ color: T.red }}>*</span></label>
            <input
              type="text"
              value={form.loan_number}
              onChange={e => set('loan_number', e.target.value)}
              placeholder="e.g. 2024-001234"
              style={inputStyle}
              required
            />
          </div>

          {/* Auditor Name — dropdown from EASE team members, with custom fallback */}
          <div>
            <label style={labelStyle}>Auditor Name <span style={{ color: T.red }}>*</span></label>
            {auditorMode === 'select' ? (
              <select
                value={
                  teamMembers.find(m => teamMemberLabel(m) === form.auditor_name)?.id ?? ''
                }
                onChange={e => handleAuditorSelect(e.target.value)}
                style={{ ...inputStyle, color: form.auditor_name ? T.gray900 : T.gray400, appearance: 'auto', cursor: 'pointer' }}
                required
              >
                <option value="">Select an EASE team member…</option>
                {teamMembers.map(m => (
                  <option key={m.id} value={m.id}>{teamMemberLabel(m)}</option>
                ))}
                <option value="__custom__">Other — type a custom name…</option>
              </select>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  value={form.auditor_name}
                  onChange={e => set('auditor_name', e.target.value)}
                  placeholder="Name of the auditor"
                  style={{ ...inputStyle, flex: 1 }}
                  required
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => { setAuditorMode('select'); set('auditor_name', '') }}
                  style={{ padding: '6px 10px', fontSize: 12, color: T.blue, background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  ← Pick from list
                </button>
              </div>
            )}
          </div>

          {/* MLO Name — dropdown from client's Loan Officers, with custom fallback */}
          <div>
            <label style={labelStyle}>MLO Name</label>
            {mloMode === 'select' ? (
              <select
                value={form.mlo_person_id}
                onChange={e => handleMLOSelect(e.target.value)}
                style={{ ...inputStyle, color: form.mlo_person_id ? T.gray900 : T.gray400, appearance: 'auto', cursor: 'pointer' }}
              >
                <option value="">
                  {loanOfficers.length === 0
                    ? 'No LOs on file — choose "Other" to type one'
                    : 'Select a Loan Officer…'}
                </option>
                {loanOfficers.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.first_name} {p.last_name}{p.nmls_id ? ` (${p.nmls_id})` : ''}
                  </option>
                ))}
                <option value="__custom__">Other — type a custom name…</option>
              </select>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  value={form.mlo_name}
                  onChange={e => { set('mlo_name', e.target.value); set('mlo_person_id', '') }}
                  placeholder="Type MLO name"
                  style={{ ...inputStyle, flex: 1 }}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => { setMloMode('select'); set('mlo_name', ''); set('mlo_person_id', '') }}
                  style={{ padding: '6px 10px', fontSize: 12, color: T.blue, background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  ← Pick from list
                </button>
              </div>
            )}
          </div>

          {/* Audit Compliance Date */}
          <div>
            <label style={labelStyle}>Audit Compliance Date</label>
            <input
              type="date"
              value={form.audit_compliance_date}
              onChange={e => set('audit_compliance_date', e.target.value)}
              style={inputStyle}
            />
          </div>

          {/* Findings Summary */}
          <div>
            <label style={labelStyle}>Findings Summary</label>
            <textarea
              value={form.findings_summary}
              onChange={e => set('findings_summary', e.target.value)}
              placeholder="Brief summary of audit findings…"
              rows={4}
              style={{ ...inputStyle, resize: 'vertical', lineHeight: '1.5' }}
            />
          </div>

          {/* Report File */}
          <div>
            <label style={labelStyle}>Report File</label>
            <input
              type="file"
              accept=".pdf,.docx,.xlsx"
              onChange={e => setFile(e.target.files?.[0] ?? null)}
              style={{ ...inputStyle, padding: '6px 8px', cursor: 'pointer' }}
            />
            {file && (
              <p style={{ fontSize: 12, color: T.teal, marginTop: 4 }}>
                <FileText style={{ width: 12, height: 12, display: 'inline', marginRight: 4 }} />
                {file.name} ({(file.size / 1024).toFixed(0)} KB)
              </p>
            )}
            <p style={{ fontSize: 11, color: T.gray400, marginTop: 4 }}>
              Accepted: PDF, DOCX, XLSX
            </p>
          </div>

          {/* Submit */}
          <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                flex: 1, padding: '10px 0', fontSize: 14, fontWeight: 600,
                background: saving ? T.gray400 : T.blue, color: 'white',
                border: 'none', borderRadius: 6, cursor: saving ? 'not-allowed' : 'pointer',
              }}
            >
              {saving ? 'Uploading…' : 'Upload Report'}
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '10px 20px', fontSize: 14, fontWeight: 500,
                background: 'white', color: T.gray700,
                border: `1px solid ${T.gray200}`, borderRadius: 6, cursor: 'pointer',
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </>
  )
}

// ── Main LoanAuditTab ──────────────────────────────────────────────

export default function LoanAuditTab({ clientId }: LoanAuditTabProps) {
  const [audits, setAudits] = useState<LoanAudit[]>([])
  const [mloPersons, setMloPersons] = useState<MLOPerson[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showUpload, setShowUpload] = useState(false)
  const [selectedAuditId, setSelectedAuditId] = useState<string | null>(null)

  const fetchAudits = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/clients/${clientId}/loan-audits`)
      if (!res.ok) throw new Error('Failed to load audits')
      const data = await res.json()
      setAudits(Array.isArray(data) ? data : (data?.items ?? data?.audits ?? data?.data ?? []))
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [clientId])

  const fetchMLOPersons = useCallback(async () => {
    try {
      const res = await fetch(`/api/clients/${clientId}/mlo-persons?per_page=200`)
      if (res.ok) {
        const data = await res.json()
        setMloPersons(data.items || [])
      }
    } catch {
      // non-fatal
    }
  }, [clientId])

  useEffect(() => {
    fetchAudits()
    fetchMLOPersons()
  }, [fetchAudits, fetchMLOPersons])

  const handleUploadSuccess = () => {
    setShowUpload(false)
    fetchAudits()
  }

  const thStyle: React.CSSProperties = {
    padding: '10px 14px', textAlign: 'left', fontSize: 11,
    fontWeight: 700, color: T.gray500, textTransform: 'uppercase',
    letterSpacing: '0.05em', borderBottom: `2px solid ${T.gray200}`,
    background: T.gray50, whiteSpace: 'nowrap',
  }

  const tdStyle: React.CSSProperties = {
    padding: '12px 14px', fontSize: 13, color: T.gray700,
    borderBottom: `1px solid ${T.gray100}`, verticalAlign: 'top',
  }

  return (
    <div className="w-full" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      <ClientTabHeader
        title="Loan Audit Reports"
        subtitle="Upload and review loan file audits"
        actions={
          <button onClick={() => setShowUpload(true)} style={clientPrimaryButtonStyle}>
            <Upload size={15} />
            Upload Report
          </button>
        }
      />
      <div style={{ padding: 24 }}>
      {/* Content */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '48px 0', color: T.gray400, fontSize: 14 }}>
          Loading audits…
        </div>
      ) : error ? (
        <div style={{
          padding: '24px', background: '#FEF2F2', borderRadius: 8,
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
        }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: T.red, margin: 0 }}>{error}</p>
          <button
            onClick={() => { setError(null); fetchAudits() }}
            style={{
              padding: '8px 20px', fontSize: 13, fontWeight: 600,
              background: T.navy, color: 'white',
              border: 'none', borderRadius: 6, cursor: 'pointer',
            }}
          >
            Retry
          </button>
        </div>
      ) : audits.length === 0 ? (
        <EmptyState />
      ) : (
        <div style={{
          background: 'white', borderRadius: 8,
          border: `1px solid ${T.gray200}`, overflow: 'hidden',
        }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={thStyle}>Loan #</th>
                  <th style={thStyle}>MLO</th>
                  <th style={thStyle}>Auditor</th>
                  <th style={thStyle}>Compliance Date</th>
                  <th style={thStyle}>Upload Date</th>
                  <th style={thStyle}>Findings</th>
                  <th style={{ ...thStyle, textAlign: 'center' }}>Report</th>
                </tr>
              </thead>
              <tbody>
                {audits.map(audit => (
                  <tr
                    key={audit.id}
                    style={{ background: 'white', cursor: 'pointer' }}
                    onClick={() => setSelectedAuditId(audit.id)}
                    onMouseEnter={e => (e.currentTarget.style.background = T.gray50)}
                    onMouseLeave={e => (e.currentTarget.style.background = 'white')}
                  >
                    <td style={{ ...tdStyle, fontWeight: 600, color: T.blue }}>
                      {audit.loan_number}
                      <ChevronRight style={{ width: 12, height: 12, display: 'inline', marginLeft: 4, opacity: 0.5 }} />
                    </td>
                    <td style={tdStyle}>
                      {audit.mlo_person_id ? (
                        <a
                          href={`/clients/${clientId}?tab=people`}
                          style={{ color: T.blue, textDecoration: 'none', fontWeight: 500 }}
                        >
                          {audit.mlo_name || '—'}
                          <ExternalLink style={{ width: 11, height: 11, marginLeft: 4, opacity: 0.6 }} />
                        </a>
                      ) : (
                        audit.mlo_name || '—'
                      )}
                    </td>
                    <td style={tdStyle}>{audit.auditor_name || '—'}</td>
                    <td style={tdStyle}>{fmtDate(audit.audit_compliance_date)}</td>
                    <td style={tdStyle}>{fmtDate(audit.upload_date)}</td>
                    <td style={{ ...tdStyle, maxWidth: 220 }}>
                      <span title={audit.findings_summary || undefined}>
                        {truncate(audit.findings_summary, 80)}
                      </span>
                    </td>
                    <td style={{ ...tdStyle, textAlign: 'center' }}>
                      {audit.report_file_url && !audit.report_file_url.startsWith('pending:') ? (
                        <a
                          href={audit.report_file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={audit.report_file_name || 'Download report'}
                          style={{
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                            width: 30, height: 30, borderRadius: 6,
                            background: T.gray100, color: T.navy,
                            border: `1px solid ${T.gray200}`,
                          }}
                        >
                          <Download style={{ width: 14, height: 14 }} />
                        </a>
                      ) : audit.report_file_name ? (
                        <span
                          title={`Upload pending: ${audit.report_file_name}`}
                          style={{ fontSize: 11, color: T.orange }}
                        >
                          Pending
                        </span>
                      ) : (
                        <span style={{ color: T.gray400, fontSize: 12 }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload slide-out */}
      {showUpload && (
        <UploadPanel
          clientId={clientId}
          mloPersons={mloPersons}
          onClose={() => setShowUpload(false)}
          onSuccess={handleUploadSuccess}
        />
      )}

      {/* Loan Audit Detail slide-out */}
      {selectedAuditId && (
        <>
          {/* Backdrop */}
          <div
            onClick={() => setSelectedAuditId(null)}
            style={{
              position: 'fixed', inset: 0,
              background: 'rgba(0,0,0,0.4)',
              zIndex: 1000,
            }}
          />
          {/* Full-height slide-out panel */}
          <div style={{
            position: 'fixed', top: 0, right: 0, bottom: 0,
            width: 'min(1200px, 90vw)',
            background: T.gray50,
            zIndex: 1001,
            display: 'flex', flexDirection: 'column',
            boxShadow: '-8px 0 40px rgba(0,0,0,0.18)',
            overflowY: 'auto',
          }}>
            {/* Close strip */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
              padding: '8px 16px', borderBottom: `1px solid ${T.gray200}`,
              background: 'white', flexShrink: 0,
            }}>
              <button
                onClick={() => setSelectedAuditId(null)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '6px 12px', fontSize: 13, fontWeight: 500,
                  background: 'white', color: T.gray700,
                  border: `1px solid ${T.gray200}`, borderRadius: 6, cursor: 'pointer',
                }}
              >
                <X style={{ width: 14, height: 14 }} />
                Close
              </button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <LoanAuditDetailView
                clientId={clientId}
                auditId={selectedAuditId}
                onClose={() => setSelectedAuditId(null)}
              />
            </div>
          </div>
        </>
      )}
      </div>
    </div>
  )
}
