'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, RefreshCw, Search, Edit3, Trash2, Upload, X } from 'lucide-react'
import { api, ApiError } from '@/lib/api-client'

interface Column {
  key: string
  label: string
  width?: string
}

interface ConfigTableEditorProps {
  tabId: string
  endpoint: string
  columns: Column[]
  defaultParams?: Record<string, string>
}

export default function ConfigTableEditor({ tabId, endpoint, columns, defaultParams }: ConfigTableEditorProps) {
  const [items, setItems] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const perPage = 50

  // Modal state
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState<any | null>(null)
  const [formData, setFormData] = useState<Record<string, any>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  // Delete confirmation
  const [deleteId, setDeleteId] = useState<string | null>(null)

  // Bulk import
  const [showImport, setShowImport] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      // Merge default params (e.g., filing_type=MCR)
      if (defaultParams) {
        Object.entries(defaultParams).forEach(([k, v]) => params.set(k, v))
      }
      if (search) {
        if (['bond-config', 'filing-config', 'mcr-config', 'state-specific-config', 'agency-directory', 'sos-filings'].includes(tabId)) {
          params.set('state', search)
        }
      }
      if (tabId === 'obligation-templates') {
        params.set('page', String(page))
        params.set('per_page', String(perPage))
        if (search) params.set('state', search)
      }

      // Use the shared `api` helper so the Cognito Bearer token is attached.
      // Direct `fetch('/api/v1/...')` calls from the browser bypass the
      // Next.js proxy and don't carry the JWT — every request was 401'ing
      // and the Requirements Admin page rendered an empty config table.
      const paramsObject: Record<string, any> = {}
      params.forEach((v, k) => { paramsObject[k] = v })
      const data = await api.get<any>(endpoint, paramsObject)
      setItems(data?.items || [])
      setTotal(data?.total || data?.items?.length || 0)
    } catch (err) {
      console.error('Failed to fetch config data:', err)
    } finally {
      setLoading(false)
    }
  }, [endpoint, search, page, tabId, defaultParams])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleCreate = () => {
    setEditItem(null)
    setFormData({})
    setSubmitError(null)
    setShowModal(true)
  }

  const handleEdit = (item: any) => {
    setEditItem(item)
    setFormData({ ...item })
    setSubmitError(null)
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setSubmitError(null)

    try {
      const isEdit = !!editItem
      // Strip id, created_at, updated_at, deleted_at from form data
      const { id, created_at, updated_at, deleted_at, updated_by, ...body } = formData
      // Merge default params into body for creates (e.g., auto-set filing_type)
      const bodyWithDefaults = isEdit ? body : { ...body, ...defaultParams }

      if (isEdit) {
        await api.put(`${endpoint}/${editItem.id}`, bodyWithDefaults)
      } else {
        await api.post(endpoint, bodyWithDefaults)
      }

      setShowModal(false)
      fetchData()
    } catch (err: any) {
      const detail = err instanceof ApiError ? (err.body?.detail || err.message) : (err?.message || 'Failed to save')
      setSubmitError(detail)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`${endpoint}/${id}`)
      setDeleteId(null)
      fetchData()
    } catch (err) {
      console.error('Delete failed:', err)
    }
  }

  const formatValue = (val: any) => {
    if (val === null || val === undefined) return '-'
    if (typeof val === 'number') {
      if (val >= 1000) return `$${val.toLocaleString()}`
      return String(val)
    }
    if (typeof val === 'boolean') return val ? 'Yes' : 'No'
    const s = String(val)
    return s.length > 60 ? s.substring(0, 57) + '...' : s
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
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              style={{
                paddingLeft: '34px', paddingRight: '12px', paddingTop: '8px', paddingBottom: '8px',
                border: '1px solid #DEE2E6', borderRadius: '6px', fontSize: '14px', width: '240px',
              }}
            />
          </div>
          <span style={{ color: '#6C757D', fontSize: '13px' }}>{total} items</span>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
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
            onClick={handleCreate}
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

      {/* Data table */}
      <div style={{ border: '1px solid #E5E7EB', borderRadius: '8px', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
              {columns.map(col => (
                <th key={col.key} style={{
                  textAlign: 'left', padding: '10px 12px', fontWeight: 600,
                  color: '#374151', width: col.width,
                }}>
                  {col.label}
                </th>
              ))}
              <th style={{ width: '80px', textAlign: 'right', padding: '10px 12px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={columns.length + 1} style={{ padding: '40px', textAlign: 'center', color: '#9CA3AF' }}>Loading...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={columns.length + 1} style={{ padding: '40px', textAlign: 'center', color: '#9CA3AF' }}>No items found</td></tr>
            ) : items.map((item, idx) => (
              <tr
                key={item.id || idx}
                style={{ borderBottom: '1px solid #F3F4F6', cursor: 'pointer' }}
                onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                onClick={() => handleEdit(item)}
              >
                {columns.map(col => (
                  <td key={col.key} style={{ padding: '10px 12px', color: '#374151' }}>
                    {formatValue(item[col.key])}
                  </td>
                ))}
                <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                  <button
                    onClick={e => { e.stopPropagation(); handleEdit(item) }}
                    style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#6C757D', padding: '4px', marginRight: '4px' }}
                    title="Edit"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    onClick={e => { e.stopPropagation(); setDeleteId(item.id) }}
                    style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#DC3545', padding: '4px' }}
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {total > perPage && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '16px' }}>
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            style={{ padding: '6px 14px', border: '1px solid #DEE2E6', borderRadius: '6px', background: '#FFF', cursor: page === 1 ? 'default' : 'pointer', opacity: page === 1 ? 0.5 : 1, fontSize: '13px' }}
          >
            Previous
          </button>
          <span style={{ padding: '6px 14px', fontSize: '13px', color: '#6C757D' }}>
            Page {page} of {Math.ceil(total / perPage)}
          </span>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={page >= Math.ceil(total / perPage)}
            style={{ padding: '6px 14px', border: '1px solid #DEE2E6', borderRadius: '6px', background: '#FFF', cursor: page >= Math.ceil(total / perPage) ? 'default' : 'pointer', opacity: page >= Math.ceil(total / perPage) ? 0.5 : 1, fontSize: '13px' }}
          >
            Next
          </button>
        </div>
      )}

      {/* Edit/Create Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)' }} onClick={() => setShowModal(false)} />
          <div style={{ position: 'relative', background: '#FFF', borderRadius: '10px', padding: '24px', width: '100%', maxWidth: '560px', maxHeight: '80vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#1B3A5C' }}>
                {editItem ? 'Edit Entry' : 'Add New Entry'}
              </h3>
              <button onClick={() => setShowModal(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#6C757D' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {columns.map(col => (
                <div key={col.key} style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '4px' }}>
                    {col.label}
                  </label>
                  <input
                    type={col.key.includes('amount') || col.key.includes('fee') || col.key.includes('month') || col.key.includes('day') ? 'number' : 'text'}
                    value={formData[col.key] ?? ''}
                    onChange={e => setFormData(prev => ({ ...prev, [col.key]: e.target.value }))}
                    style={{
                      width: '100%', padding: '8px 12px', border: '1px solid #DEE2E6',
                      borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box',
                    }}
                  />
                </div>
              ))}

              {/* Notes field (always available) */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '4px' }}>
                  Notes
                </label>
                <textarea
                  value={formData.notes ?? ''}
                  onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  rows={3}
                  style={{
                    width: '100%', padding: '8px 12px', border: '1px solid #DEE2E6',
                    borderRadius: '6px', fontSize: '14px', resize: 'vertical', boxSizing: 'border-box',
                  }}
                />
              </div>

              {submitError && (
                <div style={{ padding: '10px', background: '#FEE2E2', color: '#DC2626', borderRadius: '6px', fontSize: '13px', marginBottom: '14px' }}>
                  {submitError}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{ padding: '8px 18px', border: '1px solid #DEE2E6', borderRadius: '6px', background: '#FFF', fontSize: '14px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '8px 18px', border: 'none', borderRadius: '6px',
                    background: submitting ? '#93C5FD' : '#035F9E', color: '#FFF',
                    fontSize: '14px', cursor: submitting ? 'default' : 'pointer', fontWeight: 500,
                  }}
                >
                  {submitting ? 'Saving...' : (editItem ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteId && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)' }} onClick={() => setDeleteId(null)} />
          <div style={{ position: 'relative', background: '#FFF', borderRadius: '10px', padding: '24px', width: '100%', maxWidth: '400px', boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: 600, color: '#1B3A5C' }}>Confirm Delete</h3>
            <p style={{ color: '#6C757D', fontSize: '14px', margin: '0 0 20px' }}>
              Are you sure you want to delete this entry? This action can be undone by an administrator.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setDeleteId(null)}
                style={{ padding: '8px 18px', border: '1px solid #DEE2E6', borderRadius: '6px', background: '#FFF', fontSize: '14px', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteId)}
                style={{ padding: '8px 18px', border: 'none', borderRadius: '6px', background: '#DC3545', color: '#FFF', fontSize: '14px', cursor: 'pointer', fontWeight: 500 }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {showImport && (
        <BulkImportModal
          tabId={tabId}
          defaultParams={defaultParams}
          onClose={() => setShowImport(false)}
          onComplete={() => { setShowImport(false); fetchData() }}
        />
      )}
    </div>
  )
}


function BulkImportModal({ tabId, defaultParams, onClose, onComplete }: { tabId: string; defaultParams?: Record<string, string>; onClose: () => void; onComplete: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<any | null>(null)
  const [loading, setLoading] = useState(false)
  const [applying, setApplying] = useState(false)
  const [result, setResult] = useState<any | null>(null)
  const [error, setError] = useState<string | null>(null)

  const TABLE_MAP: Record<string, string> = {
    'bond-config': 'bond_config',
    'filing-config': 'filing_config',
    'mcr-config': 'filing_config',
    'state-specific-config': 'filing_config',
    'agency-directory': 'agency_directory',
    'obligation-templates': 'obligation_templates',
    'sos-annual-filings': 'sos_filings',
    'sos-filings': 'sos_filings',
  }

  const handlePreview = async () => {
    if (!file) return
    setLoading(true)
    setError(null)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch(`/api/admin/bulk-import?table=${TABLE_MAP[tabId]}&action=preview`, {
        method: 'POST',
        body: form,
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
      const res = await fetch(`/api/admin/bulk-import?table=${TABLE_MAP[tabId]}&action=apply&mode=upsert`, {
        method: 'POST',
        body: form,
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
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#1B3A5C' }}>
            Bulk Import
          </h3>
          <button onClick={onClose} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#6C757D' }}>
            <X size={20} />
          </button>
        </div>

        {!result ? (
          <>
            {/* File upload */}
            <div style={{ marginBottom: '20px' }}>
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={e => { setFile(e.target.files?.[0] || null); setPreview(null) }}
                style={{ fontSize: '14px' }}
              />
            </div>

            {file && !preview && (
              <button
                onClick={handlePreview}
                disabled={loading}
                style={{
                  padding: '8px 18px', border: 'none', borderRadius: '6px',
                  background: loading ? '#93C5FD' : '#035F9E', color: '#FFF',
                  fontSize: '14px', cursor: loading ? 'default' : 'pointer', fontWeight: 500,
                }}
              >
                {loading ? 'Analyzing...' : 'Preview Changes'}
              </button>
            )}

            {preview && (
              <div>
                <div style={{ padding: '12px', background: '#F0F9FF', borderRadius: '6px', marginBottom: '16px', fontSize: '14px' }}>
                  <strong>{preview.row_count}</strong> rows found in <strong>{preview.file_name}</strong>
                  <div style={{ marginTop: '8px', color: '#6C757D', fontSize: '13px' }}>
                    Columns: {preview.headers?.join(', ')}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button
                    onClick={onClose}
                    style={{ padding: '8px 18px', border: '1px solid #DEE2E6', borderRadius: '6px', background: '#FFF', fontSize: '14px', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleApply}
                    disabled={applying}
                    style={{
                      padding: '8px 18px', border: 'none', borderRadius: '6px',
                      background: applying ? '#93C5FD' : '#059669', color: '#FFF',
                      fontSize: '14px', cursor: applying ? 'default' : 'pointer', fontWeight: 500,
                    }}
                  >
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
                {result.total_errors > 0 && (
                  <span style={{ color: '#DC3545' }}> ({result.total_errors} errors)</span>
                )}
              </div>
            </div>
            <button
              onClick={onComplete}
              style={{
                padding: '8px 18px', border: 'none', borderRadius: '6px',
                background: '#035F9E', color: '#FFF', fontSize: '14px', cursor: 'pointer', fontWeight: 500,
              }}
            >
              Done
            </button>
          </div>
        )}

        {error && (
          <div style={{ padding: '10px', background: '#FEE2E2', color: '#DC2626', borderRadius: '6px', fontSize: '13px', marginTop: '14px' }}>
            {error}
          </div>
        )}
      </div>
    </div>
  )
}
