'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { FileText, Wand2, CheckCircle2, LayoutDashboard, List, RefreshCw, Sparkles, Search, AlertTriangle, Clock, Circle, Map as MapIcon, ChevronDown, ChevronRight } from 'lucide-react'
import ClientTabHeader, { ClientSubTab, clientPrimaryButtonStyle, clientSecondaryButtonStyle } from './ClientTabHeader'

// ── Design tokens ──────────────────────────────────────────────────────────
const C = {
  navy:    '#1B3A5C',
  blue:    '#035F9E',
  teal:    '#4BACC6',
  green:   '#28A745',
  orange:  '#F5A623',
  red:     '#DC3545',
  border:  '#E2E8F0',
  bg:      '#F8FAFC',
  white:   '#FFFFFF',
  text:    '#1E293B',
  muted:   '#64748B',
  light:   '#F1F5F9',
}

// ── Types ──────────────────────────────────────────────────────────────────

interface PolicyQuestion {
  id: string
  code: string
  questionText: string
  questionType: string
  options: string[] | null
  scope: string
  pool: string
  isRequired: boolean
  helpText: string | null
  displayOrder: number
  currentAnswer?: any
}

interface QuestionSection {
  section: string
  questions: PolicyQuestion[]
}

interface QuestionsData {
  sections: QuestionSection[]
  total: number
  answered: number
  completeness: number
}

interface PolicyPackage {
  id: string
  clientId: string
  pool: string
  status: string
  policyCodes: string[]
  generatedAt: string | null
  createdAt: string
  documentCount?: number
  errorMessage?: string
  documents?: PolicyDocument[]
}

interface PolicyDocument {
  id: string
  packageId: string
  clientId: string
  policyCode: string
  policyName: string
  status: string
  version: number
  publishedAt: string | null
  approvedAt: string | null
  revokedAt?: string | null
  createdAt: string
}

interface PolicyTemplate {
  code: string
  name: string
}

// ── All BR templates ───────────────────────────────────────────────────────

const ALL_TEMPLATES: PolicyTemplate[] = [
  { code: 'BR-001', name: 'Ability to Repay QM Policy' },
  { code: 'BR-002', name: 'Appraisal Independence Policy' },
  { code: 'BR-003', name: 'ARM Loan Policy' },
  { code: 'BR-004', name: 'Business Plan' },
  { code: 'BR-006', name: 'Branch Office Requirement Policy' },
  { code: 'BR-007', name: 'Clean Desk Policy' },
  { code: 'BR-008', name: 'LO Compensation Policy' },
  { code: 'BR-009', name: 'Complaint Resolution Procedure' },
  { code: 'BR-010', name: 'Compliance Management System Policy' },
  { code: 'BR-011', name: 'Disaster Recovery Policy' },
  { code: 'BR-012', name: 'ECOA Policy' },
  { code: 'BR-013', name: 'Quality Control Plan' },
  { code: 'BR-014', name: 'FCRA Policy' },
  { code: 'BR-015', name: 'Fair Lending Policy' },
  { code: 'BR-016', name: 'GLBA IT Security Privacy Policy' },
  { code: 'BR-017', name: 'High-Cost Policy' },
  { code: 'BR-018', name: 'HPML Policy' },
  { code: 'BR-019', name: 'Hiring Policy' },
  { code: 'BR-020', name: 'Homeowners Protection Act Policy' },
  { code: 'BR-021', name: 'Marketing Compliance Policy' },
  { code: 'BR-022', name: 'ATR QM Policy' },
  { code: 'BR-023', name: 'Money Laundering Red Flags' },
  { code: 'BR-024', name: 'MDIA Policy' },
  { code: 'BR-025', name: 'Origination Process' },
  { code: 'BR-026', name: 'RESPA Policy' },
  { code: 'BR-027', name: 'Record Retention Policy' },
  { code: 'BR-028', name: 'SAFE Policy' },
  { code: 'BR-029', name: 'Training Policy' },
  { code: 'BR-030', name: 'TCPA Compliance Policy' },
  { code: 'BR-031', name: 'TRID Policy' },
  { code: 'BR-032', name: 'Unsolicited Outreach Policy' },
  { code: 'BR-033', name: 'Vendor Oversight Policy' },
  { code: 'BR-034', name: 'BSA AML Policy' },
  { code: 'BR-035', name: 'Artificial Intelligence Policy' },
]

// ── Small shared components ────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    draft:      { bg: '#F1F5F9', color: C.muted,  label: 'Draft' },
    approved:   { bg: '#EFF6FF', color: C.blue,   label: 'Approved' },
    published:  { bg: '#ECFDF5', color: C.green,  label: 'Published' },
    revoked:    { bg: '#FEF2F2', color: C.red,    label: 'Revoked' },
    pending:    { bg: '#FFF7ED', color: C.orange, label: 'Pending' },
    generating: { bg: '#EFF6FF', color: C.blue,   label: 'Generating' },
    complete:   { bg: '#ECFDF5', color: C.green,  label: 'Complete' },
    failed:     { bg: '#FEF2F2', color: C.red,    label: 'Failed' },
  }
  const s = map[status] || { bg: '#F1F5F9', color: C.muted, label: status }
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 10px',
      borderRadius: 4,
      fontSize: 12,
      fontWeight: 600,
      background: s.bg,
      color: s.color,
    }}>
      {s.label}
    </span>
  )
}

function Btn({
  children, onClick, variant = 'primary', disabled = false, small = false, style: extraStyle,
}: {
  children: React.ReactNode
  onClick?: () => void
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  disabled?: boolean
  small?: boolean
  style?: React.CSSProperties
}) {
  const base: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: small ? '4px 12px' : '7px 16px',
    borderRadius: 6,
    fontSize: small ? 12 : 13,
    fontWeight: 600,
    cursor: disabled ? 'not-allowed' : 'pointer',
    border: 'none',
    opacity: disabled ? 0.5 : 1,
    transition: 'opacity 0.15s',
    ...extraStyle,
  }
  const variants: Record<string, React.CSSProperties> = {
    primary:   { background: C.blue,  color: C.white },
    secondary: { background: C.light, color: C.navy, border: `1px solid ${C.border}` },
    danger:    { background: C.red,   color: C.white },
    ghost:     { background: 'transparent', color: C.blue, padding: small ? '2px 6px' : '4px 8px' },
  }
  return (
    <button onClick={onClick} disabled={disabled} style={{ ...base, ...variants[variant] }}>
      {children}
    </button>
  )
}

