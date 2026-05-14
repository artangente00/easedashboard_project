'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { Search, RefreshCw, Upload, Plus, Settings, ChevronRight } from 'lucide-react'

// Lazy-load the heavy state-detail view (~750 LOC) and pricing-settings modal
// (~380 LOC). They're both gated behind user actions (click into a state /
// open the pricing modal), so deferring them shaves ~1,100 LOC from the
// admin route's initial JS bundle.
const SosFilingsStateDetail = dynamic(() => import('./SosFilingsStateDetail'), { ssr: false })
const ElitePricingSettings = dynamic(() => import('./ElitePricingSettings'), { ssr: false })

/* ─── Types ──────────────────────────────────────────────────────────── */

interface JurisdictionRow {
  code: string
  name: string
  type: string
  filing_count: number
  types_configured: number
  total_filing_types: number
  data_status: 'complete' | 'partial' | 'no_data'
  last_verified: string | null
}

/* ─── Constants ──────────────────────────────────────────────────────── */

function normalizeType(type: string): 'State' | 'Territory' | 'District' {
  const t = type.toLowerCase()
  if (t === 'district') return 'District'
  if (t === 'territory') return 'Territory'
  return 'State'
}

/* ─── Component ──────────────────────────────────────────────────────── */

export default function SosFilingsTab() {
  const [jurisdictions, setJurisdictions] = useState<JurisdictionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedState, setSelectedState] = useState<string | null>(null)
  const [showPricing, setShowPricing] = useState(false)
  const [showImport, setShowImport] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/sos-filings/jurisdictions')
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json()
      setJurisdictions(data)
    } catch (err) {
      console.error('Failed to fetch SoS filings:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const filtered = useMemo(() => {
    if (!search) return jurisdictions
    const q = search.toLowerCase()
    return jurisdictions.filter(j =>
      j.code.toLowerCase().includes(q) ||
      j.name.toLowerCase().includes(q)
    )
  }, [jurisdictions, search])

  if (selectedState) {
    const j = jurisdictions.find(j => j.code === selectedState)
    return (
      <SosFilingsStateDetail
        stateCode={selectedState}
        stateName={j?.name || selectedState}
        stateType={j ? normalizeType(j.type) : 'State'}
        onBack={() => { setSelectedState(null); fetchData() }}
      />
    )
  }

  return (
    <div>
      {/* Toolbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
            <input
              type="text"
              placeholder="Filter by state..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                paddingLeft: '34px', paddingRight: '12px', paddingTop: '8px', paddingBottom: '8px',
                border: '1px solid #DEE2E6', borderRadius: '6px', fontSize: '14px', width: '240px',
              }}
            />
          </div>
          <span style={{ color: '#6C757D', fontSize: '13px' }}>{filtered.length} jurisdictions</span>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setShowPricing(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px',
              border: '1px solid #DEE2E6', borderRadius: '6px', background: '#FFF',
              fontSize: '13px', cursor: 'pointer', color: '#374151',
            }}
          >
            <Settings size={14} /> Pricing Settings
          </button>
          <button
            onClick={() => setShowImport(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px',
              border: '1px solid #DEE2E6', borderRadius: '6px', background: '#FFF',
              fontSize: '13px', cursor: 'pointer', color: '#374151',
            }}
          >
            <Upload size={14} /> Import XLSX
          </button>
          <button
            onClick={fetchData}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px',
              border: '1px solid #DEE2E6', borderRadius: '6px', background: '#FFF',
              fontSize: '13px', cursor: 'pointer', color: '#374151',
            }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            onClick={() => setSelectedState('__new__')}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px',
              border: 'none', borderRadius: '6px', background: '#035F9E', color: '#FFF',
              fontSize: '13px', cursor: 'pointer', fontWeight: 500,
            }}
          >
            <Plus size={14} /> Add New
          </button>
        </div>
      </div>

      {/* Jurisdiction table */}
      <div style={{ border: '1px solid #E5E7EB', borderRadius: '8px', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
              <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 600, color: '#374151', width: '70px' }}>Code</th>
              <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 600, color: '#374151', width: '180px' }}>State Name</th>
              <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 600, color: '#374151', width: '90px' }}>Type</th>
              <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 600, color: '#374151', width: '140px' }}>Filing Types</th>
              <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 600, color: '#374151', width: '180px' }}>Data Completeness</th>
              <th style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 600, color: '#374151', width: '120px' }}>Last Verified</th>
              <th style={{ width: '40px' }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: '#9CA3AF' }}>Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: '#9CA3AF' }}>No jurisdictions found</td></tr>
            ) : filtered.map(j => {
              const displayType = normalizeType(j.type)
              const totalTypes = j.total_filing_types || 14
              const completeness = j.data_status === 'complete' ? 'complete' : j.data_status === 'partial' ? 'partial' : 'empty'
              return (
                <tr
                  key={j.code}
                  onClick={() => setSelectedState(j.code)}
                  style={{ borderBottom: '1px solid #F3F4F6', cursor: 'pointer' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ padding: '10px 12px', color: '#374151', fontWeight: 600 }}>{j.code}</td>
                  <td style={{ padding: '10px 12px', color: '#374151' }}>{j.name}</td>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{
                      display: 'inline-block', padding: '2px 8px', borderRadius: '9999px', fontSize: '12px',
                      background: displayType === 'State' ? '#EBF5FF' : displayType === 'District' ? '#F3E8FF' : '#FEF3C7',
                      color: displayType === 'State' ? '#035F9E' : displayType === 'District' ? '#7C3AED' : '#92400E',
                    }}>
                      {displayType}
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px', color: '#374151' }}>
                    {j.types_configured} of {totalTypes}
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <CompletenessBar configured={j.types_configured} total={totalTypes} completeness={completeness} />
                  </td>
                  <td style={{ padding: '10px 12px', color: '#6C757D', fontSize: '12px' }}>
                    {j.last_verified ? new Date(j.last_verified).toLocaleDateString() : '-'}
                  </td>
                  <td style={{ padding: '10px 12px', color: '#9CA3AF' }}>
                    <ChevronRight size={16} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Pricing Settings Modal */}
      {showPricing && <ElitePricingSettings onClose={() => setShowPricing(false)} />}

      {/* Import Modal */}
      {showImport && (
        <BulkImportModal
          onClose={() => setShowImport(false)}
          onComplete={() => { setShowImport(false); fetchData() }}
        />
      )}
    </div>
  )
}

