'use client'

import React, { useState, useRef } from 'react'
import { Upload, Download, Trash2, X, CheckCircle } from 'lucide-react'
import FileTypeIcon from '@/components/shared/FileTypeIcon'

interface MCRPeriodDocument {
  id: string
  fileName: string
  filePath: string
  fileSize: number | null
  fileType: string | null
  documentType: 'loan_data' | 'balance_sheet' | 'profit_loss'
  uploadedAt: string
  uploadedBy: string | null
  signedUrl?: string
}

interface MCRDocumentUploadCardProps {
  label: string
  documentType: 'loan_data' | 'balance_sheet' | 'profit_loss'
  periodId: string | null
  existingDocument?: MCRPeriodDocument | null
  onUpload: (type: string, file: File) => Promise<void>
  onDelete: (documentId: string) => Promise<void>
  uploading: boolean
  isClientViewer?: boolean
}

export default function MCRDocumentUploadCard({
  label,
  documentType,
  periodId,
  existingDocument,
  onUpload,
  onDelete,
  uploading,
  isClientViewer = false
}: MCRDocumentUploadCardProps) {
  const [isDragOver, setIsDragOver] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && periodId) {
      await onUpload(documentType, file)
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)

    const file = e.dataTransfer.files[0]
    if (file && periodId) {
      await onUpload(documentType, file)
    }
  }

  const handleDelete = async () => {
    if (existingDocument) {
      await onDelete(existingDocument.id)
      setShowDeleteConfirm(false)
    }
  }

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return 'Unknown size'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  if (!periodId) {
    return (
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {label}
        </div>
        <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          Period not available
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-900 dark:text-white">
          {label}
        </h3>
        {existingDocument && (
          <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
        )}
      </div>

      {existingDocument ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-900 rounded">
            <FileTypeIcon fileName={existingDocument.fileName} className="w-4 h-4" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {existingDocument.fileName}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {formatFileSize(existingDocument.fileSize)} • {new Date(existingDocument.uploadedAt).toLocaleDateString()}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {existingDocument.signedUrl && (
              <a
                href={existingDocument.signedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 px-2 py-1 text-xs text-blue-600 dark:text-blue-400 hover:underline"
              >
                <Download className="w-3 h-3" />
                Download
              </a>
            )}
            {!isClientViewer && (
              <>
                {showDeleteConfirm ? (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleDelete}
                      className="px-2 py-1 text-xs text-white bg-red-600 hover:bg-red-700 rounded"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="px-2 py-1 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="flex items-center gap-1 px-2 py-1 text-xs text-red-600 dark:text-red-400 hover:underline"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </button>
                )}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  <Upload className="w-3 h-3" />
                  Replace
                </button>
              </>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileSelect}
            className="hidden"
            accept=".xlsx,.xls,.csv,.pdf"
            disabled={uploading || isClientViewer}
          />
        </div>
      ) : (
        <div
          className={`border-2 border-dashed rounded-lg p-4 transition-colors ${
            isDragOver && !isClientViewer
              ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20'
              : 'border-gray-300 dark:border-gray-600'
          } ${uploading || isClientViewer ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          onDragEnter={!isClientViewer ? handleDragEnter : undefined}
          onDragOver={!isClientViewer ? handleDragOver : undefined}
          onDragLeave={!isClientViewer ? handleDragLeave : undefined}
          onDrop={!isClientViewer ? handleDrop : undefined}
          onClick={() => !uploading && !isClientViewer && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileSelect}
            className="hidden"
            accept=".xlsx,.xls,.csv,.pdf"
            disabled={uploading}
          />
          <div className="text-center">
            {uploading ? (
              <>
                <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-2"></div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Uploading...</p>
              </>
            ) : (
              <>
                <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Click or drag to upload
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                  .xlsx, .xls, .csv, .pdf
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

