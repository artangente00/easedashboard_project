'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import {
  ArrowLeft,
  Edit,
  Trash2,
  Download,
  ExternalLink,
  FileText,
  Upload,
  X,
  Eye,
  Link,
  Check,
} from 'lucide-react'
import { useRef } from 'react'
import FileTypeIcon from '@/components/shared/FileTypeIcon'
import type { RegulatoryIntelligenceDocument } from '@/lib/regulatory-intelligence/types'
import { useAuth } from '@/context/AuthContext'
import type { RegulatoryIntelligence } from '@/lib/regulatory-intelligence/types'

const STATE_OPTIONS = [
  { value: 'AL', label: 'Alabama' },
  { value: 'AK', label: 'Alaska' },
  { value: 'AZ', label: 'Arizona' },
  { value: 'AR', label: 'Arkansas' },
  { value: 'CA', label: 'California' },
  { value: 'CO', label: 'Colorado' },
  { value: 'CT', label: 'Connecticut' },
  { value: 'DE', label: 'Delaware' },
  { value: 'FL', label: 'Florida' },
  { value: 'GA', label: 'Georgia' },
  { value: 'HI', label: 'Hawaii' },
  { value: 'ID', label: 'Idaho' },
  { value: 'IL', label: 'Illinois' },
  { value: 'IN', label: 'Indiana' },
  { value: 'IA', label: 'Iowa' },
  { value: 'KS', label: 'Kansas' },
  { value: 'KY', label: 'Kentucky' },
  { value: 'LA', label: 'Louisiana' },
  { value: 'ME', label: 'Maine' },
  { value: 'MD', label: 'Maryland' },
  { value: 'MA', label: 'Massachusetts' },
  { value: 'MI', label: 'Michigan' },
  { value: 'MN', label: 'Minnesota' },
  { value: 'MS', label: 'Mississippi' },
  { value: 'MO', label: 'Missouri' },
  { value: 'MT', label: 'Montana' },
  { value: 'NE', label: 'Nebraska' },
  { value: 'NV', label: 'Nevada' },
  { value: 'NH', label: 'New Hampshire' },
  { value: 'NJ', label: 'New Jersey' },
  { value: 'NM', label: 'New Mexico' },
  { value: 'NY', label: 'New York' },
  { value: 'NC', label: 'North Carolina' },
  { value: 'ND', label: 'North Dakota' },
  { value: 'OH', label: 'Ohio' },
  { value: 'OK', label: 'Oklahoma' },
  { value: 'OR', label: 'Oregon' },
  { value: 'PA', label: 'Pennsylvania' },
  { value: 'RI', label: 'Rhode Island' },
  { value: 'SC', label: 'South Carolina' },
  { value: 'SD', label: 'South Dakota' },
  { value: 'TN', label: 'Tennessee' },
  { value: 'TX', label: 'Texas' },
  { value: 'UT', label: 'Utah' },
  { value: 'VT', label: 'Vermont' },
  { value: 'VA', label: 'Virginia' },
  { value: 'WA', label: 'Washington' },
  { value: 'WV', label: 'West Virginia' },
  { value: 'WI', label: 'Wisconsin' },
  { value: 'WY', label: 'Wyoming' },
  { value: 'DC', label: 'District of Columbia' },
  { value: 'FEDERAL', label: 'Federal' },
]

const getStateName = (code: string) =>
  STATE_OPTIONS.find((s) => s.value === code)?.label || code

const formatTagForDisplay = (tag: string) => {
  const abbreviations = new Set([
    'lo', 'apr', 'cd', 'le', 'cfpb', 'lei', 'tila', 'respa', 'trid', 'hmda', 'udap', 'heloc', 'qm',
  ])
  return tag
    .split('-')
    .map((word) => {
      const lower = word.toLowerCase()
      return abbreviations.has(lower) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)
    })
    .join(' ')
}

const formatEnforcementType = (type: string) =>
  type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase())

