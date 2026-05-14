'use client'

import React, { useState, useEffect } from 'react'
import { X, Upload, FileText, AlertTriangle } from 'lucide-react'
import {
  FormsResourceDocument,
  FormsResourceCategory,
  FormsResourceStatus,
  CATEGORY_LABELS,
  STATUS_LABELS,
  TOPIC_TAGS,
  AUDIENCE_TAGS,
  DOC_TYPE_TAGS,
  SERVICE_LINE_TAGS,
  STATE_TAG_OPTIONS,
  INTERNAL_DOCUMENT_TAGS,
} from '@/lib/types/forms-resources'
import { useAuth } from '@/context/AuthContext'

interface UploadResourceModalProps {
  clientId?: string
  resource?: FormsResourceDocument | null
  onClose: () => void
  folderContext?: {
    type: 'client' | 'internal'
    id: string
  }
}

export default function UploadResourceModal({ clientId, resource, onClose, folderContext }: UploadResourceModalProps) {
  const { user } = useAuth()
  const isEaseTeam = user?.isEaseTeam || false
  const isCompanyWide = !clientId
  const isEditing = !!resource
  
  // Determine initial values based on folder context or existing resource
  const getInitialCategory = () => {
    if (resource?.category) return resource.category
    if (folderContext?.type === 'client') {
      return folderContext.id as FormsResourceCategory
    }
    return FormsResourceCategory.POLICIES_PROCEDURES
  }

  const getInitialIsInternal = () => {
    if (resource?.is_internal !== undefined) return resource.is_internal
    return folderContext?.type === 'internal'
  }

  const getInitialInternalTags = () => {
    if (resource?.internal_document_tags && Array.isArray(resource.internal_document_tags)) {
      return resource.internal_document_tags
    }
    if (folderContext?.type === 'internal' && folderContext.id) {
      return [folderContext.id]
    }
    return []
  }

  const [saving, setSaving] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [formData, setFormData] = useState({
    title: resource?.title || '',
    description: resource?.description || '',
    category: getInitialCategory(),
    statusTag: resource?.status_tag || FormsResourceStatus.DRAFT,
    effectiveDate: resource?.effective_date ? resource.effective_date.split('T')[0] : '',
    nextReviewDate: resource?.next_review_date ? resource.next_review_date.split('T')[0] : '',
    topicTags: (resource?.topic_tags && Array.isArray(resource.topic_tags) ? resource.topic_tags : []) as string[],
    stateTags: (resource?.state_tags && Array.isArray(resource.state_tags) ? resource.state_tags : []) as string[],
    audienceTags: (resource?.audience_tags && Array.isArray(resource.audience_tags) ? resource.audience_tags : []) as string[],
    docTypeTags: (resource?.doc_type_tags && Array.isArray(resource.doc_type_tags) ? resource.doc_type_tags : []) as string[],
    serviceLineTags: (resource?.service_line_tags && Array.isArray(resource.service_line_tags) ? resource.service_line_tags : []) as string[],
    internalDocumentTags: getInitialInternalTags() as string[],
    isInternal: getInitialIsInternal(),
  })

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
    }
  }

  const toggleTag = (tag: string, tagType: 'topic' | 'state' | 'audience' | 'docType' | 'serviceLine' | 'internalDocument') => {
    const fieldMap = {
      topic: 'topicTags',
      state: 'stateTags',
      audience: 'audienceTags',
      docType: 'docTypeTags',
      serviceLine: 'serviceLineTags',
      internalDocument: 'internalDocumentTags',
    } as const

    const field = fieldMap[tagType]
    const currentTags = formData[field] as string[]
    const newTags = currentTags.includes(tag)
      ? currentTags.filter(t => t !== tag)
      : [...currentTags, tag]
    
    setFormData({ ...formData, [field]: newTags })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.title.trim()) {
      alert('Title is required')
      return
    }

    if (!isEditing && !selectedFile) {
      alert('Please select a file to upload')
      return
    }

    // Validate: If Internal Only is selected, at least one internal document tag must be selected
    if (formData.isInternal && formData.internalDocumentTags.length === 0) {
      alert('Please select at least one Internal Document Type when marking a document as Internal Only')
      return
    }

    // Determine target client ID
    // In company-wide mode, we'll create for all clients via API
    const targetClientId = clientId || resource?.client_id

    setSaving(true)
    try {
      console.log('[UploadResource] Starting upload...', {
        title: formData.title,
        category: formData.category,
        hasFile: !!selectedFile,
        fileName: selectedFile?.name,
        targetClientId,
      })

      const submitFormData = new FormData()
      submitFormData.append('title', formData.title.trim())
      submitFormData.append('description', formData.description || '')
      submitFormData.append('category', formData.category)
      submitFormData.append('statusTag', formData.statusTag)
      if (formData.effectiveDate) submitFormData.append('effectiveDate', formData.effectiveDate)
      if (formData.nextReviewDate) submitFormData.append('nextReviewDate', formData.nextReviewDate)
      submitFormData.append('topicTags', JSON.stringify(formData.topicTags))
      submitFormData.append('stateTags', JSON.stringify(formData.stateTags))
      submitFormData.append('audienceTags', JSON.stringify(formData.audienceTags))
      submitFormData.append('docTypeTags', JSON.stringify(formData.docTypeTags))
      submitFormData.append('serviceLineTags', JSON.stringify(formData.serviceLineTags))
      submitFormData.append('internalDocumentTags', JSON.stringify(formData.internalDocumentTags))
      submitFormData.append('isInternal', String(formData.isInternal))
      
      if (selectedFile) {
        submitFormData.append('file', selectedFile)
      }

      // In company-wide mode (no clientId), use special endpoint that creates for all clients
      const url = isEditing
        ? `/api/clients/${targetClientId}/forms-resources/${resource!.id}`
        : isCompanyWide
        ? '/api/forms-resources'
        : `/api/clients/${targetClientId}/forms-resources`
      
      const method = isEditing ? 'PUT' : 'POST'

      console.log('[UploadResource] Sending request to:', url, method)

      const response = await fetch(url, {
        method,
        body: submitFormData,
      })

      console.log('[UploadResource] Response status:', response.status, response.statusText)

      if (response.ok) {
        const result = await response.json()
        console.log('[UploadResource] ✅ Resource saved successfully:', result)
        // Small delay to ensure database is updated before refresh
        setTimeout(() => {
          onClose()
        }, 300)
      } else {
        const errorText = await response.text()
        let error
        try {
          error = JSON.parse(errorText)
        } catch {
          error = { error: errorText || 'Failed to save resource' }
        }
        console.error('[UploadResource] ❌ Error saving resource:', response.status, error)
        
        // Show more helpful error message
        let errorMessage = error.error || error.message || response.statusText
        if (error.details && Array.isArray(error.details) && error.details.length > 0) {
          const firstError = error.details[0]
          if (firstError.error?.includes('column') || firstError.code === 'P2002' || firstError.code === 'P2011') {
            errorMessage += '\n\n⚠️ Database migration may be needed.\n\nPlease:\n1. Run migration: 067_add_forms_resource_internal_document_tags.sql\n2. Run: npx prisma generate\n3. Restart dev server'
          }
        }
        
        alert(`Failed to save resource: ${errorMessage}\n\nCheck the console for details.`)
        setSaving(false) // Don't close modal on error
      }
    } catch (error: any) {
      console.error('[UploadResource] ❌ Exception saving resource:', error)
      alert(`Failed to save resource: ${error.message || error.toString()}\n\nCheck the console for details.`)
      setSaving(false) // Don't close modal on error
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between z-10">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {isEditing ? 'Edit Resource' : 'Upload Resource'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">

          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Basic Information</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Title *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Enter resource title"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Enter resource description"
              />
            </div>

            {/* Internal Only - Critical Control */}
            <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border-2 border-amber-300 dark:border-amber-700 rounded-lg">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="isInternal"
                  checked={formData.isInternal}
                  onChange={(e) => setFormData({ ...formData, isInternal: e.target.checked })}
                  className="w-5 h-5 mt-0.5 text-amber-600 border-amber-400 rounded focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 cursor-pointer"
                />
                <div className="flex-1">
                  <label htmlFor="isInternal" className="flex items-center gap-2 cursor-pointer">
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    <span className="text-base font-bold text-amber-900 dark:text-amber-200">
                      Internal Only - Confidential Document
                    </span>
                  </label>
                  <p className="text-sm text-amber-800 dark:text-amber-300 mt-1 ml-7">
                    This document will <strong>NEVER</strong> be visible to clients. It is strictly confidential and only accessible to EASE team members.
                  </p>
                </div>
              </div>
            </div>

            {/* Internal Document Tags - Only shown when Internal Only is selected */}
            {formData.isInternal && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Internal Document Type <span className="text-amber-600 dark:text-amber-400">*</span>
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                  Select the type of internal document (e.g., MSA, Employment Agreement, etc.)
                </p>
                <div className="flex flex-wrap gap-2">
                  {INTERNAL_DOCUMENT_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag, 'internalDocument')}
                      className={`px-3 py-1 rounded-full text-sm transition-colors ${
                        formData.internalDocumentTags.includes(tag)
                          ? 'bg-amber-600 text-white'
                          : 'bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/30'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}

          </div>

          {/* Tags */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Tags</h3>
            
            {/* Topic Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Topic Tags
              </label>
              <div className="flex flex-wrap gap-2">
                {TOPIC_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag, 'topic')}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      formData.topicTags.includes(tag)
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* State Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                State Tags
              </label>
              <div className="flex flex-wrap gap-2">
                {STATE_TAG_OPTIONS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag, 'state')}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      formData.stateTags.includes(tag)
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Audience Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Audience Tags
              </label>
              <div className="flex flex-wrap gap-2">
                {AUDIENCE_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag, 'audience')}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      formData.audienceTags.includes(tag)
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Document Type Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Document Type Tags
              </label>
              <div className="flex flex-wrap gap-2">
                {DOC_TYPE_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag, 'docType')}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      formData.docTypeTags.includes(tag)
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Service Line Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Service Line Tags
              </label>
              <div className="flex flex-wrap gap-2">
                {SERVICE_LINE_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag, 'serviceLine')}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      formData.serviceLineTags.includes(tag)
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* File Upload - Moved to bottom */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {isEditing ? 'Replace File (optional)' : 'File *'}
            </label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 dark:border-gray-600 border-dashed rounded-lg hover:border-gray-400 dark:hover:border-gray-500">
              <div className="space-y-1 text-center">
                <Upload className="mx-auto h-12 w-12 text-gray-400" />
                <div className="flex text-sm text-gray-600 dark:text-gray-400">
                  <label className="relative cursor-pointer bg-white dark:bg-gray-700 rounded-md font-medium text-blue-600 dark:text-blue-400 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                    <span>Upload a file</span>
                    <input
                      type="file"
                      className="sr-only"
                      onChange={handleFileChange}
                      required={!isEditing}
                    />
                  </label>
                  <p className="pl-1">or drag and drop</p>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {selectedFile ? selectedFile.name : (resource?.original_file_name || 'PDF, DOC, XLS, etc.')}
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : (isEditing ? 'Update' : 'Upload')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

