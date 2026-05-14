'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Filter, X, RefreshCw, CheckCircle } from 'lucide-react'
import ClientTabHeader, { clientSecondaryButtonStyle } from './ClientTabHeader'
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
import UploadResourceModal from '../tools/UploadResourceModal'
import FolderNavigation from '../tools/FormsResourcesLibraryView/components/FolderNavigation'
import ViewModeToggle, { ViewMode } from '../tools/FormsResourcesLibraryView/components/ViewModeToggle'
import EnhancedSearchBar from '../tools/FormsResourcesLibraryView/components/EnhancedSearchBar'
import DocumentList from '../tools/FormsResourcesLibraryView/components/DocumentList'
import DocumentGrid from '../tools/FormsResourcesLibraryView/components/DocumentGrid'
import FolderView from '../tools/FormsResourcesLibraryView/components/FolderView'
import DocumentPreviewModal from '../tools/FormsResourcesLibraryView/components/DocumentPreviewModal'
import { useFolderNavigation, FolderType } from '../tools/FormsResourcesLibraryView/hooks/useFolderNavigation'

interface ClientFormsResourcesViewProps {
  clientId: string
}

export default function ClientFormsResourcesView({ clientId }: ClientFormsResourcesViewProps) {
  const [resources, setResources] = useState<FormsResourceDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [previewDocument, setPreviewDocument] = useState<FormsResourceDocument | null>(null)
  
  // View mode and folder state
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('forms_resources_view_mode')
      return (saved as ViewMode) || 'list'
    }
    return 'list'
  })
  
  // Responsive sidebar state - hide by default on mobile
  const [showFolderNav, setShowFolderNav] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 768 // Show on tablet+
    }
    return true
  })

  // Handle window resize for responsive behavior
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setShowFolderNav(false)
      } else if (window.innerWidth >= 768 && !showFolderNav) {
        // Only auto-show if it was previously hidden due to mobile
        const wasHidden = localStorage.getItem('forms_resources_folder_nav_hidden') === 'true'
        if (!wasHidden) {
          setShowFolderNav(true)
        }
      }
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [showFolderNav])
  
  // Filters (kept for advanced filtering)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchScope, setSearchScope] = useState<'current' | 'all'>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedTopicTags, setSelectedTopicTags] = useState<string[]>([])
  const [selectedStateTags, setSelectedStateTags] = useState<string[]>([])
  const [selectedAudienceTags, setSelectedAudienceTags] = useState<string[]>([])
  const [selectedDocTypeTags, setSelectedDocTypeTags] = useState<string[]>([])
  const [selectedServiceLineTags, setSelectedServiceLineTags] = useState<string[]>([])
  const [showFilters, setShowFilters] = useState(false)
  const [uploadSuccess, setUploadSuccess] = useState(false)

  // Filter out internal documents - only show client resources
  const clientResources = useMemo(() => 
    resources.filter(r => !r.is_internal), 
    [resources]
  )

  // Folder navigation hook - use filtered client resources only
  const folderNav = useFolderNavigation(clientResources)

  // Save view mode preference
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('forms_resources_view_mode', viewMode)
    }
  }, [viewMode])

  // Load resources
  useEffect(() => {
    fetchResources()
  }, [clientId, searchQuery, categoryFilter, statusFilter, selectedTopicTags, selectedStateTags, selectedAudienceTags, selectedDocTypeTags, selectedServiceLineTags])

  // Refresh when modal closes
  useEffect(() => {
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
      
      const response = await fetch(`/api/clients/${clientId}/forms-resources?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        // Filter out archived documents by default and ensure no internal documents
        let filteredData = data.filter((r: FormsResourceDocument) => 
          r.status_tag !== FormsResourceStatus.ARCHIVED && !r.is_internal
        )
        setResources(filteredData)
      } else {
        const errorText = await response.text()
        console.error('[ClientFormsResources] Error fetching resources:', response.status, errorText)
        setResources([])
      }
    } catch (error) {
      console.error('[ClientFormsResources] Error fetching resources:', error)
      setResources([])
    } finally {
      setLoading(false)
    }
  }

  // Get documents to display based on folder selection and search (memoized for performance)
  const displayDocuments = useMemo(() => {
    let docs = clientResources

    // Apply folder filtering if a folder is selected (only client folders allowed)
    if (folderNav.selectedFolderType && folderNav.selectedFolderId) {
      // Prevent internal folder selection - if somehow selected, clear it
      if (folderNav.selectedFolderType === 'internal') {
        folderNav.clearSelection()
        return docs
      }
      docs = folderNav.getFolderDocuments(folderNav.selectedFolderType, folderNav.selectedFolderId)
    }

    // Apply search filtering
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      docs = docs.filter(doc => {
        const titleMatch = doc.title?.toLowerCase().includes(query)
        const descMatch = doc.description?.toLowerCase().includes(query)
        const tagMatch = [
          ...(doc.topic_tags || []),
          ...(doc.state_tags || []),
        ].some(tag => tag.toLowerCase().includes(query))
        return titleMatch || descMatch || tagMatch
      })
    }

    // Apply search scope
    if (searchScope === 'current' && folderNav.selectedFolderType && folderNav.selectedFolderId) {
      // Already filtered by folder above
    }

    return docs
  }, [clientResources, folderNav.selectedFolderType, folderNav.selectedFolderId, searchQuery, searchScope, folderNav])

  const handlePreview = async (resource: FormsResourceDocument) => {
    // If already has signedUrl, use it; otherwise fetch
    if ((resource as any).signedUrl) {
      setPreviewDocument(resource)
      return
    }
    
    try {
      const response = await fetch(`/api/clients/${clientId}/forms-resources/${resource.id}`)
      if (response.ok) {
        const data = await response.json()
        setPreviewDocument({ ...resource, signedUrl: data.signedUrl } as FormsResourceDocument)
      } else {
        // Fallback: try opening in new tab
        window.open(resource.file_url, '_blank')
      }
    } catch (error) {
      console.error('Error fetching preview:', error)
      // Fallback: open in new tab
      window.open(resource.file_url, '_blank')
    }
  }

  const handleDownload = async (resource: FormsResourceDocument) => {
    try {
      if ((resource as any).signedUrl) {
        window.open((resource as any).signedUrl, '_blank')
        return
      }
      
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

  const handleDocumentSelect = (doc: FormsResourceDocument) => {
    handleDownload(doc)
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
    folderNav.clearSelection()
  }

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') {
        return
      }

      // Escape - Clear selection
      if (e.key === 'Escape') {
        if (folderNav.selectedFolderType) {
          folderNav.clearSelection()
        } else if (showFilters) {
          setShowFilters(false)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [folderNav, showFilters])

  // Get folder name for display
  const getSelectedFolderName = () => {
    if (!folderNav.selectedFolderType || !folderNav.selectedFolderId) return null
    
    if (folderNav.selectedFolderType === 'client') {
      return CATEGORY_LABELS[folderNav.selectedFolderId as FormsResourceCategory] || folderNav.selectedFolderId
    }
    return null
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* Folder Navigation Sidebar */}
      <div className={`${showFolderNav ? 'block' : 'hidden'} md:block transition-all`}>
        <FolderNavigation
          resources={clientResources}
          selectedFolderType={folderNav.selectedFolderType}
          selectedFolderId={folderNav.selectedFolderId}
          expandedFolders={folderNav.expandedFolders}
          onSelectFolder={(type, id) => {
            // Only allow client folder selection
            if (type === 'client') {
              folderNav.selectFolder(type, id)
            }
          }}
          onToggleFolder={folderNav.toggleFolder}
          getFolderCount={folderNav.getFolderCount}
          isEaseTeam={false}
          showInternalFolders={false}
          isCollapsed={!showFolderNav}
          onToggleCollapse={() => {
            setShowFolderNav(!showFolderNav)
            localStorage.setItem('forms_resources_folder_nav_hidden', String(!showFolderNav))
          }}
        />
      </div>
      
      {/* Mobile folder nav toggle button */}
      {!showFolderNav && (
        <button
          onClick={() => {
            setShowFolderNav(true)
            localStorage.setItem('forms_resources_folder_nav_hidden', 'false')
          }}
          className="md:hidden fixed top-4 left-4 z-40 p-2 bg-blue-600 text-white rounded-lg shadow-lg"
          title="Show folders"
        >
          <Filter className="w-5 h-5" />
        </button>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <ClientTabHeader
          title="Forms & Resources Library"
          subtitle="Resources and forms available for this client"
          actions={
            <button onClick={fetchResources} style={clientSecondaryButtonStyle} title="Refresh list">
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          }
        />
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
          {/* Search and View Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4">
            <div className="flex-1 min-w-0">
              <EnhancedSearchBar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                searchScope={searchScope}
                onSearchScopeChange={setSearchScope}
                documents={displayDocuments}
                onDocumentSelect={handleDocumentSelect}
              />
            </div>
            <div className="flex items-center gap-2">
              <ViewModeToggle
                viewMode={viewMode}
                onViewModeChange={setViewMode}
              />
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 px-3 sm:px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                <Filter className="w-4 h-4" />
                <span className="hidden sm:inline">Filters</span>
              </button>
              {(categoryFilter !== 'all' || statusFilter !== 'all' || selectedTopicTags.length > 0 || selectedStateTags.length > 0 || selectedAudienceTags.length > 0 || selectedDocTypeTags.length > 0 || selectedServiceLineTags.length > 0 || folderNav.selectedFolderType) && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-2 px-3 sm:px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                  title="Clear all filters"
                >
                  <X className="w-4 h-4" />
                  <span className="hidden sm:inline">Clear</span>
                </button>
              )}
            </div>
          </div>

          {/* Advanced Filters Panel */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                    {Object.values(FormsResourceCategory).map((category) => (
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
            </div>
          )}
        </div>

        {/* Success Message */}
        {uploadSuccess && (
          <div className="mx-6 mt-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
            <p className="text-green-800 dark:text-green-300 font-medium">
              Resource uploaded successfully!
            </p>
          </div>
        )}

        {/* Main Content - Documents Display */}
        <div className="flex-1 flex overflow-hidden">
          <main className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center text-gray-600 dark:text-gray-400">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                Loading resources...
              </div>
            ) : folderNav.selectedFolderType && folderNav.selectedFolderId ? (
              // Folder View - Show when a folder is selected
              <FolderView
                folderType={folderNav.selectedFolderType}
                folderId={folderNav.selectedFolderId}
                documents={displayDocuments}
                viewMode={viewMode}
                onBack={folderNav.clearSelection}
                onDownload={handleDownload}
                onPreview={handlePreview}
                onEdit={undefined}
                onDelete={undefined}
                showClient={false}
                loading={loading}
              />
            ) : viewMode === 'list' ? (
              // List View
              <DocumentList
                documents={displayDocuments}
                onDownload={handleDownload}
                onPreview={handlePreview}
                onEdit={undefined}
                onDelete={undefined}
                showClient={false}
                loading={loading}
              />
            ) : viewMode === 'grid' ? (
              // Grid View
              <DocumentGrid
                documents={displayDocuments}
                onDownload={handleDownload}
                onPreview={handlePreview}
                onEdit={undefined}
                onDelete={undefined}
                showClient={false}
                loading={loading}
              />
            ) : (
              // Default: Show folder navigation or empty state
              <div className="p-8 text-center text-gray-600 dark:text-gray-400">
                <p className="mb-2">Select a folder to view documents, or switch to List/Grid view.</p>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Upload/Edit Modal */}
      {showUploadModal && (
        <UploadResourceModal
          clientId={clientId}
          resource={undefined}
          folderContext={
            folderNav.selectedFolderType && folderNav.selectedFolderId && folderNav.selectedFolderType === 'client'
              ? {
                  type: folderNav.selectedFolderType,
                  id: folderNav.selectedFolderId,
                }
              : undefined
          }
          onClose={() => {
            setShowUploadModal(false)
            setUploadSuccess(true)
            setTimeout(() => setUploadSuccess(false), 3000)
            fetchResources()
            setTimeout(() => {
              fetchResources()
            }, 500)
          }}
        />
      )}

      {/* Document Preview Modal */}
      <DocumentPreviewModal
        document={previewDocument}
        isOpen={previewDocument !== null}
        onClose={() => setPreviewDocument(null)}
        onDownload={handleDownload}
        clientId={clientId}
      />
    </div>
  )
}




