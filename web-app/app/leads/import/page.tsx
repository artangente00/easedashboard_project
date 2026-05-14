'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import { ArrowLeft, Upload, FileText, AlertTriangle, CheckCircle2, XCircle, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import Papa from 'papaparse'

// ─── Constants ───
const LEAD_FIELDS = [
  { key: 'first_name', label: 'First Name' },
  { key: 'last_name', label: 'Last Name' },
  { key: 'email', label: 'Email' },
  { key: 'cell_phone', label: 'Cell Phone' },
  { key: 'business_phone', label: 'Business Phone' },
  { key: 'company_name', label: 'Company Name' },
  { key: 'company_website', label: 'Company Website' },
  { key: 'company_nmls_id', label: 'Company NMLS ID' },
  { key: 'relationship_type', label: 'Relationship Type' },
  { key: 'lead_source', label: 'Lead Source' },
  { key: 'lead_source_detail', label: 'Lead Source Detail' },
  { key: 'company_size_lo_count', label: 'Company Size (LO Count)' },
  { key: 'annual_loan_volume_range', label: 'Annual Loan Volume Range' },
  { key: 'how_can_ease_help', label: 'How Can EASE Help' },
  { key: 'proposed_mrr', label: 'Proposed MRR' },
] as const

type Step = 'upload' | 'mapping' | 'preview' | 'importing' | 'done'

const cardStyle: React.CSSProperties = {
  background: '#fff', borderRadius: 8, boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
  padding: 24, border: '1px solid #E5E7EB',
}

// ─── Smart column name matching ───
function autoMapColumns(csvHeaders: string[]): Record<string, string> {
  const mapping: Record<string, string> = {}
  const aliases: Record<string, string[]> = {
    first_name: ['first name', 'firstname', 'first', 'given name'],
    last_name: ['last name', 'lastname', 'last', 'surname', 'family name'],
    email: ['email', 'email address', 'e-mail'],
    cell_phone: ['cell phone', 'cell', 'mobile', 'mobile phone', 'phone'],
    business_phone: ['business phone', 'work phone', 'office phone'],
    company_name: ['company name', 'company', 'organization', 'org', 'business name'],
    company_website: ['company website', 'website', 'url', 'web'],
    company_nmls_id: ['nmls id', 'nmls', 'company nmls id', 'nmls #', 'nmls number'],
    relationship_type: ['relationship type', 'relationship', 'type'],
    lead_source: ['lead source', 'source', 'how did you hear'],
    lead_source_detail: ['lead source detail', 'source detail', 'referral detail'],
    company_size_lo_count: ['lo count', 'loan officers', 'company size', 'los', 'mlo count'],
    annual_loan_volume_range: ['loan volume', 'annual volume', 'volume range', 'annual loan volume'],
    how_can_ease_help: ['how can ease help', 'notes', 'help needed', 'comments'],
    proposed_mrr: ['proposed mrr', 'mrr', 'monthly revenue', 'revenue'],
  }

  for (const csvHeader of csvHeaders) {
    const normalized = csvHeader.toLowerCase().trim().replace(/[_\-]/g, ' ')
    for (const [fieldKey, aliasList] of Object.entries(aliases)) {
      if (aliasList.includes(normalized) || normalized === fieldKey.replace(/_/g, ' ')) {
        if (!Object.values(mapping).includes(fieldKey)) {
          mapping[csvHeader] = fieldKey
          break
        }
      }
    }
  }
  return mapping
}

