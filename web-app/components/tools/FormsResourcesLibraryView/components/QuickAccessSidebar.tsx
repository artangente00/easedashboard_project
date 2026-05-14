'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Star, Clock, Upload, ChevronRight, X } from 'lucide-react'
import FileTypeIcon from '@/components/shared/FileTypeIcon'
import { FormsResourceDocument } from '@/lib/types/forms-resources'

interface QuickAccessSidebarProps {
  documents: FormsResourceDocument[]
  onDocumentSelect: (doc: FormsResourceDocument) => void
  isCollapsed?: boolean
  onToggleCollapse?: () => void
}

const RECENTLY_VIEWED_KEY = 'forms_resources_recently_viewed'
const MAX_RECENT_ITEMS = 10

export default function QuickAccessSidebar({
  documents,
  onDocumentSelect,
  isCollapsed = false,
  onToggleCollapse,
}: QuickAccessSidebarProps) {
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>([])
  const [favorites, setFavorites] = useState<string[]>([])

  // Load recently viewed from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(RECENTLY_VIEWED_KEY)
    if (stored) {
      try {
        setRecentlyViewed(JSON.parse(stored))
      } catch (e) {
        console.error('Error parsing recently viewed:', e)
      }
    }
  }, [])

  // Get recently viewed documents
  const recentlyViewedDocs = useMemo(() => {
    return recentlyViewed
      .map(id => documents.find(doc => doc.id === id))
      .filter((doc): doc is FormsResourceDocument => doc !== undefined)
      .slice(0, MAX_RECENT_ITEMS)
  }, [recentlyViewed, documents])

  // Get recently uploaded documents (last 10, sorted by created_at)
  const recentlyUploadedDocs = useMemo(() => {
    return [...documents]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 10)
  }, [documents])

  // Get favorite documents
  const favoriteDocs = useMemo(() => {
    return favorites
      .map(id => documents.find(doc => doc.id === id))
      .filter((doc): doc is FormsResourceDocument => doc !== undefined)
  }, [favorites, documents])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const handleDocumentClick = (doc: FormsResourceDocument) => {
    // Track as recently viewed
    const newRecent = [doc.id, ...recentlyViewed.filter(id => id !== doc.id)].slice(0, MAX_RECENT_ITEMS)
    setRecentlyViewed(newRecent)
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(newRecent))

    onDocumentSelect(doc)
  }

  if (isCollapsed) {
    return (
      <div className="w-12 bg-gray-50 dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 flex flex-col items-center py-4">
        <button
          onClick={onToggleCollapse}
          className="p-2 hover:bg-gray-200 dark:hover:bg-gray-800 rounded"
          title="Expand quick access"
        >
          <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-400 rotate-180" />
        </button>
      </div>
    )
  }

  return (
    <div className="w-64 bg-gray-50 dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Quick Access</h3>
        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-800 rounded"
            title="Collapse quick access"
          >
            <ChevronRight className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-6">
        {/* Favorites Section - Placeholder for future feature */}
        <div>
          <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-2 mb-2 flex items-center gap-1">
            <Star className="w-3 h-3" />
            Favorites
          </h4>
          {favoriteDocs.length > 0 ? (
            <div className="space-y-1">
              {favoriteDocs.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => handleDocumentClick(doc)}
                  className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-left hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors group"
                >
                  <FileTypeIcon fileName={doc.original_file_name} className="w-4 h-4 flex-shrink-0" />
                  <span className="flex-1 truncate text-gray-700 dark:text-gray-300">{doc.title}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400 dark:text-gray-500 px-2">
              No favorites yet. Star documents to add them here.
            </p>
          )}
        </div>

        {/* Recently Viewed Section */}
        <div>
          <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-2 mb-2 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Recently Viewed
          </h4>
          {recentlyViewedDocs.length > 0 ? (
            <div className="space-y-1">
              {recentlyViewedDocs.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => handleDocumentClick(doc)}
                  className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-left hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors group"
                >
                  <FileTypeIcon fileName={doc.original_file_name} className="w-4 h-4 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-gray-700 dark:text-gray-300">{doc.title}</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                      {formatDate(doc.updated_at)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400 dark:text-gray-500 px-2">
              No recently viewed documents.
            </p>
          )}
        </div>

        {/* Recently Uploaded Section */}
        <div>
          <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-2 mb-2 flex items-center gap-1">
            <Upload className="w-3 h-3" />
            Recently Uploaded
          </h4>
          {recentlyUploadedDocs.length > 0 ? (
            <div className="space-y-1">
              {recentlyUploadedDocs.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => handleDocumentClick(doc)}
                  className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-left hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors group"
                >
                  <FileTypeIcon fileName={doc.original_file_name} className="w-4 h-4 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-gray-700 dark:text-gray-300">{doc.title}</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                      {formatDate(doc.created_at)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400 dark:text-gray-500 px-2">
              No documents uploaded yet.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}


