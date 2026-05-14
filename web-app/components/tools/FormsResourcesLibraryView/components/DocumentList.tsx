'use client'

import React from 'react'
import { Download, Edit, Trash2, Eye, UploadCloud } from 'lucide-react'
import FileTypeIcon from '@/components/shared/FileTypeIcon'
import { FormsResourceDocument } from '@/lib/types/forms-resources'

interface DocumentListProps {
  documents: FormsResourceDocument[]
  onDownload: (doc: FormsResourceDocument) => void
  onPreview?: (doc: FormsResourceDocument) => void
  onEdit?: (doc: FormsResourceDocument) => void
  onDelete?: (docId: string, clientId?: string) => void
  onUpload?: () => void
  showClient?: boolean
  loading?: boolean
}

type FileType = 'pdf' | 'word' | 'excel' | 'ppt' | 'other'

function getFileType(fileName: string | null | undefined): FileType {
  if (!fileName) return 'other'
  const ext = fileName.split('.').pop()?.toLowerCase()
  if (ext === 'pdf') return 'pdf'
  if (ext === 'doc' || ext === 'docx') return 'word'
  if (ext === 'xls' || ext === 'xlsx') return 'excel'
  if (ext === 'ppt' || ext === 'pptx') return 'ppt'
  return 'other'
}

const TYPE_BADGE_CONFIG: Record<FileType, { label: string; bg: string; color: string; border: string }> = {
  pdf: { label: 'PDF', bg: '#FEF2F2', color: '#991B1B', border: '#FECACA' },
  word: { label: 'Word', bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
  excel: { label: 'Excel', bg: '#ECFDF5', color: '#065F46', border: '#A7F3D0' },
  ppt: { label: 'PPT', bg: '#FFF7ED', color: '#9A3412', border: '#FED7AA' },
  other: { label: 'File', bg: '#F3F4F6', color: '#4B5563', border: '#E5E7EB' },
}

function TypeBadge({ fileName }: { fileName: string | null | undefined }) {
  const type = getFileType(fileName)
  const config = TYPE_BADGE_CONFIG[type]
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 500,
        background: config.bg,
        color: config.color,
        border: `1px solid ${config.border}`,
        borderRadius: 4,
        padding: '1px 6px',
        whiteSpace: 'nowrap',
      }}
    >
      {config.label}
    </span>
  )
}

function formatFileSize(fileName: string | null | undefined): string {
  if (!fileName) return '—'
  const ext = fileName.split('.').pop()?.toLowerCase()
  if (ext === 'pdf') return '~500 KB'
  if (ext === 'docx' || ext === 'doc') return '~200 KB'
  if (ext === 'xlsx' || ext === 'xls') return '~300 KB'
  if (ext === 'pptx' || ext === 'ppt') return '~400 KB'
  return '—'
}

