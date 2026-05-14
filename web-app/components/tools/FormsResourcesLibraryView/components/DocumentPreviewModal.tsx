'use client'

import React, { useState, useEffect } from 'react'
import { X, Download, FileText } from 'lucide-react'
import { FormsResourceDocument } from '@/lib/types/forms-resources'

interface DocumentPreviewModalProps {
  document: FormsResourceDocument | null
  isOpen: boolean
  onClose: () => void
  onDownload?: (doc: FormsResourceDocument) => void
  clientId: string
}

export default function DocumentPreviewModal({
  document,
  isOpen,
  onClose,
  onDownload,
  clientId,
}: DocumentPreviewModalProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen && document) {
      setLoading(true)
      setError(null)
      
      // Check if document already has signedUrl
      if ((document as any).signedUrl) {
        setSignedUrl((document as any).signedUrl)
        setLoading(false)
        return
      }

      // Fetch signed URL
      fetch(`/api/clients/${clientId}/forms-resources/${document.id}`)
        .then(async (response) => {
          if (response.ok) {
            const data = await response.json()
            setSignedUrl(data.signedUrl || document.file_url)
          } else {
            setError('Failed to load document preview')
            setSignedUrl(document.file_url) // Fallback to original URL
          }
        })
        .catch((err) => {
          console.error('Error fetching preview:', err)
          setError('Failed to load document preview')
          setSignedUrl(document.file_url) // Fallback to original URL
        })
        .finally(() => {
          setLoading(false)
        })
    } else {
      setSignedUrl(null)
      setError(null)
    }
  }, [isOpen, document, clientId])

  // Handle Escape key to close modal
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  if (!isOpen || !document) return null

  const getFileExtension = (fileName: string | null | undefined): string => {
    if (!fileName) return ''
    return fileName.split('.').pop()?.toLowerCase() || ''
  }

  const isPDF = (fileName: string | null | undefined): boolean => {
    return getFileExtension(fileName) === 'pdf'
  }

  const isImage = (fileName: string | null | undefined): boolean => {
    const ext = getFileExtension(fileName)
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)
  }

  const isExcel = (fileName: string | null | undefined): boolean => {
    const ext = getFileExtension(fileName)
    return ['xls', 'xlsx'].includes(ext)
  }

  const isWord = (fileName: string | null | undefined): boolean => {
    const ext = getFileExtension(fileName)
    return ['doc', 'docx'].includes(ext)
  }

  const isPowerPoint = (fileName: string | null | undefined): boolean => {
    const ext = getFileExtension(fileName)
    return ['ppt', 'pptx'].includes(ext)
  }

  const isOfficeDocument = (fileName: string | null | undefined): boolean => {
    return isExcel(fileName) || isWord(fileName) || isPowerPoint(fileName)
  }

  const getOfficeViewerUrl = (fileUrl: string): string => {
    // Microsoft Office Online viewer
    return `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(fileUrl)}`
  }

  const fileExtension = getFileExtension(document.original_file_name)
  const canPreview = isPDF(document.original_file_name) || isImage(document.original_file_name) || isOfficeDocument(document.original_file_name)

  const handleDownload = () => {
    if (onDownload) {
      onDownload(document)
    } else if (signedUrl) {
      window.open(signedUrl, '_blank')
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50 p-2">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full h-full max-w-[98vw] max-h-[98vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
              {document.title}
            </h2>
            {document.original_file_name && (
              <p className="text-sm text-gray-500 dark:text-gray-400 truncate mt-0.5">
                {document.original_file_name}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 ml-4">
            {onDownload && (
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
                title="Download"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Download</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Preview Content */}
        <div className="flex-1 overflow-hidden relative">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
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
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  {error}
                </p>
                {onDownload && (
                  <button
                    onClick={handleDownload}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors mx-auto"
                  >
                    <Download className="w-4 h-4" />
                    Download File
                  </button>
                )}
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
                  This file type ({fileExtension.toUpperCase()}) cannot be previewed in the browser.
                  Please download the file to view it.
                </p>
                {onDownload && (
                  <button
                    onClick={handleDownload}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors mx-auto"
                  >
                    <Download className="w-4 h-4" />
                    Download File
                  </button>
                )}
              </div>
            </div>
          ) : isPDF(document.original_file_name) && signedUrl ? (
            <iframe
              src={signedUrl}
              className="w-full h-full border-0"
              title={document.title}
            />
          ) : isImage(document.original_file_name) && signedUrl ? (
            <div className="flex items-center justify-center h-full p-4 bg-gray-50 dark:bg-gray-900">
              <img
                src={signedUrl}
                alt={document.title}
                className="max-w-full max-h-full object-contain"
              />
            </div>
          ) : isOfficeDocument(document.original_file_name) && signedUrl ? (
            <iframe
              src={getOfficeViewerUrl(signedUrl)}
              className="w-full h-full border-0"
              title={document.title}
              allow="fullscreen"
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center p-8">
                <FileText className="w-16 h-16 text-gray-400 dark:text-gray-600 mx-auto mb-4" />
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Unable to load preview
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}