const getTypeBadge = (type: string): React.CSSProperties => {
  const base: React.CSSProperties = {
    fontSize: 11, fontWeight: 500, borderRadius: 4, padding: '2px 8px',
    display: 'inline-block', whiteSpace: 'nowrap',
  }
  switch (type) {
    case 'CONSENT_ORDER':
    case 'CEASE_AND_DESIST':
    case 'LICENSE_REVOCATION':
      return { ...base, background: '#FEF2F2', color: '#991B1B', border: '1px solid #FECACA' }
    case 'SETTLEMENT':
    case 'CIVIL_PENALTY':
    case 'PENALTY_ASSESSMENT':
      return { ...base, background: '#FFF7ED', color: '#9A3412', border: '1px solid #FED7AA' }
    case 'ADMINISTRATIVE_FINDING':
      return { ...base, background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE' }
    case 'LICENSE_SUSPENSION':
    case 'LICENSE_RESTRICTION':
      return { ...base, background: '#FEF9C3', color: '#92400E', border: '1px solid #FDE68A' }
    default:
      return { ...base, background: '#F3F4F6', color: '#374151', border: '1px solid #E5E7EB' }
  }
}

const CARD: React.CSSProperties = {
  backgroundColor: 'white',
  border: '1px solid #E5E7EB',
  borderRadius: 8,
  padding: 24,
  marginBottom: 16,
}

const SECTION_LABEL: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  textTransform: 'uppercase',
  color: '#9CA3AF',
  letterSpacing: '0.06em',
  marginBottom: 12,
  display: 'block',
}

const FIELD_LABEL: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  textTransform: 'uppercase',
  color: '#9CA3AF',
  letterSpacing: '0.06em',
  display: 'block',
  marginBottom: 4,
}