function Spinner() {
  return (
    <span style={{
      display: 'inline-block', width: 14, height: 14,
      border: '2px solid rgba(255,255,255,0.3)',
      borderTopColor: '#fff',
      borderRadius: '50%',
      animation: 'spin 0.7s linear infinite',
    }} />
  )
}

// ── Question input renderer ────────────────────────────────────────────────

function QuestionInput({
  question, value, onChange, readOnly,
}: {
  question: PolicyQuestion
  value: any
  onChange: (val: any) => void
  readOnly: boolean
}) {
  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '7px 10px',
    border: `1px solid ${C.border}`,
    borderRadius: 6,
    fontSize: 13,
    color: C.text,
    background: readOnly ? C.light : C.white,
    boxSizing: 'border-box',
    outline: 'none',
  }

  if (readOnly) {
    const display = Array.isArray(value)
      ? value.join(', ')
      : value === true ? 'Yes' : value === false ? 'No' : value ?? '—'
    return <div style={{ ...inputStyle, minHeight: 34 }}>{display}</div>
  }

  switch (question.questionType) {
    case 'boolean':
      return (
        <div style={{ display: 'flex', gap: 16 }}>
          {['Yes', 'No'].map(opt => (
            <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13 }}>
              <input
                type="radio"
                name={`q-${question.id}`}
                checked={value === (opt === 'Yes')}
                onChange={() => onChange(opt === 'Yes')}
                style={{ accentColor: C.blue }}
              />
              {opt}
            </label>
          ))}
        </div>
      )

    case 'single_select':
      return (
        <select
          value={value ?? ''}
          onChange={e => onChange(e.target.value || null)}
          style={{ ...inputStyle, height: 34 }}
        >
          <option value="">— Select —</option>
          {(question.options || []).map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      )

    case 'multi_select':
      const selected: string[] = Array.isArray(value) ? value : []
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {(question.options || []).map(opt => {
            const checked = selected.includes(opt)
            return (
              <label key={opt} style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '4px 10px',
                border: `1px solid ${checked ? C.blue : C.border}`,
                borderRadius: 6,
                background: checked ? '#EFF6FF' : C.white,
                cursor: 'pointer',
                fontSize: 13,
              }}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    const next = checked
                      ? selected.filter(s => s !== opt)
                      : [...selected, opt]
                    onChange(next)
                  }}
                  style={{ accentColor: C.blue }}
                />
                {opt}
              </label>
            )
          })}
        </div>
      )

    case 'date':
      return (
        <input
          type="date"
          value={value ? (typeof value === 'string' ? value.slice(0, 10) : '') : ''}
          onChange={e => onChange(e.target.value || null)}
          style={{ ...inputStyle, height: 34 }}
        />
      )

    case 'number':
      return (
        <input
          type="number"
          value={value ?? ''}
          onChange={e => onChange(e.target.value ? Number(e.target.value) : null)}
          style={{ ...inputStyle, height: 34 }}
        />
      )

    default:
      return (
        <input
          type="text"
          value={value ?? ''}
          onChange={e => onChange(e.target.value || null)}
          style={{ ...inputStyle, height: 34 }}
          placeholder={question.helpText ? `e.g. ${question.helpText.slice(0, 40)}` : ''}
        />
      )
  }
}

// ── Tab 1: Questionnaire ───────────────────────────────────────────────────