function formatRelativeTime(dateString: string | null | undefined): string {
  if (!dateString) return '—'
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays}d ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`
  return `${Math.floor(diffDays / 365)}y ago`
}

const TH_STYLE: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: '#9CA3AF',
  padding: '0 16px',
  height: 36,
  textAlign: 'left',
  background: '#FAFAFA',
  borderBottom: '1px solid #E5E7EB',
  whiteSpace: 'nowrap',
}

export default function DocumentList({
  documents,
  onDownload,
  onPreview,
  onEdit,
  onDelete,
  onUpload,
  showClient = false,
  loading = false,
}: DocumentListProps) {
  if (loading) {
    return (
      <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', margin: 16 }}>
        <div className="animate-pulse">
          <div style={{ height: 36, background: '#FAFAFA', borderBottom: '1px solid #E5E7EB' }} />
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              style={{ height: 44, borderBottom: '1px solid #F3F4F6', background: i % 2 === 0 ? 'white' : '#FAFAFA' }}
            />
          ))}
        </div>
      </div>
    )
  }

  if (documents.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center"
        style={{
          margin: 16,
          padding: 48,
          border: '2px dashed #E5E7EB',
          borderRadius: 8,
          textAlign: 'center',
        }}
      >
        <UploadCloud style={{ width: 32, height: 32, color: '#D1D5DB', marginBottom: 12 }} />
        <p style={{ fontSize: 14, color: '#6B7280', marginBottom: 4 }}>
          Drop files here or click to upload
        </p>
        <p style={{ fontSize: 12, color: '#9CA3AF', marginBottom: 16 }}>
          Supports PDF, Word, Excel, PowerPoint, and more
        </p>
        {onUpload && (
          <button
            onClick={onUpload}
            style={{
              fontSize: 13,
              fontWeight: 500,
              color: 'white',
              background: '#035F9E',
              border: 'none',
              borderRadius: 6,
              padding: '5px 12px',
              cursor: 'pointer',
            }}
          >
            + Upload Document
          </button>
        )}
      </div>
    )
  }

  return (
    <div style={{ margin: 16, background: 'white', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
      <div className="overflow-x-auto">
        <table className="min-w-full" style={{ borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={TH_STYLE}>Name</th>
              <th style={TH_STYLE}>Type</th>
              <th style={TH_STYLE}>Size</th>
              <th style={TH_STYLE}>Modified</th>
              <th style={TH_STYLE}>Uploaded By</th>
              <th style={{ ...TH_STYLE, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((resource) => (
              <tr
                key={resource.id}
                className="group hover:bg-[#F9FAFB] transition-colors"
                style={{ height: 44, borderBottom: '1px solid #F3F4F6' }}
              >
                {/* NAME */}
                <td style={{ padding: '0 16px', maxWidth: 320 }}>
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0">
                      <FileTypeIcon fileName={resource.original_file_name} className="w-7 h-7" />
                    </div>
                    <div className="min-w-0">
                      <button
                        onClick={() => (onPreview ? onPreview(resource) : onDownload(resource))}
                        className="hover:text-[#035F9E] transition-colors text-left truncate block max-w-[220px]"
                        style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}
                      >
                        {resource.title}
                      </button>
                      {resource.original_file_name && (
                        <p
                          className="truncate max-w-[220px]"
                          style={{ fontSize: 11, color: '#9CA3AF', marginTop: 1 }}
                        >
                          {resource.original_file_name}
                        </p>
                      )}
                    </div>
                  </div>
                </td>

                {/* TYPE */}
                <td style={{ padding: '0 16px', whiteSpace: 'nowrap' }}>
                  <TypeBadge fileName={resource.original_file_name} />
                </td>

                {/* SIZE */}
                <td
                  style={{
                    padding: '0 16px',
                    fontSize: 12,
                    color: '#6B7280',
                    whiteSpace: 'nowrap',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatFileSize(resource.original_file_name)}
                </td>

                {/* MODIFIED */}
                <td style={{ padding: '0 16px', fontSize: 12, color: '#9CA3AF', whiteSpace: 'nowrap' }}>
                  {formatRelativeTime(resource.updated_at)}
                </td>

                {/* UPLOADED BY */}
                <td style={{ padding: '0 16px', fontSize: 12, color: '#6B7280', whiteSpace: 'nowrap' }}>
                  {resource.owner || '—'}
                </td>

                {/* ACTIONS */}
                <td style={{ padding: '0 16px', whiteSpace: 'nowrap', textAlign: 'right' }}>
                  <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {onPreview && (
                      <button
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          onPreview(resource)
                        }}
                        className="p-1.5 rounded hover:bg-[#F3F4F6] transition-colors"
                        title="Preview"
                        type="button"
                      >
                        <Eye style={{ width: 16, height: 16, color: '#6B7280' }} />
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        onDownload(resource)
                      }}
                      className="p-1.5 rounded hover:bg-[#F3F4F6] transition-colors"
                      title="Download"
                      type="button"
                    >
                      <Download style={{ width: 16, height: 16, color: '#6B7280' }} />
                    </button>
                    {onEdit && (
                      <button
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          onEdit(resource)
                        }}
                        className="p-1.5 rounded hover:bg-[#F3F4F6] transition-colors"
                        title="Edit"
                        type="button"
                      >
                        <Edit style={{ width: 16, height: 16, color: '#6B7280' }} />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          if (confirm('Are you sure you want to archive this document?')) {
                            onDelete(resource.id, resource.client_id)
                          }
                        }}
                        className="p-1.5 rounded hover:bg-[#FEF2F2] transition-colors"
                        title="Archive"
                        type="button"
                      >
                        <Trash2 style={{ width: 16, height: 16, color: '#6B7280' }} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
