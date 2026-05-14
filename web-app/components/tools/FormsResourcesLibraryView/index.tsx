'use client'

import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Plus, Filter, X, CheckCircle, Library, Activity } from 'lucide-react'
import { useClients } from '@/context/ClientContext'
import { useAuth } from '@/context/AuthContext'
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
import UploadResourceModal from '../UploadResourceModal'
import FolderNavigation from './components/FolderNavigation'
import ViewModeToggle, { ViewMode } from './components/ViewModeToggle'
import EnhancedSearchBar from './components/EnhancedSearchBar'
import DocumentList from './components/DocumentList'
import DocumentGrid from './components/DocumentGrid'
import FolderView from './components/FolderView'
import DocumentPreviewModal from './components/DocumentPreviewModal'
import FormsResourcesActivityView from './components/FormsResourcesActivityView'
import { useFolderNavigation, FolderType } from './hooks/useFolderNavigation'

interface FormsResourcesLibraryViewProps {
  clientId?: string
}

export default function FormsResourcesLibraryView({ clientId }: FormsResourcesLibraryViewProps) {
  const { getClient } = useClients()
  const { user } = useAuth()
  const isEaseTeam = user?.isEaseTeam || false
  const isCompanyWide = !clientId
  const [activeTab, setActiveTab] = useState<'library' | 'activity'>('library')
  const [resources, setResources] = useState<FormsResourceDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [editingResource, setEditingResource] = useState<FormsResourceDocument | null>(null)
  const [previewDocument, setPreviewDocument] = useState<FormsResourceDocument | null>(null)

  // View mode
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('forms_resources_view_mode')
      return (saved as ViewMode) || 'list'
    }
    return 'list'
  })

  // Sidebar visibility
  const [showFolderNav, setShowFolderNav] = useState(() => {
    if (typeof window !== 'undefined') return window.innerWidth >= 768
    return true
  })

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setShowFolderNav(false)
      } else if (window.innerWidth >= 768 && !showFolderNav) {
        const wasHidden = localStorage.getItem('forms_resources_folder_nav_hidden') === 'true'
        if (!wasHidden) setShowFolderNav(true)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [showFolderNav])

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [searchScope, setSearchScope] = useState<'current' | 'all'>('all')
  const [fileTypeFilter, setFileTypeFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedTopicTags, setSelectedTopicTags] = useState<string[]>([])
  const [selectedStateTags, setSelectedStateTags] = useState<string[]>([])
  const [selectedAudienceTags, setSelectedAudienceTags] = useState<string[]>([])
  const [selectedDocTypeTags, setSelectedDocTypeTags] = useState<string[]>([])
  const [selectedServiceLineTags, setSelectedServiceLineTags] = useState<string[]>([])
  const [showFilters, setShowFilters] = useState(false)
  const [uploadSuccess, setUploadSuccess] = useState(false)

  const folderNav = useFolderNavigation(resources)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('forms_resources_view_mode', viewMode)
    }
  }, [viewMode])

  useEffect(() => {
    fetchResources()
  }, [clientId, searchQuery, categoryFilter, statusFilter, selectedTopicTags, selectedStateTags, selectedAudienceTags, selectedDocTypeTags, selectedServiceLineTags, isCompanyWide])

  useEffect(() => {
    if (!showUploadModal) fetchResources()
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

      const apiUrl = isCompanyWide
        ? `/api/forms-resources?${params.toString()}`
        : `/api/clients/${clientId}/forms-resources?${params.toString()}`

      const response = await fetch(apiUrl)
      if (response.ok) {
        const data = await response.json()
        const filteredData = data.filter(
          (r: FormsResourceDocument) => r.status_tag !== FormsResourceStatus.ARCHIVED
        )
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

  const displayDocuments = useMemo(() => {
    let docs = resources

    if (folderNav.selectedFolderType && folderNav.selectedFolderId) {
      docs = folderNav.getFolderDocuments(folderNav.selectedFolderType, folderNav.selectedFolderId)
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      docs = docs.filter((doc) => {
        const titleMatch = doc.title?.toLowerCase().includes(query)
        const descMatch = doc.description?.toLowerCase().includes(query)
        const tagMatch = [
          ...(doc.topic_tags || []),
          ...(doc.state_tags || []),
          ...(doc.internal_document_tags || []),
        ].some((tag) => tag.toLowerCase().includes(query))
        return titleMatch || descMatch || tagMatch
      })
    }

    if (fileTypeFilter && fileTypeFilter !== 'all') {
      docs = docs.filter((doc) => {
        const ext = doc.original_file_name?.split('.').pop()?.toLowerCase()
        if (fileTypeFilter === 'pdf') return ext === 'pdf'
        if (fileTypeFilter === 'word') return ext === 'doc' || ext === 'docx'
        if (fileTypeFilter === 'excel') return ext === 'xls' || ext === 'xlsx'
        if (fileTypeFilter === 'ppt') return ext === 'ppt' || ext === 'pptx'
        return true
      })
    }

    return docs
  }, [resources, folderNav.selectedFolderType, folderNav.selectedFolderId, searchQuery, searchScope, fileTypeFilter, folderNav])

  const handlePreview = async (resource: FormsResourceDocument) => {
    if ((resource as any).signedUrl) {
      setPreviewDocument(resource)
      return
    }
    try {
      const targetClientId = isCompanyWide ? resource.client_id : clientId
      if (!targetClientId) {
        window.open(resource.file_url, '_blank')
        return
      }
      const response = await fetch(`/api/clients/${targetClientId}/forms-resources/${resource.id}`)
      if (response.ok) {
        const data = await response.json()
        setPreviewDocument({ ...resource, signedUrl: data.signedUrl } as FormsResourceDocument)
      } else {
        window.open(resource.file_url, '_blank')
      }
    } catch (error) {
      console.error('Error fetching preview:', error)
      window.open(resource.file_url, '_blank')
    }
  }

  const handleUpload = useCallback(() => {
    setEditingResource(null)
    setShowUploadModal(true)
  }, [])

  const handleEdit = (resource: FormsResourceDocument) => {
    setEditingResource(resource)
    setShowUploadModal(true)
  }

  const handleDelete = async (resourceId: string, resourceClientId?: string) => {
    const targetClientId = isCompanyWide ? resourceClientId : clientId
    if (!targetClientId) {
      alert('Unable to determine client for this resource')
      return
    }
    const message = isCompanyWide
      ? 'This will archive this resource for one client. If this is a company-wide document, you may need to archive it for other clients separately. Continue?'
      : 'Are you sure you want to archive this resource?'
    if (!confirm(message)) return
    try {
      const response = await fetch(`/api/clients/${targetClientId}/forms-resources/${resourceId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      })
      if (response.ok) {
        await fetchResources()
      } else {
        const errorText = await response.text()
        let errorData
        try {
          errorData = JSON.parse(errorText)
        } catch {
          errorData = { error: errorText || response.statusText }
        }
        alert(`Failed to archive resource: ${errorData.error || response.statusText}`)
      }
    } catch (error: any) {
      console.error('[FormsResources] Error archiving resource:', error)
      alert(`Failed to archive resource: ${error.message || 'Unknown error'}`)
    }
  }

  const handleDownload = async (resource: FormsResourceDocument) => {
    try {
      if ((resource as any).signedUrl) {
        window.open((resource as any).signedUrl, '_blank')
        return
      }
      const targetClientId = isCompanyWide ? resource.client_id : clientId
      if (!targetClientId) {
        window.open(resource.file_url, '_blank')
        return
      }
      const response = await fetch(`/api/clients/${targetClientId}/forms-resources/${resource.id}`)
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

  const handleDocumentSelect = (doc: FormsResourceDocument) => {
    handleDownload(doc)
  }

  const clearFilters = () => {
    setSearchQuery('')
    setFileTypeFilter('all')
    setCategoryFilter('all')
    setStatusFilter('all')
    setSelectedTopicTags([])
    setSelectedStateTags([])
    setSelectedAudienceTags([])
    setSelectedDocTypeTags([])
    setSelectedServiceLineTags([])
    folderNav.clearSelection()
  }

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement)?.tagName === 'INPUT' ||
        (e.target as HTMLElement)?.tagName === 'TEXTAREA'
      )
        return
      if ((e.metaKey || e.ctrlKey) && e.key === 'n') {
        e.preventDefault()
        handleUpload()
      }
      if (e.key === 'Escape') {
        if (folderNav.selectedFolderType) folderNav.clearSelection()
        else if (showFilters) setShowFilters(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [folderNav, showFilters, handleUpload])

  const previewClientId = useMemo(() => {
    if (!previewDocument) return null
    return isCompanyWide ? previewDocument.client_id : clientId || null
  }, [previewDocument, isCompanyWide, clientId])

  const hasActiveFilters =
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    selectedTopicTags.length > 0 ||
    selectedStateTags.length > 0 ||
    selectedAudienceTags.length > 0 ||
    selectedDocTypeTags.length > 0 ||
    selectedServiceLineTags.length > 0 ||
    !!folderNav.selectedFolderType

  return (
    <div className="flex flex-col h-full" style={{ background: '#FAFBFC' }}>
      {/* Full-width header */}
      <div style={{ background: 'white' }}>
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 600, color: '#111827', lineHeight: 1.3 }}>
              Forms &amp; Resources
            </h1>
            <p style={{ fontSize: 13, color: '#6B7280', marginTop: 2 }}>
              {isCompanyWide
                ? 'Document library for compliance resources'
                : 'Document library for compliance resources'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {activeTab === 'library' && (
              <button
                onClick={handleUpload}
                className="flex items-center gap-1.5 hover:opacity-90 transition-opacity"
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
                <Plus style={{ width: 16, height: 16 }} />
                Upload Document
              </button>
            )}
          </div>
        </div>
        <div style={{ height: 1, background: '#E5E7EB' }} />
      </div>

      {/* Body: sidebar + content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Folder Navigation Sidebar */}
        {showFolderNav && (
          <FolderNavigation
            resources={resources}
            selectedFolderType={folderNav.selectedFolderType}
            selectedFolderId={folderNav.selectedFolderId}
            expandedFolders={folderNav.expandedFolders}
            onSelectFolder={folderNav.selectFolder}
            onToggleFolder={folderNav.toggleFolder}
            getFolderCount={folderNav.getFolderCount}
            isEaseTeam={isEaseTeam}
            isCollapsed={false}
            onToggleCollapse={() => {
              setShowFolderNav(false)
              localStorage.setItem('forms_resources_folder_nav_hidden', 'true')
            }}
          />
        )}

        {/* Mobile folder nav toggle */}
        {!showFolderNav && (
          <button
            onClick={() => {
              setShowFolderNav(true)
              localStorage.setItem('forms_resources_folder_nav_hidden', 'false')
            }}
            className="md:hidden fixed top-4 left-4 z-40 p-2 rounded-lg"
            style={{ background: '#035F9E', color: 'white' }}
            title="Show folders"
          >
            <Filter style={{ width: 20, height: 20 }} />
          </button>
        )}

        {/* Right content area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Tab nav */}
          <div
            className="flex items-center px-6"
            style={{ background: 'white', borderBottom: '1px solid #E5E7EB' }}
          >
            {[
              { id: 'library' as const, icon: Library, label: 'Library' },
              { id: 'activity' as const, icon: Activity, label: 'Activity' },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className="flex items-center gap-1.5 transition-colors"
                style={{
                  fontSize: 13,
                  fontWeight: activeTab === id ? 600 : 500,
                  color: activeTab === id ? '#035F9E' : '#6B7280',
                  padding: '10px 4px',
                  marginRight: 20,
                  borderBottom: activeTab === id ? '2px solid #035F9E' : '2px solid transparent',
                  background: 'none',
                  border: 'none',
                  borderBottomWidth: 2,
                  borderBottomStyle: 'solid',
                  borderBottomColor: activeTab === id ? '#035F9E' : 'transparent',
                  cursor: 'pointer',
                }}
              >
                <Icon style={{ width: 16, height: 16 }} />
                {label}
              </button>
            ))}
          </div>

          {/* Search + view controls (library tab only) */}
          {activeTab === 'library' && (
            <div
              className="px-6 py-3"
              style={{ background: 'white', borderBottom: '1px solid #E5E7EB' }}
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <EnhancedSearchBar
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    searchScope={searchScope}
                    onSearchScopeChange={setSearchScope}
                    documents={displayDocuments}
                    onDocumentSelect={handleDocumentSelect}
                    fileTypeFilter={fileTypeFilter}
                    onFileTypeChange={setFileTypeFilter}
                  />
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  <ViewModeToggle viewMode={viewMode} onViewModeChange={setViewMode} />
                  <button
                    onClick={() => setShowFilters(!showFilters)}
                    className="flex items-center gap-1.5 hover:bg-[#F9FAFB] transition-colors"
                    style={{
                      fontSize: 13,
                      color: '#374151',
                      border: '1px solid #E5E7EB',
                      borderRadius: 6,
                      padding: '5px 10px',
                      background: showFilters ? '#F3F4F6' : 'white',
                      cursor: 'pointer',
                    }}
                  >
                    <Filter style={{ width: 16, height: 16 }} />
                    <span className="hidden sm:inline">Filters</span>
                  </button>
                  {hasActiveFilters && (
                    <button
                      onClick={clearFilters}
                      className="flex items-center gap-1.5 hover:text-[#111827] transition-colors"
                      style={{ fontSize: 13, color: '#6B7280', padding: '5px 8px', cursor: 'pointer' }}
                      title="Clear all filters"
                    >
                      <X style={{ width: 16, height: 16 }} />
                      <span className="hidden sm:inline">Clear</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Advanced filters panel */}
              {showFilters && (
                <div
                  className="mt-3 pt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                  style={{ borderTop: '1px solid #E5E7EB' }}
                >
                  <div>
                    <label
                      className="block mb-1"
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: '#9CA3AF',
                      }}
                    >
                      Category
                    </label>
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="w-full"
                      style={{
                        height: 34,
                        padding: '0 8px',
                        border: '1px solid #E5E7EB',
                        borderRadius: 6,
                        fontSize: 13,
                        color: '#374151',
                        background: 'white',
                      }}
                    >
                      <option value="all">All Categories</option>
                      {Object.values(FormsResourceCategory).map((category) => (
                        <option key={category} value={category}>
                          {CATEGORY_LABELS[category]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      className="block mb-1"
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: '#9CA3AF',
                      }}
                    >
                      Status
                    </label>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="w-full"
                      style={{
                        height: 34,
                        padding: '0 8px',
                        border: '1px solid #E5E7EB',
                        borderRadius: 6,
                        fontSize: 13,
                        color: '#374151',
                        background: 'white',
                      }}
                    >
                      <option value="all">All Statuses</option>
                      {Object.values(FormsResourceStatus).map((status) => (
                        <option key={status} value={status}>
                          {STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      className="block mb-1"
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: '#9CA3AF',
                      }}
                    >
                      Topic Tags
                    </label>
                    <select
                      multiple
                      value={selectedTopicTags}
                      onChange={(e) =>
                        setSelectedTopicTags(Array.from(e.target.selectedOptions, (o) => o.value))
                      }
                      className="w-full"
                      style={{
                        border: '1px solid #E5E7EB',
                        borderRadius: 6,
                        fontSize: 13,
                        color: '#374151',
                        background: 'white',
                      }}
                      size={3}
                    >
                      {TOPIC_TAGS.map((tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      className="block mb-1"
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: '#9CA3AF',
                      }}
                    >
                      State Tags
                    </label>
                    <select
                      multiple
                      value={selectedStateTags}
                      onChange={(e) =>
                        setSelectedStateTags(Array.from(e.target.selectedOptions, (o) => o.value))
                      }
                      className="w-full"
                      style={{
                        border: '1px solid #E5E7EB',
                        borderRadius: 6,
                        fontSize: 13,
                        color: '#374151',
                        background: 'white',
                      }}
                      size={3}
                    >
                      {STATE_TAG_OPTIONS.map((tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      className="block mb-1"
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: '#9CA3AF',
                      }}
                    >
                      Audience Tags
                    </label>
                    <select
                      multiple
                      value={selectedAudienceTags}
                      onChange={(e) =>
                        setSelectedAudienceTags(Array.from(e.target.selectedOptions, (o) => o.value))
                      }
                      className="w-full"
                      style={{
                        border: '1px solid #E5E7EB',
                        borderRadius: 6,
                        fontSize: 13,
                        color: '#374151',
                        background: 'white',
                      }}
                      size={3}
                    >
                      {AUDIENCE_TAGS.map((tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      className="block mb-1"
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: '#9CA3AF',
                      }}
                    >
                      Document Type
                    </label>
                    <select
                      multiple
                      value={selectedDocTypeTags}
                      onChange={(e) =>
                        setSelectedDocTypeTags(Array.from(e.target.selectedOptions, (o) => o.value))
                      }
                      className="w-full"
                      style={{
                        border: '1px solid #E5E7EB',
                        borderRadius: 6,
                        fontSize: 13,
                        color: '#374151',
                        background: 'white',
                      }}
                      size={3}
                    >
                      {DOC_TYPE_TAGS.map((tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      className="block mb-1"
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: '#9CA3AF',
                      }}
                    >
                      Service Line
                    </label>
                    <select
                      multiple
                      value={selectedServiceLineTags}
                      onChange={(e) =>
                        setSelectedServiceLineTags(Array.from(e.target.selectedOptions, (o) => o.value))
                      }
                      className="w-full"
                      style={{
                        border: '1px solid #E5E7EB',
                        borderRadius: 6,
                        fontSize: 13,
                        color: '#374151',
                        background: 'white',
                      }}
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
          )}

          {/* Upload success banner */}
          {uploadSuccess && (
            <div
              className="mx-4 mt-3 flex items-center gap-3 px-4 py-3 rounded-lg"
              style={{ background: '#F0FDF4', border: '1px solid #BBF7D0' }}
            >
              <CheckCircle style={{ width: 16, height: 16, color: '#16A34A', flexShrink: 0 }} />
              <p style={{ fontSize: 13, color: '#15803D', fontWeight: 500 }}>
                Resource uploaded successfully!
              </p>
            </div>
          )}

          {/* Main content */}
          <main className="flex-1 overflow-y-auto">
            {activeTab === 'activity' ? (
              <div className="p-6">
                <FormsResourcesActivityView clientId={clientId} />
              </div>
            ) : loading ? (
              <div className="p-8 text-center" style={{ color: '#6B7280' }}>
                <div
                  className="animate-spin rounded-full mx-auto mb-3"
                  style={{ width: 28, height: 28, border: '2px solid #E5E7EB', borderTopColor: '#035F9E' }}
                />
                <p style={{ fontSize: 13 }}>Loading resources…</p>
              </div>
            ) : folderNav.selectedFolderType && folderNav.selectedFolderId ? (
              <FolderView
                folderType={folderNav.selectedFolderType}
                folderId={folderNav.selectedFolderId}
                documents={displayDocuments}
                viewMode={viewMode}
                onBack={folderNav.clearSelection}
                onDownload={handleDownload}
                onPreview={handlePreview}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onUpload={handleUpload}
                showClient={isCompanyWide}
                loading={loading}
              />
            ) : viewMode === 'list' ? (
              <DocumentList
                documents={displayDocuments}
                onDownload={handleDownload}
                onPreview={handlePreview}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onUpload={handleUpload}
                showClient={isCompanyWide}
                loading={loading}
              />
            ) : viewMode === 'grid' ? (
              <DocumentGrid
                documents={displayDocuments}
                onDownload={handleDownload}
                onPreview={handlePreview}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onUpload={handleUpload}
                showClient={isCompanyWide}
                loading={loading}
              />
            ) : (
              <div className="p-8 text-center" style={{ color: '#6B7280', fontSize: 13 }}>
                Select a folder to view documents, or switch to List / Grid view.
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Upload / Edit Modal */}
      {showUploadModal && (
        <UploadResourceModal
          clientId={editingResource ? editingResource.client_id : clientId}
          resource={editingResource}
          folderContext={
            folderNav.selectedFolderType && folderNav.selectedFolderId
              ? { type: folderNav.selectedFolderType, id: folderNav.selectedFolderId }
              : undefined
          }
          onClose={() => {
            setShowUploadModal(false)
            setEditingResource(null)
            setUploadSuccess(true)
            setTimeout(() => setUploadSuccess(false), 3000)
            fetchResources()
            setTimeout(() => fetchResources(), 500)
          }}
        />
      )}

      {/* Document Preview Modal */}
      {previewDocument && previewClientId && (
        <DocumentPreviewModal
          document={previewDocument}
          isOpen={previewDocument !== null}
          onClose={() => setPreviewDocument(null)}
          onDownload={handleDownload}
          clientId={previewClientId}
        />
      )}
    </div>
  )
}