function QuestionnaireTab({
  clientId, isReadOnly,
}: {
  clientId: string
  isReadOnly: boolean
}) {
  const [data, setData] = useState<QuestionsData | null>(null)
  const [answers, setAnswers] = useState<Record<string, any>>({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/clients/${clientId}/policies/questions`)
      .then(r => r.json())
      .then(d => {
        setData(d)
        // Pre-fill answers from currentAnswer
        const init: Record<string, any> = {}
        for (const sec of (d.sections || [])) {
          for (const q of sec.questions) {
            if (q.currentAnswer !== undefined && q.currentAnswer !== null) {
              init[q.code] = q.currentAnswer
            }
          }
        }
        setAnswers(init)
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [clientId])

  const handleChange = useCallback((code: string, val: any) => {
    setAnswers(prev => ({ ...prev, [code]: val }))
    setSaved(false)
  }, [])

  const handleSave = useCallback(async () => {
    setSaving(true)
    try {
      const payload = Object.entries(answers).map(([code, answer]) => ({
        question_code: code,
        answer,
      }))
      await fetch(`/api/clients/${clientId}/policies/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: payload }),
      })
      setSaved(true)
    } catch {
      // ignore
    } finally {
      setSaving(false)
    }
  }, [clientId, answers])

  if (loading) {
    return <div style={{ padding: 40, textAlign: 'center', color: C.muted, fontSize: 13 }}>Loading questions...</div>
  }

  if (!data || !data.sections?.length) {
    return <div style={{ padding: 40, textAlign: 'center', color: C.muted, fontSize: 13 }}>No questions available.</div>
  }

  const pct = data.completeness || 0
  const barColor = pct >= 80 ? C.green : pct >= 50 ? C.orange : C.red

  return (
    <div>
      {/* Completeness bar */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: C.text }}>
            Questionnaire Progress
          </span>
          <span style={{ fontSize: 13, color: C.muted }}>
            {data.answered} / {data.total} answered ({pct}%)
          </span>
        </div>
        <div style={{ height: 8, background: C.light, borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${pct}%`, background: barColor, borderRadius: 4, transition: 'width 0.4s' }} />
        </div>
      </div>

      {/* Sections */}
      {data.sections.map(sec => (
        <div key={sec.section} style={{ marginBottom: 32 }}>
          <div style={{
            fontSize: 14, fontWeight: 700, color: C.navy,
            borderBottom: `2px solid ${C.border}`,
            paddingBottom: 8, marginBottom: 16,
          }}>
            {sec.section}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {sec.questions.map(q => (
              <div key={q.id}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 6 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, color: C.text, flex: 1 }}>
                    {q.questionText}
                    {q.isRequired && <span style={{ color: C.red, marginLeft: 3 }}>*</span>}
                  </label>
                  {answers[q.code] !== undefined && answers[q.code] !== null && (
                    <span style={{
                      fontSize: 11, fontWeight: 600,
                      background: '#EFF6FF', color: C.blue,
                      padding: '1px 7px', borderRadius: 4,
                      whiteSpace: 'nowrap',
                    }}>
                      Answered
                    </span>
                  )}
                </div>
                {q.helpText && (
                  <p style={{ fontSize: 12, color: C.muted, marginBottom: 6, marginTop: 0 }}>
                    {q.helpText}
                  </p>
                )}
                <QuestionInput
                  question={q}
                  value={answers[q.code] ?? null}
                  onChange={val => handleChange(q.code, val)}
                  readOnly={isReadOnly}
                />
              </div>
            ))}
          </div>
        </div>
      ))}

      {!isReadOnly && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
          <Btn onClick={handleSave} disabled={saving}>
            {saving && <Spinner />}
            {saving ? 'Saving...' : 'Save Answers'}
          </Btn>
          {saved && <span style={{ fontSize: 13, color: C.green }}>Saved</span>}
        </div>
      )}
    </div>
  )
}

// ── Tab 2: Generate ────────────────────────────────────────────────────────

function GenerateTab({ clientId }: { clientId: string }) {
  const [packages, setPackages] = useState<PolicyPackage[]>([])
  const [selectedCodes, setSelectedCodes] = useState<Set<string>>(
    new Set(ALL_TEMPLATES.map(t => t.code))
  )
  const [generating, setGenerating] = useState(false)
  const [expandedPkg, setExpandedPkg] = useState<string | null>(null)
  const [expandedDocs, setExpandedDocs] = useState<Record<string, PolicyDocument[]>>({})
  const [completeness, setCompleteness] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Load completeness
  useEffect(() => {
    fetch(`/api/clients/${clientId}/policies/questions`)
      .then(r => r.json())
      .then(d => setCompleteness(d.completeness || 0))
      .catch(() => {})
  }, [clientId])

  const loadPackages = useCallback(() => {
    fetch(`/api/clients/${clientId}/policies/packages`)
      .then(r => r.json())
      .then(d => setPackages(d.items || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [clientId])

  useEffect(() => {
    loadPackages()
  }, [loadPackages])

  // Poll for in-progress packages
  useEffect(() => {
    const inProgress = packages.some(p => p.status === 'pending' || p.status === 'generating')
    if (inProgress) {
      pollRef.current = setTimeout(() => loadPackages(), 3000)
    }
    return () => { if (pollRef.current) clearTimeout(pollRef.current) }
  }, [packages, loadPackages])

  const toggleCode = (code: string) => {
    setSelectedCodes(prev => {
      const n = new Set(prev)
      n.has(code) ? n.delete(code) : n.add(code)
      return n
    })
  }

  const toggleAll = () => {
    if (selectedCodes.size === ALL_TEMPLATES.length) {
      setSelectedCodes(new Set())
    } else {
      setSelectedCodes(new Set(ALL_TEMPLATES.map(t => t.code)))
    }
  }

  const handleGenerate = async () => {
    if (selectedCodes.size === 0) return
    setGenerating(true)
    try {
      const res = await fetch(`/api/clients/${clientId}/policies/packages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ policy_codes: Array.from(selectedCodes) }),
      })
      if (res.ok) {
        await loadPackages()
      }
    } catch {
      // ignore
    } finally {
      setGenerating(false)
    }
  }

  const handleExpandPackage = async (pkgId: string) => {
    if (expandedPkg === pkgId) {
      setExpandedPkg(null)
      return
    }
    setExpandedPkg(pkgId)
    if (!expandedDocs[pkgId]) {
      try {
        const res = await fetch(`/api/clients/${clientId}/policies/packages/${pkgId}`)
        const data = await res.json()
        setExpandedDocs(prev => ({ ...prev, [pkgId]: data.documents || [] }))
      } catch {
        setExpandedDocs(prev => ({ ...prev, [pkgId]: [] }))
      }
    }
  }

  const handleStatusChange = async (docId: string, newStatus: string, pkgId: string) => {
    try {
      const res = await fetch(`/api/clients/${clientId}/policies/documents/${docId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      if (res.ok) {
        const updated = await res.json()
        setExpandedDocs(prev => ({
          ...prev,
          [pkgId]: (prev[pkgId] || []).map(d => d.id === docId ? updated : d),
        }))
      }
    } catch {
      // ignore
    }
  }

  const handleDownload = async (docId: string) => {
    try {
      const res = await fetch(`/api/clients/${clientId}/policies/documents/${docId}/download`)
      const data = await res.json()
      if (data.url) window.open(data.url, '_blank')
    } catch {
      // ignore
    }
  }

  return (
    <div>
      {/* Completeness warning */}
      {completeness < 80 && (
        <div style={{
          background: '#FFF7ED', border: `1px solid ${C.orange}`,
          borderRadius: 6, padding: '10px 16px',
          fontSize: 13, color: '#92400E', marginBottom: 20,
        }}>
          <strong>Warning:</strong> Questionnaire is only {completeness}% complete. Policies may have missing placeholders. Complete at least 80% before generating.
        </div>
      )}

      {/* Policy selector */}
      <div style={{
        border: `1px solid ${C.border}`, borderRadius: 6,
        marginBottom: 20, overflow: 'hidden',
      }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '10px 16px',
          background: C.light, borderBottom: `1px solid ${C.border}`,
        }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: C.navy }}>
            Select Policies ({selectedCodes.size} of {ALL_TEMPLATES.length})
          </span>
          <Btn variant="ghost" small onClick={toggleAll}>
            {selectedCodes.size === ALL_TEMPLATES.length ? 'Deselect All' : 'Select All'}
          </Btn>
        </div>
        <div style={{
          maxHeight: 240, overflowY: 'auto',
          display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 0,
        }}>
          {ALL_TEMPLATES.map((t, i) => (
            <label key={t.code} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '8px 16px',
              borderBottom: i < ALL_TEMPLATES.length - 2 ? `1px solid ${C.border}` : 'none',
              borderRight: i % 2 === 0 ? `1px solid ${C.border}` : 'none',
              cursor: 'pointer', fontSize: 13,
              background: selectedCodes.has(t.code) ? '#F0F9FF' : C.white,
            }}>
              <input
                type="checkbox"
                checked={selectedCodes.has(t.code)}
                onChange={() => toggleCode(t.code)}
                style={{ accentColor: C.blue, flexShrink: 0 }}
              />
              <span style={{ color: C.muted, fontWeight: 600, minWidth: 56 }}>{t.code}</span>
              <span style={{ color: C.text }}>{t.name}</span>
            </label>
          ))}
        </div>
      </div>

      <Btn onClick={handleGenerate} disabled={generating || selectedCodes.size === 0}>
        {generating && <Spinner />}
        {generating ? 'Starting...' : `Generate Policy Package (${selectedCodes.size} policies)`}
      </Btn>

      {/* Previous packages */}
      {packages.length > 0 && (
        <div style={{ marginTop: 32 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.navy, marginBottom: 12 }}>
            Previous Packages
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {packages.map(pkg => {
              const isExpanded = expandedPkg === pkg.id
              const docs = expandedDocs[pkg.id] || []
              return (
                <div key={pkg.id} style={{
                  border: `1px solid ${C.border}`, borderRadius: 6, overflow: 'hidden',
                }}>
                  <div
                    onClick={() => handleExpandPackage(pkg.id)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '10px 16px', cursor: 'pointer',
                      background: C.light,
                    }}
                  >
                    <StatusBadge status={pkg.status} />
                    <span style={{ fontSize: 13, color: C.text, flex: 1 }}>
                      {pkg.generatedAt
                        ? new Date(pkg.generatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                        : new Date(pkg.createdAt).toLocaleDateString()}
                    </span>
                    <span style={{ fontSize: 12, color: C.muted }}>
                      {pkg.documentCount ?? '—'} docs
                    </span>
                    <span style={{ fontSize: 11, color: C.muted }}>{isExpanded ? '▲' : '▼'}</span>
                  </div>

                  {isExpanded && (
                    <div style={{ padding: '12px 16px' }}>
                      {pkg.errorMessage && (
                        <div style={{ fontSize: 12, color: C.red, marginBottom: 8 }}>
                          {pkg.errorMessage}
                        </div>
                      )}
                      {pkg.status === 'generating' || pkg.status === 'pending' ? (
                        <div style={{ fontSize: 13, color: C.muted, textAlign: 'center', padding: 16 }}>
                          Generation in progress...
                        </div>
                      ) : docs.length === 0 ? (
                        <div style={{ fontSize: 13, color: C.muted }}>No documents in this package.</div>
                      ) : (
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                          <thead>
                            <tr>
                              {['Policy', 'Status', 'Version', 'Actions'].map(h => (
                                <th key={h} style={{
                                  textAlign: 'left', padding: '6px 10px',
                                  borderBottom: `1px solid ${C.border}`,
                                  color: C.muted, fontWeight: 600, fontSize: 12,
                                }}>
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {docs.map(doc => (
                              <tr key={doc.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                                <td style={{ padding: '8px 10px', color: C.text }}>
                                  <div style={{ fontWeight: 600 }}>{doc.policyName}</div>
                                  <div style={{ fontSize: 11, color: C.muted }}>{doc.policyCode}</div>
                                </td>
                                <td style={{ padding: '8px 10px' }}>
                                  <StatusBadge status={doc.status} />
                                </td>
                                <td style={{ padding: '8px 10px', color: C.muted }}>v{doc.version}</td>
                                <td style={{ padding: '8px 10px' }}>
                                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                    {doc.status === 'draft' && (
                                      <Btn small variant="secondary" onClick={() => handleStatusChange(doc.id, 'approved', pkg.id)}>
                                        Approve
                                      </Btn>
                                    )}
                                    {doc.status === 'approved' && (
                                      <Btn small onClick={() => handleStatusChange(doc.id, 'published', pkg.id)}>
                                        Publish
                                      </Btn>
                                    )}
                                    {doc.status === 'published' && (
                                      <Btn small variant="danger" onClick={() => handleStatusChange(doc.id, 'revoked', pkg.id)}>
                                        Revoke
                                      </Btn>
                                    )}
                                    <Btn small variant="ghost" onClick={() => handleDownload(doc.id)}>
                                      Download
                                    </Btn>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {loading && packages.length === 0 && (
        <div style={{ marginTop: 24, textAlign: 'center', color: C.muted, fontSize: 13 }}>
          Loading packages...
        </div>
      )}
    </div>
  )
}

// ── Tab 3: Published ───────────────────────────────────────────────────────

function PublishedTab({
  clientId, canRevoke,
}: {
  clientId: string
  canRevoke: boolean
}) {
  const [docs, setDocs] = useState<PolicyDocument[]>([])
  const [loading, setLoading] = useState(true)

  const loadDocs = useCallback(() => {
    fetch(`/api/clients/${clientId}/policies/published`)
      .then(r => r.json())
      .then(d => setDocs(d.items || []))
      .catch(() => setDocs([]))
      .finally(() => setLoading(false))
  }, [clientId])

  useEffect(() => { loadDocs() }, [loadDocs])

  const handleDownload = async (docId: string) => {
    try {
      const res = await fetch(`/api/clients/${clientId}/policies/documents/${docId}/download`)
      const data = await res.json()
      if (data.url) window.open(data.url, '_blank')
    } catch {
      // ignore
    }
  }

  const handleRevoke = async (docId: string) => {
    try {
      await fetch(`/api/clients/${clientId}/policies/documents/${docId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'revoked' }),
      })
      loadDocs()
    } catch {
      // ignore
    }
  }

  if (loading) {
    return <div style={{ padding: 40, textAlign: 'center', color: C.muted, fontSize: 13 }}>Loading...</div>
  }

  if (docs.length === 0) {
    return (
      <div style={{
        padding: 48, textAlign: 'center',
        border: `1px solid ${C.border}`, borderRadius: 6,
        color: C.muted, fontSize: 13,
      }}>
        No published policies yet.
      </div>
    )
  }

  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
      <thead>
        <tr style={{ background: C.light }}>
          {['Policy Name', 'Version', 'Published Date', 'Actions'].map(h => (
            <th key={h} style={{
              textAlign: 'left', padding: '10px 14px',
              borderBottom: `1px solid ${C.border}`,
              color: C.navy, fontWeight: 700, fontSize: 12,
            }}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {docs.map((doc, i) => (
          <tr key={doc.id} style={{ background: i % 2 === 0 ? C.white : C.light }}>
            <td style={{ padding: '10px 14px', color: C.text }}>
              <div style={{ fontWeight: 600 }}>{doc.policyName}</div>
              <div style={{ fontSize: 11, color: C.muted }}>{doc.policyCode}</div>
            </td>
            <td style={{ padding: '10px 14px', color: C.muted }}>v{doc.version}</td>
            <td style={{ padding: '10px 14px', color: C.muted }}>
              {doc.publishedAt
                ? new Date(doc.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                : '—'}
            </td>
            <td style={{ padding: '10px 14px' }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <Btn small variant="ghost" onClick={() => handleDownload(doc.id)}>
                  Download
                </Btn>
                {canRevoke && (
                  <Btn small variant="danger" onClick={() => handleRevoke(doc.id)}>
                    Revoke
                  </Btn>
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// ── Main PoliciesView ──────────────────────────────────────────────────────

interface PoliciesViewProps {
  clientId: string
}

// ─────────────────────────────────────────────────────────────────────────────
// CMS Dashboard tab — KPI tiles, breakdown by type, review cadence summary
// ─────────────────────────────────────────────────────────────────────────────

interface CmsDashboard {
  overall: { current: number; due_soon: number; overdue: number; not_scheduled: number; total: number }
  by_type: Record<'policy' | 'procedure' | 'charter' | 'job_aid', { current: number; due_soon: number; overdue: number; not_scheduled: number; total: number }>
}

function CmsDashboardTab({ clientId, canEdit, onSeed }: { clientId: string; canEdit: boolean; onSeed: () => void }) {
  const [data, setData] = useState<CmsDashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [autoSeeding, setAutoSeeding] = useState(false)
  const autoSeedAttempted = useRef(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/clients/${clientId}/cms/dashboard`)
      if (!res.ok) throw new Error('Failed to load dashboard')
      setData(await res.json())
    } catch (e: any) {
      setError(e.message || 'Unable to load')
    } finally {
      setLoading(false)
    }
  }, [clientId])

  useEffect(() => { load() }, [load])

  // Auto-seed once on first visit when the inventory is empty (EASE team only —
  // client users stay on the empty state so they can opt out).
  useEffect(() => {
    if (!data || autoSeedAttempted.current) return
    if (!canEdit) return
    if (data.overall.total > 0) return
    autoSeedAttempted.current = true
    ;(async () => {
      setAutoSeeding(true)
      try {
        const res = await fetch(`/api/clients/${clientId}/cms/seed`, { method: 'POST' })
        if (res.ok) await load()
      } catch { /* swallow — user can retry from the empty-state CTA */ }
      finally { setAutoSeeding(false) }
    })()
  }, [data, canEdit, clientId, load])

  if (loading || autoSeeding) return <Spinner />
  if (error) return <div style={{ color: C.red, fontSize: 13 }}>{error}</div>
  if (!data) return null

  const isEmpty = data.overall.total === 0

  if (isEmpty) {
    return (
      <div style={{
        background: C.white, border: `1px solid ${C.border}`, borderRadius: 10,
        padding: 40, textAlign: 'center',
      }}>
        <Sparkles size={40} style={{ color: C.blue, marginBottom: 12 }} />
        <h3 style={{ fontSize: 18, fontWeight: 700, color: C.navy, margin: 0 }}>
          Set up this client's Compliance Management System
        </h3>
        <p style={{ fontSize: 13, color: C.muted, margin: '8px 0 20px', maxWidth: 520, marginLeft: 'auto', marginRight: 'auto' }}>
          Seed from the EASE master template — 41 core mortgage policies, procedures
          and charters plus 137 CMS index rows (TRID, QM, LO Comp, ECOA, SAFE, GLBA,
          BSA, TCPA, vendor oversight and more). All edits stay per-client; re-seeding
          never overwrites customizations.
        </p>
        {canEdit && (
          <button style={clientPrimaryButtonStyle} onClick={onSeed}>
            <Sparkles size={14} /> Seed from EASE master template
          </button>
        )}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Overall tiles */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <KpiTile label="Total Documents" value={data.overall.total} color={C.navy} />
        <KpiTile label="Current" value={data.overall.current} color={C.green} />
        <KpiTile label="Due Soon (30d)" value={data.overall.due_soon} color={C.orange} />
        <KpiTile label="Overdue" value={data.overall.overdue} color={C.red} />
        <KpiTile label="Not Scheduled" value={data.overall.not_scheduled} color={C.muted} />
      </div>

      {/* Breakdown by document type */}
      <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ padding: '12px 16px', borderBottom: `1px solid ${C.border}`, fontSize: 13, fontWeight: 700, color: C.navy }}>
          Breakdown by Type
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: C.light }}>
              <th style={thStyle}>Type</th>
              <th style={thStyle}>Total</th>
              <th style={{ ...thStyle, color: C.green }}>Current</th>
              <th style={{ ...thStyle, color: C.orange }}>Due Soon</th>
              <th style={{ ...thStyle, color: C.red }}>Overdue</th>
              <th style={{ ...thStyle, color: C.muted }}>Not Scheduled</th>
            </tr>
          </thead>
          <tbody>
            {(['policy', 'procedure', 'charter', 'job_aid'] as const).map(kind => {
              const b = data.by_type[kind]
              const label = { policy: 'Policies', procedure: 'Procedures', charter: 'Charters', job_aid: 'Job Aids' }[kind]
              return (
                <tr key={kind} style={{ borderTop: `1px solid ${C.border}` }}>
                  <td style={tdStyle}>{label}</td>
                  <td style={tdStyle}>{b.total}</td>
                  <td style={tdStyle}>{b.current}</td>
                  <td style={tdStyle}>{b.due_soon}</td>
                  <td style={tdStyle}>{b.overdue}</td>
                  <td style={tdStyle}>{b.not_scheduled}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function KpiTile({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{
      background: C.white, border: `1px solid ${C.border}`, borderLeft: `4px solid ${color}`,
      borderRadius: 10, padding: '16px 18px',
    }}>
      <div style={{ fontSize: 12, color: C.muted, textTransform: 'uppercase', letterSpacing: 0.4, fontWeight: 600 }}>
        {label}
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, color, marginTop: 4 }}>{value}</div>
    </div>
  )
}

const thStyle: React.CSSProperties = {
  textAlign: 'left', padding: '10px 14px', fontSize: 12, fontWeight: 600, color: C.muted,
  textTransform: 'uppercase', letterSpacing: 0.3,
}
const tdStyle: React.CSSProperties = {
  padding: '10px 14px', color: C.text,
}

// ─────────────────────────────────────────────────────────────────────────────
// Index tab — master governance table (all policies + procedures + charters)
// ─────────────────────────────────────────────────────────────────────────────

interface PolicyDoc {
  id: string
  name: string
  document_type: 'policy' | 'procedure' | 'charter' | 'job_aid'
  review_cycle: string
  initial_approval_date: string | null
  most_recent_approval_date: string | null
  next_review_due_date: string | null
  stakeholder: string | null
  status: 'current' | 'due_soon' | 'overdue' | 'not_scheduled'
  applicability: 'applicable' | 'not_applicable' | 'custom'
  cms_area: string | null
  regulatory_citation: string | null
  notes: string | null
}

function IndexTab({ clientId, canEdit, onSeed }: { clientId: string; canEdit: boolean; onSeed: () => void }) {
  const [docs, setDocs] = useState<PolicyDoc[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | PolicyDoc['document_type']>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | PolicyDoc['status']>('all')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/clients/${clientId}/cms/policy-documents`)
      if (!res.ok) throw new Error('Failed to load policies')
      const data = await res.json()
      setDocs(Array.isArray(data) ? data : (data?.items ?? []))
    } catch (e: any) {
      setError(e.message || 'Unable to load')
    } finally {
      setLoading(false)
    }
  }, [clientId])

  useEffect(() => { load() }, [load])

  if (loading) return <Spinner />
  if (error) return <div style={{ color: C.red, fontSize: 13 }}>{error}</div>

  if (docs.length === 0) {
    return (
      <div style={{
        background: C.white, border: `1px solid ${C.border}`, borderRadius: 10,
        padding: 40, textAlign: 'center',
      }}>
        <FileText size={36} style={{ color: C.muted, marginBottom: 12 }} />
        <p style={{ fontSize: 14, color: C.text, fontWeight: 600, margin: 0 }}>
          No policies, procedures, or charters on file yet.
        </p>
        <p style={{ fontSize: 13, color: C.muted, margin: '6px 0 20px' }}>
          Seed the EASE master template to prefill this index with the standard set.
        </p>
        {canEdit && (
          <button style={clientPrimaryButtonStyle} onClick={onSeed}>
            <Sparkles size={14} /> Seed from EASE master template
          </button>
        )}
      </div>
    )
  }

  const q = query.trim().toLowerCase()
  const filtered = docs.filter(d => {
    if (typeFilter !== 'all' && d.document_type !== typeFilter) return false
    if (statusFilter !== 'all' && d.status !== statusFilter) return false
    if (q && !d.name.toLowerCase().includes(q) && !(d.cms_area || '').toLowerCase().includes(q)) return false
    return true
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Filter bar */}
      <div style={{
        background: C.white, border: `1px solid ${C.border}`, borderRadius: 10, padding: 12,
        display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap',
      }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: C.muted }} />
          <input
            type="text" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Search name or CMS area…"
            style={{
              width: '100%', padding: '8px 10px 8px 32px', fontSize: 13,
              border: `1px solid ${C.border}`, borderRadius: 6, outline: 'none',
              boxSizing: 'border-box', background: C.white, color: C.text,
            }}
          />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value as any)}
          style={selectStyle}>
          <option value="all">All types</option>
          <option value="policy">Policies</option>
          <option value="procedure">Procedures</option>
          <option value="charter">Charters</option>
          <option value="job_aid">Job Aids</option>
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)}
          style={selectStyle}>
          <option value="all">All statuses</option>
          <option value="current">Current</option>
          <option value="due_soon">Due Soon</option>
          <option value="overdue">Overdue</option>
          <option value="not_scheduled">Not Scheduled</option>
        </select>
        <button style={clientSecondaryButtonStyle} onClick={load}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Table */}
      <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: C.light }}>
              <th style={thStyle}>Name</th>
              <th style={thStyle}>Type</th>
              <th style={thStyle}>Review Cycle</th>
              <th style={thStyle}>Most Recent Approval</th>
              <th style={thStyle}>Next Review Due</th>
              <th style={thStyle}>Stakeholder</th>
              <th style={thStyle}>Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(d => (
              <tr key={d.id} style={{ borderTop: `1px solid ${C.border}` }}>
                <td style={{ ...tdStyle, fontWeight: 600, color: C.navy }}>
                  {d.name}
                  {d.cms_area && <div style={{ fontSize: 11, color: C.muted, fontWeight: 400, marginTop: 2 }}>{d.cms_area}</div>}
                </td>
                <td style={tdStyle}>
                  <span style={typeBadge(d.document_type)}>{formatType(d.document_type)}</span>
                </td>
                <td style={tdStyle}>{d.review_cycle}</td>
                <td style={tdStyle}>{fmtDate(d.most_recent_approval_date)}</td>
                <td style={tdStyle}>{fmtDate(d.next_review_due_date)}</td>
                <td style={tdStyle}>{d.stakeholder || '—'}</td>
                <td style={tdStyle}><CmsStatusBadge status={d.status} /></td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={7} style={{ ...tdStyle, textAlign: 'center', color: C.muted, padding: 32 }}>No documents match those filters.</td></tr>
            )}
          </tbody>
        </table>
        <div style={{ padding: '8px 14px', borderTop: `1px solid ${C.border}`, fontSize: 11, color: C.muted }}>
          {filtered.length} of {docs.length} document{docs.length === 1 ? '' : 's'}
        </div>
      </div>
    </div>
  )
}