export default function LeadImportPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('upload')
  const [csvHeaders, setCsvHeaders] = useState<string[]>([])
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([])
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({})
  const [skipDuplicates, setSkipDuplicates] = useState(true)
  const [importResult, setImportResult] = useState<any>(null)
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string>('')

  const handleFileUpload = useCallback((file: File) => {
    setError(null)
    setFileName(file.name)

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        if (result.errors.length > 0 && result.data.length === 0) {
          setError(`CSV parsing error: ${result.errors[0]?.message ?? 'Unknown error'}`)
          return
        }
        const headers = result.meta.fields || []
        const rows = result.data as Record<string, string>[]

        if (rows.length === 0) {
          setError('CSV file is empty or has no data rows')
          return
        }
        if (rows.length > 500) {
          setError('Maximum 500 rows per import')
          return
        }

        setCsvHeaders(headers)
        setCsvRows(rows)
        setColumnMapping(autoMapColumns(headers))
        setStep('mapping')
      },
      error: (err) => {
        setError(`Failed to parse CSV: ${err.message}`)
      },
    })
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file && (file.name.endsWith('.csv') || file.type === 'text/csv')) {
      handleFileUpload(file)
    } else {
      setError('Please upload a .csv file')
    }
  }, [handleFileUpload])

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileUpload(file)
  }, [handleFileUpload])

  const mappedRows = csvRows.map(csvRow => {
    const lead: Record<string, any> = {}
    for (const [csvCol, fieldKey] of Object.entries(columnMapping)) {
      if (fieldKey && csvRow[csvCol] !== undefined) {
        const val = csvRow[csvCol].trim()
        if (fieldKey === 'company_size_lo_count') {
          lead[fieldKey] = val ? parseInt(val) || null : null
        } else if (fieldKey === 'proposed_mrr') {
          lead[fieldKey] = val ? parseFloat(val.replace(/[$,]/g, '')) || null : null
        } else if (fieldKey === 'interested_in' || fieldKey === 'states_licensed') {
          lead[fieldKey] = val ? val.split(/[,;|]/).map((s: string) => s.trim()).filter(Boolean) : []
        } else {
          lead[fieldKey] = val || null
        }
      }
    }
    return lead
  })

  const handleImport = async () => {
    setImporting(true)
    setError(null)
    try {
      const response = await fetch('/api/leads/bulk-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rows: mappedRows,
          skip_duplicates: skipDuplicates,
        }),
      })

      if (!response.ok) {
        const err = await response.json().catch(() => null)
        throw new Error(err?.detail || 'Import failed')
      }

      const result = await response.json()
      setImportResult(result)
      setStep('done')
    } catch (err: any) {
      setError(err.message || 'Import failed')
    } finally {
      setImporting(false)
    }
  }

  const mappedFieldCount = Object.values(columnMapping).filter(Boolean).length

  return (
    <Layout>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header
          title={
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <Link href="/leads" style={{ color: '#6B7280', display: 'flex' }}>
                <ArrowLeft style={{ width: 20, height: 20 }} />
              </Link>
              <span>Import Leads</span>
            </div>
          }
          subtitle="Upload a CSV file to bulk import leads"
        />
        <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>

          {/* Step Progress */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24 }}>
            {[
              { key: 'upload', label: 'Upload' },
              { key: 'mapping', label: 'Map Columns' },
              { key: 'preview', label: 'Preview' },
              { key: 'done', label: 'Done' },
            ].map((s, i, arr) => (
              <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 600,
                  background: step === s.key || (step === 'importing' && s.key === 'preview') ? '#035F9E' : (arr.findIndex(x => x.key === step) > i || step === 'done') ? '#16A34A' : '#E5E7EB',
                  color: step === s.key || (step === 'importing' && s.key === 'preview') || arr.findIndex(x => x.key === step) > i || step === 'done' ? '#fff' : '#9CA3AF',
                }}>
                  {arr.findIndex(x => x.key === step) > i || (step === 'done' && s.key !== 'done') ? '✓' : i + 1}
                </div>
                <span style={{ fontSize: 13, fontWeight: step === s.key ? 600 : 400, color: step === s.key ? '#111827' : '#6B7280' }}>
                  {s.label}
                </span>
                {i < arr.length - 1 && <ChevronRight style={{ width: 14, height: 14, color: '#D1D5DB' }} />}
              </div>
            ))}
          </div>

          {/* Error Banner */}
          {error && (
            <div style={{ padding: '12px 16px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle style={{ width: 16, height: 16, color: '#DC3545', flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: '#991B1B' }}>{error}</span>
            </div>
          )}

          {/* ─── Step 1: Upload ─── */}
          {step === 'upload' && (
            <div style={cardStyle}>
              <div
                onDrop={handleDrop}
                onDragOver={e => e.preventDefault()}
                style={{
                  border: '2px dashed #D1D5DB', borderRadius: 8, padding: '48px 24px',
                  textAlign: 'center', cursor: 'pointer', transition: 'border-color 0.2s',
                }}
                onDragEnter={e => { e.currentTarget.style.borderColor = '#035F9E' }}
                onDragLeave={e => { e.currentTarget.style.borderColor = '#D1D5DB' }}
                onClick={() => document.getElementById('csv-input')?.click()}
              >
                <Upload style={{ width: 40, height: 40, color: '#9CA3AF', margin: '0 auto 12px' }} />
                <div style={{ fontSize: 15, fontWeight: 600, color: '#374151', marginBottom: 4 }}>
                  Drop your CSV file here
                </div>
                <div style={{ fontSize: 13, color: '#9CA3AF', marginBottom: 16 }}>
                  or click to browse (max 500 rows)
                </div>
                <input
                  id="csv-input"
                  type="file"
                  accept=".csv"
                  onChange={handleFileInput}
                  style={{ display: 'none' }}
                />
                <button
                  onClick={e => { e.stopPropagation(); document.getElementById('csv-input')?.click() }}
                  style={{
                    padding: '8px 20px', background: '#035F9E', color: '#fff', border: 'none',
                    borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500,
                  }}
                >
                  Select CSV File
                </button>
              </div>

              <div style={{ marginTop: 20, padding: 16, background: '#F9FAFB', borderRadius: 6 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Expected CSV Format</div>
                <div style={{ fontSize: 12, color: '#6B7280', lineHeight: 1.6 }}>
                  Your CSV should include a header row. Supported columns: First Name, Last Name, Email, Company Name,
                  Cell Phone, Company NMLS ID, Company Website, Lead Source, LO Count, etc.
                  Columns will be auto-matched in the next step.
                </div>
              </div>
            </div>
          )}

          {/* ─── Step 2: Column Mapping ─── */}
          {step === 'mapping' && (
            <div style={cardStyle}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 600, color: '#111827', margin: 0 }}>Map Columns</h3>
                  <p style={{ fontSize: 13, color: '#6B7280', margin: '4px 0 0' }}>
                    <FileText style={{ width: 13, height: 13, display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
                    {fileName} · {csvRows.length} rows · {csvHeaders.length} columns · {mappedFieldCount} mapped
                  </p>
                </div>
                <button
                  onClick={() => setStep('preview')}
                  disabled={mappedFieldCount === 0}
                  style={{
                    padding: '8px 20px', border: 'none', borderRadius: 6, cursor: mappedFieldCount === 0 ? 'not-allowed' : 'pointer',
                    background: mappedFieldCount === 0 ? '#E5E7EB' : '#035F9E', color: mappedFieldCount === 0 ? '#9CA3AF' : '#fff',
                    fontSize: 13, fontWeight: 500,
                  }}
                >
                  Next: Preview
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '10px 16px', alignItems: 'center' }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', paddingBottom: 4, borderBottom: '1px solid #E5E7EB' }}>
                  CSV Column
                </div>
                <div style={{ paddingBottom: 4, borderBottom: '1px solid #E5E7EB' }} />
                <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', paddingBottom: 4, borderBottom: '1px solid #E5E7EB' }}>
                  Lead Field
                </div>

                {csvHeaders.map(header => (
                  <div key={header} style={{ display: 'contents' }}>
                    <div style={{ fontSize: 13, color: '#374151', fontWeight: 500, padding: '6px 0' }}>
                      {header}
                      <span style={{ fontSize: 11, color: '#9CA3AF', marginLeft: 8 }}>
                        e.g. "{csvRows[0]?.[header]?.substring(0, 30) || ''}"
                      </span>
                    </div>
                    <ChevronRight style={{ width: 14, height: 14, color: '#D1D5DB' }} />
                    <select
                      value={columnMapping[header] || ''}
                      onChange={e => setColumnMapping({ ...columnMapping, [header]: e.target.value })}
                      style={{
                        padding: '6px 10px', border: '1px solid #E5E7EB', borderRadius: 6,
                        fontSize: 13, color: columnMapping[header] ? '#111827' : '#9CA3AF',
                        background: columnMapping[header] ? '#EFF6FF' : '#fff',
                      }}
                    >
                      <option value="">— Skip —</option>
                      {LEAD_FIELDS.map(f => (
                        <option key={f.key} value={f.key} disabled={Object.values(columnMapping).includes(f.key) && columnMapping[header] !== f.key}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ─── Step 3: Preview ─── */}
          {(step === 'preview' || step === 'importing') && (
            <div style={cardStyle}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 600, color: '#111827', margin: 0 }}>
                    Preview Import ({mappedRows.length} leads)
                  </h3>
                  <p style={{ fontSize: 13, color: '#6B7280', margin: '4px 0 0' }}>
                    Review the data below before importing
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={skipDuplicates}
                      onChange={e => setSkipDuplicates(e.target.checked)}
                      style={{ accentColor: '#035F9E' }}
                    />
                    <span style={{ fontSize: 13, color: '#374151' }}>Skip duplicates</span>
                  </label>
                  <button
                    onClick={() => setStep('mapping')}
                    disabled={importing}
                    style={{
                      padding: '8px 16px', border: '1px solid #D1D5DB', borderRadius: 6,
                      background: '#fff', color: '#374151', cursor: 'pointer', fontSize: 13,
                    }}
                  >
                    Back
                  </button>
                  <button
                    onClick={handleImport}
                    disabled={importing || mappedRows.length === 0}
                    style={{
                      padding: '8px 20px', border: 'none', borderRadius: 6,
                      background: importing ? '#9CA3AF' : '#16A34A', color: '#fff',
                      cursor: importing ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 500,
                      display: 'flex', alignItems: 'center', gap: 6,
                    }}
                  >
                    {importing ? (
                      <>
                        <div style={{ width: 14, height: 14, border: '2px solid #E5E7EB', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                        Importing...
                      </>
                    ) : (
                      <>
                        <Upload style={{ width: 14, height: 14 }} />
                        Import {mappedRows.length} Leads
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr>
                      <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '1px solid #E5E7EB', color: '#6B7280', fontWeight: 600, fontSize: 11 }}>#</th>
                      {Object.entries(columnMapping).filter(([, v]) => v).map(([, fieldKey]) => (
                        <th key={fieldKey} style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '1px solid #E5E7EB', color: '#6B7280', fontWeight: 600, fontSize: 11, whiteSpace: 'nowrap' }}>
                          {LEAD_FIELDS.find(f => f.key === fieldKey)?.label || fieldKey}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {mappedRows.slice(0, 50).map((row, idx) => {
                      const hasEmail = !!row.email
                      const hasCompany = !!row.company_name
                      const isIncomplete = !hasEmail && !hasCompany

                      return (
                        <tr key={idx} style={{ background: isIncomplete ? '#FEF2F2' : idx % 2 === 0 ? '#fff' : '#F9FAFB' }}>
                          <td style={{ padding: '8px 12px', borderBottom: '1px solid #F3F4F6', color: '#9CA3AF' }}>{idx + 1}</td>
                          {Object.entries(columnMapping).filter(([, v]) => v).map(([, fieldKey]) => (
                            <td key={fieldKey} style={{ padding: '8px 12px', borderBottom: '1px solid #F3F4F6', color: '#374151', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {Array.isArray(row[fieldKey]) ? (row[fieldKey] as string[]).join(', ') : row[fieldKey] != null ? String(row[fieldKey]) : '—'}
                            </td>
                          ))}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                {mappedRows.length > 50 && (
                  <div style={{ textAlign: 'center', padding: 12, fontSize: 12, color: '#9CA3AF' }}>
                    Showing first 50 of {mappedRows.length} rows
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ─── Step 4: Done ─── */}
          {step === 'done' && importResult && (
            <div style={cardStyle}>
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <CheckCircle2 style={{ width: 48, height: 48, color: '#16A34A', margin: '0 auto 16px' }} />
                <h3 style={{ fontSize: 20, fontWeight: 700, color: '#111827', marginBottom: 8 }}>Import Complete</h3>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginBottom: 24 }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 28, fontWeight: 700, color: '#16A34A' }}>{importResult.created}</div>
                    <div style={{ fontSize: 13, color: '#6B7280' }}>Created</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 28, fontWeight: 700, color: '#F97316' }}>{importResult.duplicates}</div>
                    <div style={{ fontSize: 13, color: '#6B7280' }}>Duplicates {skipDuplicates ? 'Skipped' : 'Found'}</div>
                  </div>
                </div>

                {importResult.duplicate_details && importResult.duplicate_details.length > 0 && (
                  <div style={{ textAlign: 'left', marginBottom: 24, maxWidth: 500, margin: '0 auto 24px' }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Duplicate Details</div>
                    <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid #E5E7EB', borderRadius: 6 }}>
                      {importResult.duplicate_details.map((dup: any, i: number) => (
                        <div key={i} style={{ padding: '8px 12px', borderBottom: '1px solid #F3F4F6', fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                          <XCircle style={{ width: 14, height: 14, color: '#F97316', flexShrink: 0 }} />
                          <span style={{ color: '#6B7280' }}>Row {dup.row_index + 1}:</span>
                          <span style={{ color: '#374151' }}>
                            Matched on {dup.field === 'email' ? 'email' : 'NMLS ID'}: <strong>{dup.value}</strong>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
                  <button
                    onClick={() => router.push('/leads')}
                    style={{
                      padding: '10px 24px', background: '#035F9E', color: '#fff', border: 'none',
                      borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500,
                    }}
                  >
                    View Leads
                  </button>
                  <button
                    onClick={() => { setStep('upload'); setCsvHeaders([]); setCsvRows([]); setColumnMapping({}); setImportResult(null); setError(null) }}
                    style={{
                      padding: '10px 24px', border: '1px solid #D1D5DB', borderRadius: 6,
                      background: '#fff', color: '#374151', cursor: 'pointer', fontSize: 13,
                    }}
                  >
                    Import Another
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </Layout>
  )
}
