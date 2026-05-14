'use client'

import { useState, useEffect } from 'react'
import { apiClient } from '@/lib/api-client'

interface Evidence {
  id: string
  obligation_id: string
  fileName: string
  fileUrl: string
  fileSize?: number | null
  mimeType?: string | null
  uploadedByName: string
  createdAt: string
  notes?: string | null
}

interface ObligationEvidenceProps {
  obligationId: string
  clientId: string
}

export default function ObligationEvidence({ obligationId, clientId }: ObligationEvidenceProps) {
  const [items, setItems] = useState<Evidence[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    fetchEvidence()
  }, [obligationId])

  const fetchEvidence = async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/obligations/${obligationId}/evidence`)
      if (res.ok) {
        const data = await res.json()
        setItems(data)
      }
    } catch (err) {
      console.error('Error fetching evidence:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      // Step 1: Upload file to S3 via storage endpoint
      const formData = new FormData()
      formData.append('file', file)
      formData.append('bucket', 'obligation-evidence')
      formData.append('path_prefix', `${clientId}/${obligationId}`)

      const uploadResult = await apiClient<{ url: string }>('/storage/upload', {
        method: 'POST',
        body: formData,
        raw: true,
      })

      // Step 2: Create evidence record
      const res = await fetch(`/api/obligations/${obligationId}/evidence`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_name: file.name,
          file_url: uploadResult.url,
          file_size: file.size,
          mime_type: file.type,
        }),
      })

      if (res.ok) {
        await fetchEvidence()
      } else {
        throw new Error('Failed to create evidence record')
      }
    } catch (err) {
      console.error('Error uploading evidence:', err)
      alert('Failed to upload file')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleDelete = async (evidenceId: string) => {
    if (!confirm('Delete this evidence file?')) return
    try {
      const res = await fetch(`/api/obligations/${obligationId}/evidence/${evidenceId}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        await fetchEvidence()
      }
    } catch (err) {
      console.error('Error deleting evidence:', err)
    }
  }

  const fmtSize = (bytes?: number | null): string => {
    if (!bytes) return ''
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <p style={{ fontSize: 11, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Evidence / Documents
        </p>
        <label style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          padding: '4px 10px', fontSize: 11, fontWeight: 500,
          background: '#2563EB', color: '#fff', borderRadius: 4,
          cursor: uploading ? 'wait' : 'pointer',
          opacity: uploading ? 0.6 : 1,
        }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          {uploading ? 'Uploading...' : 'Upload'}
          <input type="file" onChange={handleUpload} disabled={uploading} style={{ display: 'none' }} />
        </label>
      </div>

      {loading ? (
        <p style={{ fontSize: 12, color: '#9CA3AF' }}>Loading...</p>
      ) : items.length === 0 ? (
        <p style={{ fontSize: 12, color: '#9CA3AF', fontStyle: 'italic' }}>No evidence uploaded yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {items.map(ev => (
            <div key={ev.id} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '6px 10px', background: '#fff', border: '1px solid #E5E7EB', borderRadius: 6,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                <div style={{ minWidth: 0 }}>
                  <p style={{ fontSize: 12, fontWeight: 500, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {ev.fileName}
                  </p>
                  <p style={{ fontSize: 10, color: '#9CA3AF' }}>
                    {fmtSize(ev.fileSize)}{ev.uploadedByName ? ` · ${ev.uploadedByName}` : ''} · {fmtDate(ev.createdAt)}
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <a
                  href={ev.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ padding: 4, color: '#2563EB', borderRadius: 4 }}
                  title="Download"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                </a>
                <button
                  onClick={() => handleDelete(ev.id)}
                  style={{ padding: 4, color: '#EF4444', background: 'none', border: 'none', borderRadius: 4, cursor: 'pointer' }}
                  title="Delete"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