const selectStyle: React.CSSProperties = {
  padding: '8px 12px', fontSize: 13, border: `1px solid ${C.border}`,
  borderRadius: 6, background: C.white, color: C.text, cursor: 'pointer',
}

function formatType(t: PolicyDoc['document_type']): string {
  return { policy: 'Policy', procedure: 'Procedure', charter: 'Charter', job_aid: 'Job Aid' }[t]
}
function typeBadge(t: PolicyDoc['document_type']): React.CSSProperties {
  const colors: Record<PolicyDoc['document_type'], string> = {
    policy: '#EFF6FF', procedure: '#FFF7ED', charter: '#ECFDF5', job_aid: '#F5F3FF',
  }
  const text: Record<PolicyDoc['document_type'], string> = {
    policy: C.blue, procedure: C.orange, charter: C.green, job_aid: '#7C3AED',
  }
  return {
    display: 'inline-block', padding: '2px 8px', fontSize: 11, fontWeight: 600,
    background: colors[t], color: text[t], borderRadius: 4, whiteSpace: 'nowrap',
  }
}
function fmtDate(d: string | null): string {
  if (!d) return '—'
  try { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) }
  catch { return d }
}

function CmsStatusBadge({ status }: { status: PolicyDoc['status'] }) {
  const cfg: Record<PolicyDoc['status'], { bg: string; color: string; label: string; Icon: any }> = {
    current:       { bg: '#ECFDF5', color: C.green,  label: 'Current',       Icon: CheckCircle2 },
    due_soon:      { bg: '#FFF7ED', color: C.orange, label: 'Due Soon',      Icon: Clock },
    overdue:       { bg: '#FEF2F2', color: C.red,    label: 'Overdue',       Icon: AlertTriangle },
    not_scheduled: { bg: C.light,    color: C.muted,  label: 'Not Scheduled', Icon: Circle },
  }
  const { bg, color, label, Icon } = cfg[status]
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px',
      fontSize: 11, fontWeight: 600, background: bg, color, borderRadius: 4, whiteSpace: 'nowrap',
    }}>
      <Icon size={11} /> {label}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// CMS Map tab — cross-reference grid of CMS areas ↔ requirements ↔ policies