/* ─── Sub-components ─────────────────────────────────────────────────── */

function CompletenessBar({ configured, total, completeness }: { configured: number; total: number; completeness: string }) {
  const pct = total > 0 ? Math.round((configured / total) * 100) : 0
  const color = completeness === 'complete' ? '#16A34A' : completeness === 'partial' ? '#EAB308' : '#D1D5DB'
  const bg = completeness === 'complete' ? '#DCFCE7' : completeness === 'partial' ? '#FEF9C3' : '#F3F4F6'

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <div style={{ flex: 1, height: '6px', background: bg, borderRadius: '3px', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: '3px', transition: 'width 0.3s' }} />
      </div>
      <span style={{ fontSize: '12px', color: '#6C757D', minWidth: '32px' }}>{pct}%</span>
    </div>
  )
}

function BulkImportModal({ onClose, onComplete }: { onClose: () => void; onComplete: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<any | null>(null)
  const [loading, setLoading] = useState(false)
  const [applying, setApplying] = useState(false)
  const [result, setResult] = useState<any | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handlePreview = async () => {
    if (!file) return
    setLoading(true)
    setError(null)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/admin/bulk-import?table=sos_filings&action=preview', {
        method: 'POST', body: form,
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || 'Preview failed')
      }
      setPreview(await res.json())
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleApply = async () => {
    if (!file) return
    setApplying(true)
    setError(null)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/admin/bulk-import?table=sos_filings&action=apply&mode=upsert', {
        method: 'POST', body: form,
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || 'Import failed')
      }
      setResult(await res.json())
    } catch (err: any) {
      setError(err.message)
    } finally {
      setApplying(false)
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)' }} onClick={onClose} />
      <div style={{ position: 'relative', background: '#FFF', borderRadius: '10px', padding: '24px', width: '100%', maxWidth: '600px', maxHeight: '80vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#1B3A5C' }}>Bulk Import — SoS Filings</h3>
          <button onClick={onClose} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#6C757D', fontSize: '20px' }}>×</button>
        </div>

        {!result ? (
          <>
            <div style={{ marginBottom: '20px' }}>
              <input type="file" accept=".xlsx,.xls" onChange={e => { setFile(e.target.files?.[0] || null); setPreview(null) }} style={{ fontSize: '14px' }} />
            </div>
            {file && !preview && (
              <button onClick={handlePreview} disabled={loading} style={{
                padding: '8px 18px', border: 'none', borderRadius: '6px',
                background: loading ? '#93C5FD' : '#035F9E', color: '#FFF',
                fontSize: '14px', cursor: loading ? 'default' : 'pointer', fontWeight: 500,
              }}>
                {loading ? 'Analyzing...' : 'Preview Changes'}
              </button>
            )}
            {preview && (
              <div>
                <div style={{ padding: '12px', background: '#F0F9FF', borderRadius: '6px', marginBottom: '16px', fontSize: '14px' }}>
                  <strong>{preview.row_count}</strong> rows found in <strong>{preview.file_name}</strong>
                  <div style={{ marginTop: '8px', color: '#6C757D', fontSize: '13px' }}>Columns: {preview.headers?.join(', ')}</div>
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button onClick={onClose} style={{ padding: '8px 18px', border: '1px solid #DEE2E6', borderRadius: '6px', background: '#FFF', fontSize: '14px', cursor: 'pointer' }}>Cancel</button>
                  <button onClick={handleApply} disabled={applying} style={{
                    padding: '8px 18px', border: 'none', borderRadius: '6px',
                    background: applying ? '#93C5FD' : '#059669', color: '#FFF',
                    fontSize: '14px', cursor: applying ? 'default' : 'pointer', fontWeight: 500,
                  }}>
                    {applying ? 'Importing...' : `Import ${preview.row_count} Rows`}
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div>
            <div style={{ padding: '16px', background: '#F0FDF4', borderRadius: '6px', marginBottom: '16px' }}>
              <div style={{ fontSize: '16px', fontWeight: 600, color: '#059669', marginBottom: '8px' }}>Import Complete</div>
              <div style={{ fontSize: '14px', color: '#374151' }}>
                <strong>{result.inserted}</strong> rows inserted
                {result.total_errors > 0 && <span style={{ color: '#DC3545' }}> ({result.total_errors} errors)</span>}
              </div>
            </div>
            <button onClick={onComplete} style={{
              padding: '8px 18px', border: 'none', borderRadius: '6px',
              background: '#035F9E', color: '#FFF', fontSize: '14px', cursor: 'pointer', fontWeight: 500,
            }}>Done</button>
          </div>
        )}

        {error && (
          <div style={{ padding: '10px', background: '#FEE2E2', color: '#DC2626', borderRadius: '6px', fontSize: '13px', marginTop: '14px' }}>{error}</div>
        )}
      </div>
    </div>
  )
}
