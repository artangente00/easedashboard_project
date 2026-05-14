'use client'

import React from 'react'
import DocumentCard from './DocumentCard'
import { FormsResourceDocument } from '@/lib/types/forms-resources'
import { UploadCloud } from 'lucide-react'

interface DocumentGridProps {
  documents: FormsResourceDocument[]
  onDownload: (doc: FormsResourceDocument) => void
  onPreview?: (doc: FormsResourceDocument) => void
  onEdit?: (doc: FormsResourceDocument) => void
  onDelete?: (docId: string, clientId?: string) => void
  onUpload?: () => void
  showClient?: boolean
  loading?: boolean
}

export default function DocumentGrid({
  documents,
  onDownload,
  onPreview,
  onEdit,
  onDelete,
  onUpload,
  showClient = false,
  loading = false,
}: DocumentGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="animate-pulse"
            style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: 8, padding: 16 }}
          >
            <div style={{ width: 32, height: 32, background: '#E5E7EB', borderRadius: 4, margin: '0 auto 12px' }} />
            <div style={{ height: 12, background: '#E5E7EB', borderRadius: 4, marginBottom: 6 }} />
            <div style={{ height: 10, background: '#F3F4F6', borderRadius: 4, width: '60%' }} />
          </div>
        ))}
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
        <p style={{ fontSize: 14, color: '#6B7280', marginBottom: 4 }}>Drop files here or click to upload</p>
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
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
      {documents.map((doc) => (
        <DocumentCard
          key={doc.id}
          document={doc}
          onDownload={onDownload}
          onPreview={onPreview}
          onEdit={onEdit}
          onDelete={onDelete}
          showClient={showClient}
        />
      ))}
    </div>
  )
}
