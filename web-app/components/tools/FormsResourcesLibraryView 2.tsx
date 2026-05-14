'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Filter, X, Download, Edit, Trash2, FileText, Calendar, File, FileImage, FileSpreadsheet, CheckCircle } from 'lucide-react'
import { useClients } from '@/context/ClientContext'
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
} from '@/lib/types/forms-resources'
import UploadResourceModal from './UploadResourceModal'

interface FormsResourcesLibraryViewProps {
  clientId: string
}

export default function FormsResourcesLibraryView({ clientId }: FormsResourcesLibraryViewProps) {
  const { getClient } = useClients()
  const client = getClient(clientId)
  const [resources, setResources] = useState<FormsResourceDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [editingResource, setEditingResource] = useState<FormsResourceDocument | null>(null)
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedTopicTags, setSelectedTopicTags] = useState<string[]>([])
  const [selectedStateTags, setSelectedStateTags] = useState<string[]>([])
  const [selectedAudienceTags, setSelectedAudienceTags] = useState<string[]>([])
  const [selectedDocTypeTags, setSelectedDocTypeTags] = useState<string[]>([])
  const [selectedServiceLineTags, setSelectedServiceLineTags] = useState<string[]>([])
  const [selectedCategory, setSelectedCategory] = useState<FormsResourceCategory | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [uploadSuccess, setUploadSuccess] = useState(false)

  // Load resources
  useEffect(() => {
    fetchResources()
  }, [clientId, searchQuery, categoryFilter, statusFilter, selectedTopicTags, selectedStateTags, selectedAudienceTags, selectedDocTypeTags, selectedServiceLineTags, selectedCategory])

  // Expose fetchResources for manual refresh
  useEffect(() => {
    // Refresh when modal closes
    if (!showUploadModal) {
      fetchResources()
    }
  }, [showUploadModal])

  const fetchResources = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (searchQuery) params.append('search', searchQuery)
      if (categoryFilter !== 'all') params.append('category', categoryFilter)
      if (statusFilter !== 'all') params.append('status', statusFilter)
      if (selectedTopicTags.length > 0) params.append('topicTags', selectedTopicTags.join(','))
      if (selectedStateTags.length > 0) params.append('stateTags', selectedStateTags.join(','))
      if (selectedAudienceTags.length > 0) params.append('audienceTags', selectedAudienceTags.join(','))
      if (selectedDocTypeTags.length > 0) params.append('docTypeTags', selectedDocTypeTags.join(','))
      if (selectedServiceLineTags.length > 0) params.append('serviceLineTags', selectedServiceLineTags.join(','))
      
      console.log('[FormsResources] Fetching resources for client:', clientId)
      const response = await fetch(`/api/clients/${clientId}/forms-resources?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        console.log('[FormsResources] Fetched resources:', data.length)
        // Filter by selected category if set
        let filteredData = data
        if (selectedCategory) {
          filteredData = data.filter((r: FormsResourceDocument) => r.category === selectedCategory)
        }
        setResources(filteredData)
      } else {
        const errorText = await response.text()
        console.error('[FormsResources] Error fetching resources:', response.status, errorText)
        setResources([])
      }
    } catch (error) {
      console.error('[FormsResources] Error fetching resources:', error)
      setResources([])
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = () => {
    setEditingResource(null)
    setShowUploadModal(true)
  }

  const handleEdit = (resource: FormsResourceDocument) => {
    setEditingResource(resource)
    setShowUploadModal(true)
  }

  const handleDelete = async (resourceId: string) => {
    if (!confirm('Are you sure you want to archive this resource?')) return
    
    try {
      const response = await fetch(`/api/clients/${clientId}/forms-resources/${resourceId}`, {
        method: 'DELETE',
      })
      
      if (response.ok) {
        fetchResources()
      } else {
        alert('Failed to archive resource')
      }
    } catch (error) {
      console.error('Error deleting resource:', error)
      alert('Failed to archive resource')
    }
  }

  const handleDownload = async (resource: FormsResourceDocument) => {
    try {
      // Get signed URL if needed
      const response = await fetch(`/api/clients/${clientId}/forms-resources/${resource.id}`)
      if (response.ok) {
        const data = await response.json()
        window.open(data.signedUrl || resource.file_url, '_blank')
      } else {
        window.open(resource.file_url, '_blank')
      }
    } catch (error) {
      console.error('Error downloading resource:', error)
      window.open(resource.file_url, '_blank')
    }
  }

  const clearFilters = () => {
    setSearchQuery('')
    setCategoryFilter('all')
    setStatusFilter('all')
    setSelectedTopicTags([])
    setSelectedStateTags([])
    setSelectedAudienceTags([])
    setSelectedDocTypeTags([])
    setSelectedServiceLineTags([])
    setSelectedCategory(null)
  }

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return '—'
    return new Date(dateString).toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    })
  }

  const getFileIcon = (fileName: string | null | undefined) => {
    if (!fileName) return FileText
    
    const ext = fileName.split('.').pop()?.toLowerCase()
    switch (ext) {
      case 'pdf':
        return FileText
      case 'doc':
      case 'docx':
        return FileText
      case 'xls':
      case 'xlsx':
      case 'csv':
        return FileSpreadsheet
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
      case 'svg':
        return FileImage
      default:
        return File
    }
  }

  const getFileIconColor = (fileName: string | null | undefined) => {
    if (!fileName) return 'text-gray-400'
    
    const ext = fileName.split('.').pop()?.toLowerCase()
    switch (ext) {
      case 'pdf':
        return 'text-red-500'
      case 'doc':
      case 'docx':
        return 'text-blue-500'
      case 'xls':
      case 'xlsx':
      case 'csv':
        return 'text-green-500'
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
      case 'svg':
        return 'text-purple-500'
      default:
        return 'text-gray-500'
    }
  }

  const getStatusChip = (status: FormsResourceStatus) => {
    const statusConfig: Record<FormsResourceStatus, { label: string; color: string }> = {
      [FormsResourceStatus.DRAFT]: { label: 'Draft', color: 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400' },
      [FormsResourceStatus.IN_REVIEW]: { label: 'In Review', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' },
      [FormsResourceStatus.APPROVED]: { label: 'Approved', color: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' },
      [FormsResourceStatus.ARCHIVED]: { label: 'Archived', color: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' },
    }
    
    const config = statusConfig[status]
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    )
  }

  const allCategories = Object.values(FormsResourceCategory)

  return (
    <div className="space-y-6">
      {/* Success Message */}
      {uploadSuccess && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 flex items-center gap-3 animate-in slide-in-from-top">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
          <p className="text-green-800 dark:text-green-300 font-medium">
            Resource uploaded successfully!
          </p>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Forms & Resources Library
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Central library for forms, templates, and resources tied to this client
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchResources}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            title="Refresh list"
          >
            <Search className="w-4 h-4" />
            Refresh
          </button>
          <button
            onClick={handleUpload}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Upload Resource
          </button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedCategory(null)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            selectedCategory === null
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
          }`}
        >
          All Categories
        </button>
        {allCategories.map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedCategory === category
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            {CATEGORY_LABELS[category]}
          </button>
        ))}
      </div>

      {/* Search and Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
        <div className="flex items-center gap-4 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by title, description, or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>
          {(categoryFilter !== 'all' || statusFilter !== 'all' || selectedTopicTags.length > 0 || selectedStateTags.length > 0 || selectedAudienceTags.length > 0 || selectedDocTypeTags.length > 0 || selectedServiceLineTags.length > 0) && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-2 px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
            >
              <X className="w-4 h-4" />
              Clear Filters
            </button>
          )}
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            {/* Category Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Category
              </label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="all">All Categories</option>
                {allCategories.map((category) => (
                  <option key={category} value={category}>
                    {CATEGORY_LABELS[category]}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="all">All Statuses</option>
                {Object.values(FormsResourceStatus).map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>

            {/* Topic Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Topic Tags
              </label>
              <select
                multiple
                value={selectedTopicTags}
                onChange={(e) => setSelectedTopicTags(Array.from(e.target.selectedOptions, option => option.value))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                size={3}
              >
                {TOPIC_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>

            {/* State Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                State Tags
              </label>
              <select
                multiple
                value={selectedStateTags}
                onChange={(e) => setSelectedStateTags(Array.from(e.target.selectedOptions, option => option.value))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                size={3}
              >
                {STATE_TAG_OPTIONS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>

            {/* Audience Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Audience Tags
              </label>
              <select
                multiple
                value={selectedAudienceTags}
                onChange={(e) => setSelectedAudienceTags(Array.from(e.target.selectedOptions, option => option.value))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                size={3}
              >
                {AUDIENCE_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>

            {/* Document Type Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Document Type
              </label>
              <select
                multiple
                value={selectedDocTypeTags}
                onChange={(e) => setSelectedDocTypeTags(Array.from(e.target.selectedOptions, option => option.value))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                size={3}
              >
                {DOC_TYPE_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>

            {/* Service Line Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Service Line
              </label>
              <select
                multiple
                value={selectedServiceLineTags}
                onChange={(e) => setSelectedServiceLineTags(Array.from(e.target.selectedOptions, option => option.value))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                size={3}
              >
                {SERVICE_LINE_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Resources Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-600 dark:text-gray-400">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            Loading resources...
          </div>
        ) : resources.length === 0 ? (
          <div className="p-8 text-center text-gray-600 dark:text-gray-400">
            <p className="mb-2">No resources found.</p>
            <p className="text-sm">Click "Upload Resource" to add your first resource.</p>
            <button
              onClick={fetchResources}
              className="mt-4 px-4 py-2 text-sm text-blue-600 dark:text-blue-400 hover:underline"
            >
              Click here to refresh
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-12">
                    
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Title
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Tags
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Owner
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Effective Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Last Updated
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {resources.map((resource) => {
                  const FileIcon = getFileIcon(resource.original_file_name)
                  const iconColor = getFileIconColor(resource.original_file_name)
                  return (
                  <tr key={resource.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center justify-center">
                        <div className={`w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center ${iconColor}`}>
                          <FileIcon className="w-5 h-5" />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => handleDownload(resource)}
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium text-left"
                      >
                        {resource.title}
                      </button>
                      {resource.description && (
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-1">
                          {resource.description}
                        </p>
                      )}
                      {resource.original_file_name && (
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                          {resource.original_file_name}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-900 dark:text-white">
                        {CATEGORY_LABELS[resource.category]}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {resource.topic_tags && Array.isArray(resource.topic_tags) && resource.topic_tags.slice(0, 2).map((tag, idx) => (
                          <span key={idx} className="px-2 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-400 text-xs rounded">
                            {tag}
                          </span>
                        ))}
                        {resource.state_tags && Array.isArray(resource.state_tags) && resource.state_tags.slice(0, 1).map((tag, idx) => (
                          <span key={idx} className="px-2 py-1 bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400 text-xs rounded">
                            {tag}
                          </span>
                        ))}
                        {((resource.topic_tags && Array.isArray(resource.topic_tags) && resource.topic_tags.length > 2) ||
                          (resource.state_tags && Array.isArray(resource.state_tags) && resource.state_tags.length > 1)) && (
                          <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs rounded">
                            +{((resource.topic_tags?.length || 0) - 2) + ((resource.state_tags?.length || 0) - 1)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusChip(resource.status_tag)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {resource.owner || '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {formatDate(resource.effective_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(resource.updated_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleDownload(resource)}
                          className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                          title="Download"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(resource)}
                          className="text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(resource.id)}
                          className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                          title="Archive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Upload/Edit Modal */}
      {showUploadModal && (
        <UploadResourceModal
          clientId={clientId}
          resource={editingResource}
          onClose={() => {
            setShowUploadModal(false)
            setEditingResource(null)
            // Clear filters that might hide the new resource
            setSelectedCategory(null)
            setCategoryFilter('all')
            setStatusFilter('all')
            // Show success message
            setUploadSuccess(true)
            setTimeout(() => setUploadSuccess(false), 3000)
            // Refresh the list immediately and again after a short delay
            fetchResources()
            setTimeout(() => {
              fetchResources()
            }, 500)
          }}
        />
      )}
    </div>
  )
}