export default function RegulatoryIntelligenceDetailClient() {
  const params = useParams()
  const id = params.id as string
  const router = useRouter()
  const { user } = useAuth()
  const [record, setRecord] = useState<RegulatoryIntelligence | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [draggingOver, setDraggingOver] = useState(false)
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null)
  const [previewDocument, setPreviewDocument] = useState<RegulatoryIntelligenceDocument | null>(null)
  const [isToggling, setIsToggling] = useState(false)
  const [copied, setCopied] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const isEase =
    user?.isEaseTeam === true ||
    (user?.role && ['super_admin', 'admin', 'team_member'].includes(user.role))

  const fetchDocuments = async () => {
    if (!id) return
    try {
      const response = await fetch(`/api/regulatory-intelligence/${id}/documents`)
      if (response.ok) {
        const documents = await response.json()
        setRecord((prev) => (prev ? { ...prev, documents } : null))
      }
    } catch (error) {
      console.error('Error fetching documents:', error)
    }
  }

  const fetchRecord = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/regulatory-intelligence/${id}`)
      if (response.ok) {
        const data = await response.json()
        setRecord(data)
        if (id) await fetchDocuments()
      } else if (response.status === 404) {
        router.push('/regulatory-intelligence')
      }
    } catch (error) {
      console.error('Error fetching record:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this record? This action cannot be undone.')) return
    try {
      const response = await fetch(`/api/regulatory-intelligence/${id}`, { method: 'DELETE' })
      if (response.ok) {
        router.push('/regulatory-intelligence')
      } else {
        alert('Failed to delete record')
      }
    } catch (error) {
      console.error('Error deleting record:', error)
      alert('Failed to delete record')
    }
  }

  const handleToggleClientSafe = async () => {
    if (!record || isToggling) return
    setIsToggling(true)
    try {
      const response = await fetch(`/api/regulatory-intelligence/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_client_safe: !record.is_client_safe }),
      })
      if (response.ok) {
        setRecord((prev) => (prev ? { ...prev, is_client_safe: !prev.is_client_safe } : null))
      } else {
        alert('Failed to update visibility')
      }
    } catch (error) {
      console.error('Error toggling visibility:', error)
      alert('Failed to update visibility')
    } finally {
      setIsToggling(false)
    }
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const formatDate = (date: string | Date) =>
    new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

  const formatDateShort = (date: string | Date) =>
    new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })

  const handleFileUpload = async (file: File) => {
    if (!id) return
    const maxSize = 50 * 1024 * 1024
    if (file.size > maxSize) {
      alert('File size exceeds 50MB limit. Please choose a smaller file.')
      return
    }
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'image/jpeg',
      'image/png',
    ]
    if (!allowedTypes.includes(file.type)) {
      alert('File type not supported. Please upload PDF, Word, Excel, or image files.')
      return
    }
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const response = await fetch(`/api/regulatory-intelligence/${id}/documents`, {
        method: 'POST',
        body: formData,
      })
      if (response.ok) {
        await fetchDocuments()
      } else {
        const error = await response.json()
        alert(`Failed to upload document: ${error.error || 'Unknown error'}`)
      }
    } catch (error: any) {
      console.error('Error uploading file:', error)
      alert(`Failed to upload document: ${error.message || 'Unknown error'}`)
    } finally {
      setUploading(false)
    }
  }

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDraggingOver(true)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setDraggingOver(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDraggingOver(false)
    const files = Array.from(e.dataTransfer.files)
    for (const file of files) await handleFileUpload(file)
  }

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        if (file) await handleFileUpload(file)
      }
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleDeleteDocument = async (documentId: string) => {
    if (!confirm('Are you sure you want to delete this document? This action cannot be undone.')) return
    setDeletingDocId(documentId)
    try {
      const response = await fetch(
        `/api/regulatory-intelligence/${id}/documents/${documentId}`,
        { method: 'DELETE' }
      )
      if (response.ok) {
        await fetchDocuments()
      } else {
        const error = await response.json()
        alert(`Failed to delete document: ${error.error || 'Unknown error'}`)
      }
    } catch (error: any) {
      console.error('Error deleting document:', error)
      alert(`Failed to delete document: ${error.message || 'Unknown error'}`)
    } finally {
      setDeletingDocId(null)
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  useEffect(() => {
    fetchRecord()
  }, [id])

  if (loading) {
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FAFBFC',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: 32,
              height: 32,
              border: '2px solid #E5E7EB',
              borderTopColor: '#035F9E',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
              margin: '0 auto 12px',
            }}
          />
          <p style={{ fontSize: 13, color: '#9CA3AF' }}>Loading record...</p>
        </div>
      </div>
    )
  }

  if (!record) {
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FAFBFC',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 14, color: '#374151', marginBottom: 16 }}>Record not found</p>
          <button
            onClick={() => router.push('/regulatory-intelligence')}
            style={{
              fontSize: 13,
              backgroundColor: '#035F9E',
              color: 'white',
              borderRadius: 6,
              padding: '6px 14px',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Back to List
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        backgroundColor: '#FAFBFC',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div style={{ flex: 1, overflowY: 'auto', padding: 32 }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          {/* Back link */}
          <button
            onClick={() => router.push('/regulatory-intelligence')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              color: '#6B7280',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
              marginBottom: 20,
            }}
            onMouseEnter={(e) => {
              ;(e.currentTarget as HTMLButtonElement).style.color = '#035F9E'
            }}
            onMouseLeave={(e) => {
              ;(e.currentTarget as HTMLButtonElement).style.color = '#6B7280'
            }}
          >
            <ArrowLeft style={{ width: 16, height: 16 }} />
            Regulatory Intelligence
          </button>

          {/* Two-column layout */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 24, alignItems: 'start' }}>
            {/* Main content */}
            <div>
              {/* Header Card */}
              <div style={{ ...CARD, marginBottom: 16 }}>
                {/* Badge row */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 16,
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: '#374151',
                        backgroundColor: '#F3F4F6',
                        border: '1px solid #E5E7EB',
                        borderRadius: 4,
                        padding: '2px 8px',
                      }}
                    >
                      {record.state}
                    </span>
                    <span style={getTypeBadge(record.enforcement_type)}>
                      {formatEnforcementType(record.enforcement_type)}
                    </span>
                  </div>
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 11,
                      fontWeight: 500,
                      color: record.is_client_safe ? '#16A34A' : '#9CA3AF',
                      border: `1px solid ${record.is_client_safe ? '#BBF7D0' : '#E5E7EB'}`,
                      borderRadius: 4,
                      padding: '2px 8px',
                      backgroundColor: record.is_client_safe ? '#F0FDF4' : '#F9FAFB',
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        backgroundColor: record.is_client_safe ? '#16A34A' : '#D1D5DB',
                      }}
                    />
                    {record.is_client_safe ? 'Client Visible' : 'Internal Only'}
                  </span>
                </div>

                {/* Title */}
                <h1
                  style={{
                    fontSize: 24,
                    fontWeight: 600,
                    color: '#111827',
                    margin: '0 0 10px',
                    lineHeight: 1.3,
                  }}
                >
                  {record.title}
                </h1>

                {/* Regulator + date */}
                <p style={{ fontSize: 13, color: '#6B7280', margin: '0 0 16px' }}>
                  {record.regulator_name}
                  {record.date_issued && (
                    <> &bull; {formatDate(record.date_issued)}</>
                  )}
                  {record.respondent_name && (
                    <> &bull; {record.respondent_name}</>
                  )}
                </p>

                {/* Tags */}
                {record.tags && record.tags.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {record.tags.map((tag) => (
                      <span
                        key={tag.id}
                        style={{
                          fontSize: 11,
                          color: '#374151',
                          backgroundColor: '#F3F4F6',
                          border: '1px solid #E5E7EB',
                          borderRadius: 4,
                          padding: '2px 8px',
                        }}
                      >
                        {formatTagForDisplay(tag.tag)}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Summary */}
              <div style={CARD}>
                <span style={SECTION_LABEL}>Summary</span>
                <p
                  style={{
                    fontSize: 14,
                    color: '#374151',
                    lineHeight: 1.6,
                    margin: 0,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {record.summary}
                </p>
              </div>

              {/* Violation Details */}
              {(record.violation_category ||
                record.statute_citation ||
                record.federal_citation) && (
                <div style={CARD}>
                  <span style={SECTION_LABEL}>Violation Details</span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {record.violation_category && (
                      <div>
                        <span style={FIELD_LABEL}>Violation Category</span>
                        <p style={{ fontSize: 13, color: '#374151', margin: 0 }}>
                          {record.violation_category}
                        </p>
                      </div>
                    )}
                    {record.statute_citation && (
                      <div>
                        <span style={FIELD_LABEL}>Statute Citation</span>
                        <p style={{ fontSize: 13, color: '#374151', margin: 0 }}>
                          {record.statute_citation}
                          {record.statute_subsections && record.statute_subsections.length > 0 && (
                            <span style={{ color: '#6B7280' }}>
                              {' '}
                              &mdash; Subsections: {record.statute_subsections.join(', ')}
                            </span>
                          )}
                        </p>
                      </div>
                    )}
                    {record.federal_citation && (
                      <div>
                        <span style={FIELD_LABEL}>Federal Citation</span>
                        <p style={{ fontSize: 13, color: '#374151', margin: 0 }}>
                          {record.federal_citation}
                        </p>
                      </div>
                    )}
                    {record.case_number && (
                      <div>
                        <span style={FIELD_LABEL}>Case / Docket Number</span>
                        <p
                          style={{
                            fontSize: 13,
                            color: '#374151',
                            margin: 0,
                            fontFamily: 'monospace',
                          }}
                        >
                          {record.case_number}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Allegations */}
              {(record.allegations || record.specific_example) && (
                <div style={CARD}>
                  <span style={SECTION_LABEL}>Allegations / Violations</span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {record.allegations && (
                      <p
                        style={{
                          fontSize: 14,
                          color: '#374151',
                          lineHeight: 1.6,
                          margin: 0,
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {record.allegations}
                      </p>
                    )}
                    {record.specific_example && (
                      <div>
                        <span style={FIELD_LABEL}>Specific Example</span>
                        <p
                          style={{
                            fontSize: 14,
                            color: '#374151',
                            lineHeight: 1.6,
                            margin: 0,
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          {record.specific_example}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Penalties & Actions */}
              {(record.outcome_terms || record.penalty_amount || record.license_action) && (
                <div style={CARD}>
                  <span style={SECTION_LABEL}>Penalties &amp; Actions</span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {record.penalty_amount && (
                      <div>
                        <span style={FIELD_LABEL}>Penalty Amount</span>
                        <p
                          style={{
                            fontSize: 16,
                            fontWeight: 600,
                            color: '#111827',
                            margin: 0,
                          }}
                        >
                          $
                          {record.penalty_amount.toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </p>
                      </div>
                    )}
                    {record.license_action && (
                      <div>
                        <span style={FIELD_LABEL}>License Action</span>
                        <p style={{ fontSize: 13, color: '#374151', margin: 0 }}>
                          {record.license_action}
                        </p>
                      </div>
                    )}
                    {record.outcome_terms && (
                      <div>
                        <span style={FIELD_LABEL}>Outcome Terms</span>
                        <p
                          style={{
                            fontSize: 14,
                            color: '#374151',
                            lineHeight: 1.6,
                            margin: 0,
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          {record.outcome_terms}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Key Takeaways for Clients */}
              {record.is_client_safe && (
                <div
                  style={{
                    backgroundColor: '#F0FDF4',
                    border: '1px solid #BBF7D0',
                    borderRadius: 8,
                    padding: 24,
                    marginBottom: 16,
                  }}
                >
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      color: '#166534',
                      letterSpacing: '0.06em',
                      marginBottom: 12,
                      display: 'block',
                    }}
                  >
                    Key Takeaways for Clients
                  </span>
                  <p
                    style={{
                      fontSize: 14,
                      color: '#374151',
                      lineHeight: 1.6,
                      margin: 0,
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {record.summary}
                  </p>
                </div>
              )}

              {/* Documents */}
              <div style={CARD}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 16,
                  }}
                >
                  <span style={{ ...SECTION_LABEL, marginBottom: 0 }}>Documents</span>
                  {record.documents && record.documents.length > 0 && (
                    <span style={{ fontSize: 12, color: '#9CA3AF' }}>
                      {record.documents.length}{' '}
                      {record.documents.length === 1 ? 'document' : 'documents'}
                    </span>
                  )}
                </div>

                {isEase && (
                  <div
                    style={{
                      marginBottom: record.documents && record.documents.length > 0 ? 16 : 0,
                      border: `2px dashed ${draggingOver ? '#035F9E' : '#E5E7EB'}`,
                      borderRadius: 6,
                      backgroundColor: draggingOver ? '#EFF6FF' : 'transparent',
                      transition: 'all 0.15s',
                      padding: record.documents && record.documents.length > 0 ? 12 : 32,
                    }}
                    onDragEnter={handleDragEnter}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    <label
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 8,
                        cursor: 'pointer',
                        color: draggingOver ? '#035F9E' : '#9CA3AF',
                      }}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        onChange={handleFileInput}
                        disabled={uploading}
                        style={{ display: 'none' }}
                        multiple
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.jpg,.jpeg,.png"
                      />
                      {uploading ? (
                        <>
                          <div
                            style={{
                              width: 24,
                              height: 24,
                              border: '2px solid #E5E7EB',
                              borderTopColor: '#035F9E',
                              borderRadius: '50%',
                              animation: 'spin 0.8s linear infinite',
                            }}
                          />
                          <span style={{ fontSize: 13 }}>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload style={{ width: record.documents && record.documents.length > 0 ? 16 : 24, height: record.documents && record.documents.length > 0 ? 16 : 24 }} />
                          <span style={{ fontSize: 13 }}>
                            {record.documents && record.documents.length > 0
                              ? 'Drop files or click to add more'
                              : 'Drag and drop files here or click to browse'}
                          </span>
                          <span style={{ fontSize: 11, color: '#9CA3AF' }}>
                            PDF, Word, Excel, or images (max 50MB)
                          </span>
                        </>
                      )}
                    </label>
                  </div>
                )}

                {record.documents && record.documents.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {record.documents.map((doc) => (
                      <div
                        key={doc.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 12px',
                          border: '1px solid #E5E7EB',
                          borderRadius: 6,
                          backgroundColor: 'white',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            flex: 1,
                            minWidth: 0,
                          }}
                        >
                          <FileTypeIcon fileName={doc.file_name} className="w-8 h-8 flex-shrink-0" />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p
                              style={{
                                fontSize: 13,
                                fontWeight: 500,
                                color: '#111827',
                                margin: 0,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {doc.file_name}
                            </p>
                            <div style={{ display: 'flex', gap: 12, marginTop: 2 }}>
                              {doc.file_size && (
                                <span style={{ fontSize: 11, color: '#9CA3AF' }}>
                                  {formatFileSize(doc.file_size)}
                                </span>
                              )}
                              {doc.uploaded_at && (
                                <span style={{ fontSize: 11, color: '#9CA3AF' }}>
                                  {formatDateShort(doc.uploaded_at)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: 12 }}>
                          <button
                            onClick={() => setPreviewDocument(doc)}
                            style={{
                              padding: 6,
                              color: '#035F9E',
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              borderRadius: 4,
                              display: 'flex',
                            }}
                            title="Preview"
                          >
                            <Eye style={{ width: 16, height: 16 }} />
                          </button>
                          <a
                            href={doc.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              padding: 6,
                              color: '#6B7280',
                              display: 'flex',
                              borderRadius: 4,
                            }}
                            title="Download"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Download style={{ width: 16, height: 16 }} />
                          </a>
                          {isEase && (
                            <button
                              onClick={() => handleDeleteDocument(doc.id)}
                              disabled={deletingDocId === doc.id}
                              style={{
                                padding: 6,
                                color: '#EF4444',
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                borderRadius: 4,
                                display: 'flex',
                                opacity: deletingDocId === doc.id ? 0.5 : 1,
                              }}
                              title="Delete"
                            >
                              {deletingDocId === doc.id ? (
                                <div
                                  style={{
                                    width: 16,
                                    height: 16,
                                    border: '2px solid #FECACA',
                                    borderTopColor: '#EF4444',
                                    borderRadius: '50%',
                                    animation: 'spin 0.8s linear infinite',
                                  }}
                                />
                              ) : (
                                <Trash2 style={{ width: 16, height: 16 }} />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : !isEase ? (
                  <div style={{ textAlign: 'center', padding: '24px 0', color: '#9CA3AF' }}>
                    <FileText
                      style={{ width: 24, height: 24, margin: '0 auto 8px', display: 'block', opacity: 0.5 }}
                    />
                    <p style={{ fontSize: 13, margin: 0 }}>No documents available</p>
                  </div>
                ) : null}
              </div>

              {/* Internal Notes (EASE only) */}
              {isEase && record.internal_notes && (
                <div
                  style={{
                    backgroundColor: 'white',
                    border: '1px solid #E5E7EB',
                    borderLeft: '3px solid #F59E0B',
                    borderRadius: 8,
                    padding: 24,
                    marginBottom: 16,
                  }}
                >
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      color: '#9CA3AF',
                      letterSpacing: '0.06em',
                      marginBottom: 12,
                      display: 'block',
                    }}
                  >
                    Internal Notes &mdash; EASE Only
                  </span>
                  <p
                    style={{
                      fontSize: 14,
                      color: '#374151',
                      lineHeight: 1.6,
                      margin: 0,
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {record.internal_notes}
                  </p>
                </div>
              )}

              {/* Related Findings */}
              <div style={{ ...CARD, marginBottom: 0 }}>
                <span style={SECTION_LABEL}>Related Findings</span>
                <p style={{ fontSize: 13, color: '#6B7280', margin: '0 0 12px' }}>
                  Other findings from {getStateName(record.state)} or the same violation category.
                </p>
                <div style={{ display: 'flex', gap: 12 }}>
                  <a
                    href={`/regulatory-intelligence?state=${record.state}`}
                    style={{
                      fontSize: 12,
                      color: '#035F9E',
                      textDecoration: 'none',
                      border: '1px solid #035F9E',
                      borderRadius: 6,
                      padding: '5px 12px',
                    }}
                  >
                    All {getStateName(record.state)} findings &rarr;
                  </a>
                  {record.violation_category && (
                    <a
                      href={`/regulatory-intelligence?violation_category=${encodeURIComponent(record.violation_category)}`}
                      style={{
                        fontSize: 12,
                        color: '#6B7280',
                        textDecoration: 'none',
                        border: '1px solid #E5E7EB',
                        borderRadius: 6,
                        padding: '5px 12px',
                      }}
                    >
                      Same category &rarr;
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div style={{ position: 'sticky', top: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* State Info */}
              <div style={{ ...CARD, padding: 16, marginBottom: 0 }}>
                <span style={SECTION_LABEL}>State Info</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div>
                    <span style={{ fontSize: 11, color: '#9CA3AF', display: 'block', marginBottom: 2 }}>
                      State
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>
                      {getStateName(record.state)}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontSize: 11, color: '#9CA3AF', display: 'block', marginBottom: 2 }}>
                      Regulator
                    </span>
                    <span style={{ fontSize: 13, color: '#374151' }}>{record.regulator_name}</span>
                  </div>
                  {record.source_url && (
                    <div>
                      <span style={{ fontSize: 11, color: '#9CA3AF', display: 'block', marginBottom: 2 }}>
                        Source Document
                      </span>
                      <a
                        href={record.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          fontSize: 12,
                          color: '#035F9E',
                          textDecoration: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        View Source
                        <ExternalLink style={{ width: 12, height: 12 }} />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Filing Details */}
              <div style={{ ...CARD, padding: 16, marginBottom: 0 }}>
                <span style={SECTION_LABEL}>Filing Details</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div>
                    <span style={{ fontSize: 11, color: '#9CA3AF', display: 'block', marginBottom: 2 }}>
                      Date Issued
                    </span>
                    <span style={{ fontSize: 13, color: '#374151' }}>
                      {formatDateShort(record.date_issued)}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontSize: 11, color: '#9CA3AF', display: 'block', marginBottom: 2 }}>
                      Date Added
                    </span>
                    <span style={{ fontSize: 13, color: '#374151' }}>
                      {formatDateShort(record.created_at)}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontSize: 11, color: '#9CA3AF', display: 'block', marginBottom: 2 }}>
                      Last Updated
                    </span>
                    <span style={{ fontSize: 13, color: '#374151' }}>
                      {formatDateShort(record.updated_at)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Share (EASE only) */}
              {isEase && (
                <div style={{ ...CARD, padding: 16, marginBottom: 0 }}>
                  <span style={SECTION_LABEL}>Share</span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span style={{ fontSize: 13, color: '#374151' }}>Client Visible</span>
                      <button
                        onClick={handleToggleClientSafe}
                        disabled={isToggling}
                        style={{
                          width: 36,
                          height: 20,
                          borderRadius: 10,
                          backgroundColor: record.is_client_safe ? '#035F9E' : '#D1D5DB',
                          border: 'none',
                          cursor: isToggling ? 'default' : 'pointer',
                          position: 'relative',
                          transition: 'background-color 0.2s',
                          opacity: isToggling ? 0.6 : 1,
                          flexShrink: 0,
                        }}
                      >
                        <span
                          style={{
                            position: 'absolute',
                            top: 2,
                            left: record.is_client_safe ? 18 : 2,
                            width: 16,
                            height: 16,
                            borderRadius: '50%',
                            backgroundColor: 'white',
                            transition: 'left 0.2s',
                          }}
                        />
                      </button>
                    </div>
                    <button
                      onClick={handleCopyLink}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        width: '100%',
                        height: 32,
                        fontSize: 12,
                        color: '#374151',
                        backgroundColor: 'white',
                        border: '1px solid #E5E7EB',
                        borderRadius: 6,
                        cursor: 'pointer',
                      }}
                    >
                      {copied ? (
                        <>
                          <Check style={{ width: 14, height: 14, color: '#16A34A' }} />
                          <span style={{ color: '#16A34A' }}>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Link style={{ width: 14, height: 14 }} />
                          Copy Link
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Actions (EASE only) */}
              {isEase && (
                <div style={{ ...CARD, padding: 16, marginBottom: 0 }}>
                  <span style={SECTION_LABEL}>Actions</span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <button
                      onClick={() => router.push(`/regulatory-intelligence/${id}/edit`)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        width: '100%',
                        height: 34,
                        fontSize: 13,
                        color: '#374151',
                        backgroundColor: 'white',
                        border: '1px solid #E5E7EB',
                        borderRadius: 6,
                        cursor: 'pointer',
                      }}
                    >
                      <Edit style={{ width: 16, height: 16 }} />
                      Edit Finding
                    </button>
                    <button
                      onClick={handleDelete}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        width: '100%',
                        height: 34,
                        fontSize: 13,
                        color: '#DC2626',
                        backgroundColor: 'white',
                        border: '1px solid #FECACA',
                        borderRadius: 6,
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 style={{ width: 16, height: 16 }} />
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Document Preview Modal */}
      {previewDocument && (
        <DocumentPreviewModal
          document={previewDocument}
          isOpen={previewDocument !== null}
          onClose={() => setPreviewDocument(null)}
        />
      )}
    </div>
  )
}

// Document Preview Modal Component (unchanged logic, minimal style updates)
function DocumentPreviewModal({
  document,
  isOpen,
  onClose,
}: {
  document: RegulatoryIntelligenceDocument | null
  isOpen: boolean
  onClose: () => void
}) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen && document) {
      setLoading(true)
      setError(null)
      if (document.file_url) {
        setSignedUrl(document.file_url)
        setLoading(false)
      } else {
        setError('No file URL available')
        setLoading(false)
      }
    } else {
      setSignedUrl(null)
      setError(null)
    }
  }, [isOpen, document])

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose()
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  if (!isOpen || !document) return null

  const getFileExtension = (fileName: string | null | undefined): string => {
    if (!fileName) return ''
    return fileName.split('.').pop()?.toLowerCase() || ''
  }

  const isPDF = (fileName: string | null | undefined) =>
    getFileExtension(fileName) === 'pdf'

  const isImage = (fileName: string | null | undefined) =>
    ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(getFileExtension(fileName))

  const isExcel = (fileName: string | null | undefined) =>
    ['xls', 'xlsx'].includes(getFileExtension(fileName))

  const isWord = (fileName: string | null | undefined) =>
    ['doc', 'docx'].includes(getFileExtension(fileName))

  const isPowerPoint = (fileName: string | null | undefined) =>
    ['ppt', 'pptx'].includes(getFileExtension(fileName))

  const isOfficeDocument = (fileName: string | null | undefined) =>
    isExcel(fileName) || isWord(fileName) || isPowerPoint(fileName)

  const getOfficeViewerUrl = (fileUrl: string) =>
    `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(fileUrl)}`

  const fileExtension = getFileExtension(document.file_name)
  const canPreview =
    isPDF(document.file_name) ||
    isImage(document.file_name) ||
    isOfficeDocument(document.file_name)

  const handleDownload = () => {
    if (signedUrl) window.open(signedUrl, '_blank')
  }

  return (
    <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50 p-2">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full h-full max-w-[98vw] max-h-[98vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
              {document.file_name}
            </h2>
            {document.file_type && (
              <p className="text-sm text-gray-500 dark:text-gray-400 truncate mt-0.5">
                {document.file_type}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 ml-4">
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Download</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden relative">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
                <p className="text-sm text-gray-600 dark:text-gray-400">Loading preview...</p>
              </div>
            </div>
          ) : error && !signedUrl ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center p-8">
                <FileText className="w-16 h-16 text-gray-400 dark:text-gray-600 mx-auto mb-4" />
                <p className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Preview Unavailable
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{error}</p>
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors mx-auto"
                >
                  <Download className="w-4 h-4" />
                  Download File
                </button>
              </div>
            </div>
          ) : !canPreview ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center p-8">
                <FileText className="w-16 h-16 text-gray-400 dark:text-gray-600 mx-auto mb-4" />
                <p className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Preview Not Available
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  This file type ({fileExtension.toUpperCase()}) cannot be previewed in the
                  browser. Please download the file to view it.
                </p>
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors mx-auto"
                >
                  <Download className="w-4 h-4" />
                  Download File
                </button>
              </div>
            </div>
          ) : isPDF(document.file_name) && signedUrl ? (
            <iframe src={signedUrl} className="w-full h-full border-0" title={document.file_name} />
          ) : isImage(document.file_name) && signedUrl ? (
            <div className="flex items-center justify-center h-full p-4 bg-gray-50 dark:bg-gray-900">
              <img
                src={signedUrl}
                alt={document.file_name}
                className="max-w-full max-h-full object-contain"
              />
            </div>
          ) : isOfficeDocument(document.file_name) && signedUrl ? (
            <iframe
              src={getOfficeViewerUrl(signedUrl)}
              className="w-full h-full border-0"
              title={document.file_name}
              allow="fullscreen"
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center p-8">
                <FileText className="w-16 h-16 text-gray-400 dark:text-gray-600 mx-auto mb-4" />
                <p className="text-sm text-gray-600 dark:text-gray-400">Unable to load preview</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