// Mirrors the "CMS Index" sheet in the master xlsx. Rows grouped by CMS Area,
// collapsible by Sub-Category. Shows regulatory citation, procedure/job aid,
// responsible team, and testing controls.
// ─────────────────────────────────────────────────────────────────────────────

interface CmsRow {
  id: string
  cms_area: string
  sub_category: string | null
  compliance_requirement: string
  responsible_team: string | null
  procedure_job_aid: string | null
  testing_controls: string | null
  regulatory_citation: string | null
  notes: string | null
  applicability: 'applicable' | 'not_applicable' | 'custom'
}

function CmsMapTab({ clientId, canEdit, onSeed }: { clientId: string; canEdit: boolean; onSeed: () => void }) {
  const [rows, setRows] = useState<CmsRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/clients/${clientId}/cms/index`)
      if (!res.ok) throw new Error('Failed to load CMS index')
      const data = await res.json()
      setRows(Array.isArray(data) ? data : (data?.items ?? []))
    } catch (e: any) {
      setError(e.message || 'Unable to load')
    } finally {
      setLoading(false)
    }
  }, [clientId])

  useEffect(() => { load() }, [load])

  if (loading) return <Spinner />
  if (error) return <div style={{ color: C.red, fontSize: 13 }}>{error}</div>

  if (rows.length === 0) {
    return (
      <div style={{
        background: C.white, border: `1px solid ${C.border}`, borderRadius: 10,
        padding: 40, textAlign: 'center',
      }}>
        <MapIcon size={36} style={{ color: C.muted, marginBottom: 12 }} />
        <p style={{ fontSize: 14, color: C.text, fontWeight: 600, margin: 0 }}>
          No CMS cross-reference rows on file yet.
        </p>
        <p style={{ fontSize: 13, color: C.muted, margin: '6px 0 20px' }}>
          Seed the EASE master template to prefill 137 rows covering TRID, QM,
          LO Comp, ECOA, SAFE, GLBA, BSA and more.
        </p>
        {canEdit && (
          <button style={clientPrimaryButtonStyle} onClick={onSeed}>
            <Sparkles size={14} /> Seed from EASE master template
          </button>
        )}
      </div>
    )
  }

  const q = query.trim().toLowerCase()
  const matchesSearch = (r: CmsRow) => {
    if (!q) return true
    const hay = [
      r.cms_area, r.sub_category, r.compliance_requirement,
      r.responsible_team, r.procedure_job_aid, r.regulatory_citation,
    ].filter(Boolean).join(' ').toLowerCase()
    return hay.includes(q)
  }

  // Group by CMS Area, then by Sub-Category
  const grouped = new Map<string, Map<string, CmsRow[]>>()
  for (const r of rows) {
    if (!matchesSearch(r)) continue
    const area = r.cms_area || 'Uncategorized'
    const sub = r.sub_category || ''
    if (!grouped.has(area)) grouped.set(area, new Map())
    const areaMap = grouped.get(area)!
    if (!areaMap.has(sub)) areaMap.set(sub, [])
    areaMap.get(sub)!.push(r)
  }

  const areaKeys = Array.from(grouped.keys()).sort()
  const visibleCount = Array.from(grouped.values()).reduce(
    (acc, sm) => acc + Array.from(sm.values()).reduce((a, list) => a + list.length, 0), 0,
  )

  const toggle = (key: string) => {
    setCollapsed(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key); else next.add(key)
      return next
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Filter bar */}
      <div style={{
        background: C.white, border: `1px solid ${C.border}`, borderRadius: 10, padding: 12,
        display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap',
      }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: C.muted }} />
          <input
            type="text" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Search CMS area, requirement, regulatory citation…"
            style={{
              width: '100%', padding: '8px 10px 8px 32px', fontSize: 13,
              border: `1px solid ${C.border}`, borderRadius: 6, outline: 'none',
              boxSizing: 'border-box', background: C.white, color: C.text,
            }}
          />
        </div>
        <button style={clientSecondaryButtonStyle} onClick={load}>
          <RefreshCw size={13} /> Refresh
        </button>
        <span style={{ fontSize: 12, color: C.muted, marginLeft: 'auto' }}>
          {visibleCount} of {rows.length} row{rows.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Grouped list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {areaKeys.map(area => {
          const subMap = grouped.get(area)!
          const isAreaCollapsed = collapsed.has(area)
          const subKeys = Array.from(subMap.keys())
          const areaTotal = subKeys.reduce((a, s) => a + subMap.get(s)!.length, 0)
          return (
            <div key={area} style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden' }}>
              <button
                onClick={() => toggle(area)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                  padding: '12px 16px', background: C.light, border: 'none',
                  cursor: 'pointer', textAlign: 'left',
                }}
              >
                {isAreaCollapsed ? <ChevronRight size={16} color={C.navy} /> : <ChevronDown size={16} color={C.navy} />}
                <span style={{ fontSize: 14, fontWeight: 700, color: C.navy, letterSpacing: 0.3 }}>{area}</span>
                <span style={{ fontSize: 12, color: C.muted, marginLeft: 'auto' }}>{areaTotal} requirement{areaTotal === 1 ? '' : 's'}</span>
              </button>
              {!isAreaCollapsed && (
                <div>
                  {subKeys.map(sub => {
                    const list = subMap.get(sub)!
                    return (
                      <div key={sub || '__none__'} style={{ borderTop: `1px solid ${C.border}` }}>
                        {sub && (
                          <div style={{
                            padding: '8px 16px', fontSize: 12, fontWeight: 600, color: C.muted,
                            textTransform: 'uppercase', letterSpacing: 0.4, background: '#FAFBFC',
                          }}>{sub}</div>
                        )}
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                          <tbody>
                            {list.map(r => (
                              <tr key={r.id} style={{ borderTop: `1px solid ${C.border}` }}>
                                <td style={{ ...tdStyle, width: '55%', color: C.text }}>
                                  {r.compliance_requirement}
                                  {r.notes && <div style={{ fontSize: 11, color: C.muted, marginTop: 4, fontStyle: 'italic' }}>{r.notes}</div>}
                                </td>
                                <td style={{ ...tdStyle, fontSize: 12, color: C.muted, whiteSpace: 'nowrap' }}>
                                  {r.regulatory_citation || '—'}
                                </td>
                                <td style={{ ...tdStyle, fontSize: 12, color: C.muted }}>
                                  {r.procedure_job_aid
                                    ? r.procedure_job_aid.split(' | ').map((s, i) => (
                                        <div key={i}>{s}</div>
                                      ))
                                    : '—'}
                                </td>
                                <td style={{ ...tdStyle, fontSize: 12, color: C.muted, whiteSpace: 'nowrap' }}>
                                  {r.responsible_team || '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
        {areaKeys.length === 0 && (
          <div style={{
            background: C.white, border: `1px solid ${C.border}`, borderRadius: 10,
            padding: 32, textAlign: 'center', color: C.muted, fontSize: 13,
          }}>
            No CMS rows match “{query}”.
          </div>
        )}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

export default function PoliciesView({ clientId }: PoliciesViewProps) {
  const { user } = useAuth()
  type PolicyTabId = 'dashboard' | 'index' | 'cms-map' | 'questionnaire' | 'generate' | 'published'
  const [activeTab, setActiveTab] = useState<PolicyTabId>('dashboard')
  const [seeding, setSeeding] = useState(false)
  const [seedKey, setSeedKey] = useState(0) // bump to re-fetch after seed

  const isClientViewer =
    user?.role === 'client_viewer' ||
    user?.role === 'client_admin' ||
    (Boolean(user?.clientId) && !user?.isEaseTeam)

  const isEaseTeam = Boolean(user?.isEaseTeam) || user?.role === 'admin' || user?.role === 'team_member'

  const handleSeed = async () => {
    if (seeding) return
    setSeeding(true)
    try {
      await fetch(`/api/clients/${clientId}/cms/seed`, { method: 'POST' })
    } catch {
      /* noop — error surfaces through the consumer's refetch */
    } finally {
      setSeeding(false)
      setSeedKey(k => k + 1)
    }
  }

  const subTabs: ReadonlyArray<ClientSubTab<PolicyTabId>> = [
    { key: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard as any },
    { key: 'index', label: 'All Policies', Icon: List as any },
    { key: 'cms-map', label: 'CMS Map', Icon: MapIcon as any },
    { key: 'questionnaire', label: 'Questionnaire', Icon: FileText as any },
    ...(!isClientViewer ? [{ key: 'generate' as PolicyTabId, label: 'Generate', Icon: Wand2 as any }] : []),
    { key: 'published', label: 'Documents', Icon: CheckCircle2 as any },
  ]

  return (
    <div className="w-full">
      <ClientTabHeader<PolicyTabId>
        title="Policies & Procedures"
        subtitle="CMS index — master inventory, review schedule, and drafting workflow"
        subTabs={subTabs}
        activeSubTabKey={activeTab}
        onSubTabChange={setActiveTab}
      />
      <div style={{ padding: 24 }}>

      {activeTab === 'dashboard' && (
        <CmsDashboardTab key={`dash-${seedKey}`} clientId={clientId} canEdit={!isClientViewer} onSeed={handleSeed} />
      )}
      {activeTab === 'index' && (
        <IndexTab key={`idx-${seedKey}`} clientId={clientId} canEdit={!isClientViewer} onSeed={handleSeed} />
      )}
      {activeTab === 'cms-map' && (
        <CmsMapTab key={`map-${seedKey}`} clientId={clientId} canEdit={!isClientViewer} onSeed={handleSeed} />
      )}
      {activeTab === 'questionnaire' && (
        <QuestionnaireTab clientId={clientId} isReadOnly={isClientViewer} />
      )}
      {activeTab === 'generate' && !isClientViewer && (
        <GenerateTab clientId={clientId} />
      )}
      {activeTab === 'published' && (
        <PublishedTab clientId={clientId} canRevoke={isEaseTeam} />
      )}

      {/* keyframes */}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  )
}
