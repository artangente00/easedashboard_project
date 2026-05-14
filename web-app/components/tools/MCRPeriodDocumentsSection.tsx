'use client'

import React from 'react'
import MCRDocumentUploadCard from './MCRDocumentUploadCard'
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

interface MCRPeriodDocumentsSectionProps {
  periodId: string | null
  periodDocuments: MCRPeriodDocument[]
  year: number
  quarter: string
  onUpload: (type: string, file: File) => Promise<void>
  onDelete: (documentId: string) => Promise<void>
  uploadingDocumentType: string | null
  isClientViewer?: boolean
}

export default function MCRPeriodDocumentsSection({
  periodId,
  periodDocuments,
  year,
  quarter,
  onUpload,
  onDelete,
  uploadingDocumentType,
  isClientViewer = false
}: MCRPeriodDocumentsSectionProps) {
  const getDocumentByType = (type: 'loan_data' | 'balance_sheet' | 'profit_loss') => {
    return periodDocuments.find(doc => doc.documentType === type) || null
  }

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return 'Unknown size'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <div className="mb-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
          Supporting Documents - {year} {quarter}
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Upload financial documents needed for MCR preparation (may not be required in all cases)
        </p>
      </div>

      {/* Upload Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <MCRDocumentUploadCard
          label="Loan Data"
          documentType="loan_data"
          periodId={periodId}
          existingDocument={getDocumentByType('loan_data')}
          onUpload={onUpload}
          onDelete={onDelete}
          uploading={uploadingDocumentType === 'loan_data'}
          isClientViewer={isClientViewer}
        />
        <MCRDocumentUploadCard
          label="Balance Sheet"
          documentType="balance_sheet"
          periodId={periodId}
          existingDocument={getDocumentByType('balance_sheet')}
          onUpload={onUpload}
          onDelete={onDelete}
          uploading={uploadingDocumentType === 'balance_sheet'}
          isClientViewer={isClientViewer}
        />
        <MCRDocumentUploadCard
          label="Profit & Loss Statement"
          documentType="profit_loss"
          periodId={periodId}
          existingDocument={getDocumentByType('profit_loss')}
          onUpload={onUpload}
          onDelete={onDelete}
          uploading={uploadingDocumentType === 'profit_loss'}
          isClientViewer={isClientViewer}
        />
      </div>

      {/* Documents List */}
      {periodDocuments.length > 0 && (
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
            Uploaded Documents
          </h3>
          <div className="space-y-2">
            {periodDocuments.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="flex-shrink-0">
                    <FileTypeIcon fileName={doc.fileName} className="w-8 h-8" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {doc.fileName}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {formatFileSize(doc.fileSize)} • {new Date(doc.uploadedAt).toLocaleDateString()}
                      {doc.uploadedBy && ` • ${doc.uploadedBy}`}
                    </div>
                  </div>
                </div>
                {doc.signedUrl && (
                  <a
                    href={doc.signedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-4 px-3 py-1.5 text-sm text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                  >
                    View
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

