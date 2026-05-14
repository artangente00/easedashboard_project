'use client'

import React, { useState } from 'react'
import { Download, Edit, Trash2, Eye } from 'lucide-react'
import FileTypeIcon from '@/components/shared/FileTypeIcon'
import { FormsResourceDocument } from '@/lib/types/forms-resources'

interface DocumentCardProps {
  document: FormsResourceDocument
  onDownload: (doc: FormsResourceDocument) => void
  onPreview?: (doc: FormsResourceDocument) => void
  onEdit?: (doc: FormsResourceDocument) => void
  onDelete?: (docId: string, clientId?: string) => void
  showClient?: boolean
}

function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function formatFileSize(fileName: string | null | undefined): string {
  if (!fileName) return ''
  const ext = fileName.split('.').pop()?.toLowerCase()
  if (ext === 'pdf') return '~500 KB'
  if (ext === 'docx' || ext === 'doc') return '~200 KB'
  if (ext === 'xlsx' || ext === 'xls') return '~300 KB'
  if (ext === 'pptx' || ext === 'ppt') return '~400 KB'
  return ''
}

export default function DocumentCard({
  document,
  onDownload,
  onPreview,
  onEdit,
  onDelete,
  showClient = false,
}: DocumentCardProps) {
  const [hovered, setHovered] = useState(false)

  const meta = [formatDate(document.updated_at), formatFileSize(document.original_file_name)]
    .filter(Boolean)
    .join(' · ')

  return (
    <div
      className="flex flex-col"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: 'white',
        border: hovered ? '1px solid #BFDBFE' : '1px solid #E5E7EB',
        borderRadius: 8,
        padding: 16,
        transition: 'border-color 0.15s',
        cursor: 'default',
      }}
    >
      {/* Internal badge */}
      {document.is_internal && (
        <div className="self-end mb-1">
          <span
            style={{
              fontSize: 10,
              fontWeight: 500,
              background: '#FEF3C7',
              color: '#92400E',
              border: '1px solid #FDE68A',
              borderRadius: 4,
              padding: '1px 6px',
            }}
          >
            Internal
          </span>
        </div>
      )}

      {/* File icon */}
      <div className="flex justify-center mb-3">
        <FileTypeIcon fileName={document.original_file_name} className="w-8 h-8" />
      </div>

      {/* Title */}
      <h3
        onClick={() => (onPreview ? onPreview(document) : onDownload(document))}
        className="hover:text-[#035F9E] transition-colors line-clamp-2 cursor-pointer"
        style={{
          fontSize: 13,
          fontWeight: 500,
          color: '#111827',
          minHeight: '2.5rem',
          marginBottom: 4,
        }}
      >
        {document.title}
      </h3>

      {/* Client */}
      {showClient && document.client_name && !document.is_internal && (
        <p style={{ fontSize: 11, color: '#6B7280', marginBottom: 2 }}>{document.client_name}</p>
      )}

      {/* Meta */}
      {meta && (
        <p style={{ fontSize: 11, color: '#9CA3AF', marginBottom: 8 }}>{meta}</p>
      )}

      {/* Action buttons — visible on hover */}
      <div
        className="flex items-center gap-1 pt-2 mt-auto"
        style={{
          borderTop: '1px solid #F3F4F6',
          opacity: hovered ? 1 : 0,
          transition: 'opacity 0.15s',
        }}
      >
        {onPreview && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onPreview(document)
            }}
            className="p-1.5 rounded hover:bg-[#F3F4F6] transition-colors"
            title="Preview"
          >
            <Eye style={{ width: 16, height: 16, color: '#6B7280' }} />
          </button>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation()
            onDownload(document)
          }}
          className="p-1.5 rounded hover:bg-[#F3F4F6] transition-colors"
          title="Download"
        >
          <Download style={{ width: 16, height: 16, color: '#6B7280' }} />
        </button>
        {onEdit && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onEdit(document)
            }}
            className="p-1.5 rounded hover:bg-[#F3F4F6] transition-colors"
            title="Edit"
          >
            <Edit style={{ width: 16, height: 16, color: '#6B7280' }} />
          </button>
        )}
        {onDelete && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              if (confirm('Are you sure you want to archive this document?')) {
                onDelete(document.id, document.client_id)
              }
            }}
            className="p-1.5 rounded hover:bg-[#FEF2F2] transition-colors"
            title="Archive"
          >
            <Trash2 style={{ width: 16, height: 16, color: '#6B7280' }} />
          </button>
        )}
      </div>
    </div>
  )
}
