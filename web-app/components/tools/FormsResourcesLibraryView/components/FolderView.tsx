'use client'

import React from 'react'
import { ArrowLeft } from 'lucide-react'
import DocumentList from './DocumentList'
import DocumentGrid from './DocumentGrid'
import { FormsResourceDocument, FormsResourceCategory, CATEGORY_LABELS, INTERNAL_DOCUMENT_TAGS } from '@/lib/types/forms-resources'
import { FolderType } from '../hooks/useFolderNavigation'
import { ViewMode } from './ViewModeToggle'

interface FolderViewProps {
  folderType: FolderType
  folderId: string
  documents: FormsResourceDocument[]
  viewMode: ViewMode
  onBack: () => void
  onDownload: (doc: FormsResourceDocument) => void
  onPreview?: (doc: FormsResourceDocument) => void
  onEdit?: (doc: FormsResourceDocument) => void
  onDelete?: (docId: string, clientId?: string) => void
  onUpload?: () => void
  showClient?: boolean
  loading?: boolean
}

export default function FolderView({
  folderType,
  folderId,
  documents,
  viewMode,
  onBack,
  onDownload,
  onPreview,
  onEdit,
  onDelete,
  onUpload,
  showClient = false,
  loading = false,
}: FolderViewProps) {
  const getFolderName = () => {
    if (folderType === 'client') {
      return CATEGORY_LABELS[folderId as FormsResourceCategory] || folderId
    } else {
      return folderId
    }
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Breadcrumb Header */}
      <div className="px-6 py-3 flex items-center gap-3" style={{ borderBottom: '1px solid #F3F4F6' }}>
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 hover:text-[#035F9E] transition-colors"
          style={{ fontSize: 13, color: '#6B7280' }}
        >
          <ArrowLeft style={{ width: 16, height: 16 }} />
          All Folders
        </button>
        <span style={{ color: '#D1D5DB', fontSize: 13 }}>/</span>
        <span style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>{getFolderName()}</span>
        <span style={{ fontSize: 12, color: '#9CA3AF', marginLeft: 4 }}>
          {documents.length} {documents.length === 1 ? 'document' : 'documents'}
        </span>
      </div>

      {/* Folder Contents */}
      <div className="flex-1 overflow-y-auto">
        {viewMode === 'list' || viewMode === 'folder' ? (
          <DocumentList
            documents={documents}
            onDownload={onDownload}
            onPreview={onPreview}
            onEdit={onEdit}
            onDelete={onDelete}
            onUpload={onUpload}
            showClient={showClient}
            loading={loading}
          />
        ) : (
          <DocumentGrid
            documents={documents}
            onDownload={onDownload}
            onPreview={onPreview}
            onEdit={onEdit}
            onDelete={onDelete}
            onUpload={onUpload}
            showClient={showClient}
            loading={loading}
          />
        )}
      </div>
    </div>
  )
}


