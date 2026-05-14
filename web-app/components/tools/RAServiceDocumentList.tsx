'use client'

import React, { useState, useEffect } from 'react'
import { FileText, Download, Trash2, Calendar, User } from 'lucide-react'
import FileTypeIcon from '@/components/shared/FileTypeIcon'
import type { RAServiceDocument } from '@/lib/types/elite-registered-agent'
import { RASERVICE_DOCUMENT_TYPE_LABELS } from '@/lib/types/elite-registered-agent'

interface RAServiceDocumentListProps {
  raServiceId: string
  onUploadClick: () => void
}

export default function RAServiceDocumentList({
  raServiceId,
  onUploadClick,
}: RAServiceDocumentListProps) {
  const [documents, setDocuments] = useState<RAServiceDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    loadDocuments()
  }, [raServiceId])

  const loadDocuments = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch(
        `/api/elite-registered-agent/ra-services/${raServiceId}/documents`
      )

      if (!response.ok) {
        throw new Error('Failed to fetch documents')
      }

      const data = await response.json()
      // Convert date strings to Date objects
      const processedData = data.map((doc: any) => ({
        ...doc,
        received_date: new Date(doc.received_date),
        created_at: new Date(doc.created_at),
        updated_at: new Date(doc.updated_at),
      }))
      setDocuments(processedData)
    } catch (error) {
      console.error('Error fetching documents:', error)
      setError(error instanceof Error ? error.message : 'Failed to load documents')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (documentId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) {
      return
    }

    try {
      setDeletingId(documentId)
      const response = await fetch(
        `/api/elite-registered-agent/ra-services/${raServiceId}/documents/${documentId}`,
        {
          method: 'DELETE',
        }
      )

      if (!response.ok) {
        throw new Error('Failed to delete document')
      }

      // Reload documents
      await loadDocuments()
    } catch (error) {
      console.error('Error deleting document:', error)
      alert(error instanceof Error ? error.message : 'Failed to delete document')
    } finally {
      setDeletingId(null)
    }
  }

  const handleDownload = (document: RAServiceDocument) => {
    window.open(document.file_url, '_blank')
  }

  if (loading) {
    return (
      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
        Loading documents...
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-8 text-red-500">
        Error: {error}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-900 dark:text-white">
          Documents ({documents.length})
        </h4>
        <button
          onClick={onUploadClick}
          className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
        >
          + Upload Document
        </button>
      </div>

      {documents.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 rounded-lg">
          <FileText className="w-12 h-12 mx-auto mb-2 text-gray-400" />
          <p>No documents uploaded yet</p>
          <button
            onClick={onUploadClick}
            className="mt-2 text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            Upload your first document
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {documents.map((doc) => (
            <div
              key={doc.document_id}
              className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <FileTypeIcon fileName={doc.file_name} className="w-5 h-5" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {doc.file_name}
                  </p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 dark:text-gray-400">
                    <span>
                      {RASERVICE_DOCUMENT_TYPE_LABELS[doc.document_type]}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {doc.received_date.toLocaleDateString()}
                    </span>
                    <span>{(doc.file_size / 1024).toFixed(1)} KB</span>
                  </div>
                  {doc.description && (
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      {doc.description}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => handleDownload(doc)}
                  className="p-2 text-gray-600 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400"
                  title="Download"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(doc.document_id)}
                  disabled={deletingId === doc.document_id}
                  className="p-2 text-gray-600 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 disabled:opacity-50"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}


