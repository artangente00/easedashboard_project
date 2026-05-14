'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Search, X } from 'lucide-react'
import { FormsResourceDocument } from '@/lib/types/forms-resources'

const FILE_TYPE_PILLS = [
  { label: 'All', value: 'all' },
  { label: 'PDF', value: 'pdf' },
  { label: 'Word', value: 'word' },
  { label: 'Excel', value: 'excel' },
  { label: 'PowerPoint', value: 'ppt' },
]

interface EnhancedSearchBarProps {
  searchQuery: string
  onSearchChange: (query: string) => void
  searchScope: 'current' | 'all'
  onSearchScopeChange: (scope: 'current' | 'all') => void
  documents: FormsResourceDocument[]
  onDocumentSelect?: (document: FormsResourceDocument) => void
  placeholder?: string
  fileTypeFilter?: string
  onFileTypeChange?: (type: string) => void
}

export default function EnhancedSearchBar({
  searchQuery,
  onSearchChange,
  searchScope,
  onSearchScopeChange,
  documents,
  onDocumentSelect,
  placeholder = 'Search documents...',
  fileTypeFilter = 'all',
  onFileTypeChange,
}: EnhancedSearchBarProps) {
  const [localQuery, setLocalQuery] = useState(searchQuery)
  const [showResults, setShowResults] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      onSearchChange(localQuery)
    }, 300)
    return () => clearTimeout(timer)
  }, [localQuery, onSearchChange])

  // Sync with external searchQuery
  useEffect(() => {
    setLocalQuery(searchQuery)
  }, [searchQuery])

  // Filter documents for instant results
  const filteredResults = React.useMemo(() => {
    if (!localQuery.trim()) return []
    const query = localQuery.toLowerCase()
    return documents
      .filter((doc) => {
        const titleMatch = doc.title?.toLowerCase().includes(query)
        const descMatch = doc.description?.toLowerCase().includes(query)
        const tagMatch = [
          ...(doc.topic_tags || []),
          ...(doc.state_tags || []),
          ...(doc.internal_document_tags || []),
        ].some((tag) => tag.toLowerCase().includes(query))
        return titleMatch || descMatch || tagMatch
      })
      .slice(0, 5)
  }, [localQuery, documents])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && e.target !== searchInputRef.current) {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
      if (showResults && filteredResults.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault()
          setHighlightedIndex((prev) => (prev < filteredResults.length - 1 ? prev + 1 : prev))
        } else if (e.key === 'ArrowUp') {
          e.preventDefault()
          setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1))
        } else if (e.key === 'Enter' && highlightedIndex >= 0) {
          e.preventDefault()
          const selectedDoc = filteredResults[highlightedIndex]
          if (selectedDoc && onDocumentSelect) {
            onDocumentSelect(selectedDoc)
            setShowResults(false)
            searchInputRef.current?.blur()
          }
        } else if (e.key === 'Escape') {
          setShowResults(false)
          searchInputRef.current?.blur()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showResults, filteredResults, highlightedIndex, onDocumentSelect])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setLocalQuery(value)
    setShowResults(value.trim().length > 0)
    setHighlightedIndex(-1)
  }

  const handleClear = () => {
    setLocalQuery('')
    onSearchChange('')
    setShowResults(false)
    searchInputRef.current?.focus()
  }

  const handleDocumentClick = (doc: FormsResourceDocument) => {
    if (onDocumentSelect) onDocumentSelect(doc)
    setShowResults(false)
    searchInputRef.current?.blur()
  }

  const highlightText = (text: string, query: string) => {
    if (!query.trim()) return text
    const parts = text.split(new RegExp(`(${query})`, 'gi'))
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <mark key={i} style={{ background: '#FEF08A', borderRadius: 2 }}>
          {part}
        </mark>
      ) : (
        part
      )
    )
  }

  return (
    <div className="flex-1">
      {/* Search input */}
      <div className="relative">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ width: 16, height: 16, color: '#9CA3AF' }}
        />
        <input
          ref={searchInputRef}
          type="text"
          value={localQuery}
          onChange={handleInputChange}
          onFocus={() => setShowResults(localQuery.trim().length > 0 && filteredResults.length > 0)}
          onBlur={() => setTimeout(() => setShowResults(false), 200)}
          placeholder={placeholder}
          className="w-full focus:outline-none focus:ring-1 focus:ring-[#035F9E] focus:border-[#035F9E]"
          style={{
            height: 34,
            paddingLeft: 34,
            paddingRight: localQuery ? 32 : 12,
            border: '1px solid #E5E7EB',
            borderRadius: 6,
            fontSize: 13,
            color: '#111827',
            background: 'white',
          }}
        />
        {localQuery && (
          <button
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-[#F3F4F6]"
            title="Clear search"
          >
            <X style={{ width: 14, height: 14, color: '#9CA3AF' }} />
          </button>
        )}

        {/* Instant results dropdown */}
        {showResults && filteredResults.length > 0 && (
          <div
            ref={resultsRef}
            className="absolute z-50 w-full mt-1 overflow-y-auto"
            style={{
              background: 'white',
              border: '1px solid #E5E7EB',
              borderRadius: 6,
              boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              maxHeight: 280,
            }}
          >
            {filteredResults.map((doc, index) => (
              <button
                key={doc.id}
                onClick={() => handleDocumentClick(doc)}
                className="w-full text-left px-4 py-2.5 hover:bg-[#F9FAFB] transition-colors"
                style={{
                  borderBottom: index !== filteredResults.length - 1 ? '1px solid #F3F4F6' : undefined,
                  background: index === highlightedIndex ? '#F9FAFB' : undefined,
                }}
              >
                <p style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>
                  {highlightText(doc.title, localQuery)}
                </p>
                {doc.original_file_name && (
                  <p style={{ fontSize: 11, color: '#9CA3AF', marginTop: 1 }}>{doc.original_file_name}</p>
                )}
              </button>
            ))}
          </div>
        )}

        {showResults && filteredResults.length === 0 && localQuery.trim() && (
          <div
            className="absolute z-50 w-full mt-1 px-4 py-3 text-center"
            style={{
              background: 'white',
              border: '1px solid #E5E7EB',
              borderRadius: 6,
              fontSize: 13,
              color: '#6B7280',
            }}
          >
            No documents match your search
          </div>
        )}
      </div>

      {/* File type filter pills */}
      {onFileTypeChange && (
        <div className="flex items-center gap-1.5 mt-2 flex-wrap">
          {FILE_TYPE_PILLS.map((pill) => {
            const isActive = fileTypeFilter === pill.value
            return (
              <button
                key={pill.value}
                onClick={() => onFileTypeChange(pill.value)}
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  padding: '2px 10px',
                  borderRadius: 20,
                  border: isActive ? '1px solid #BFDBFE' : '1px solid #E5E7EB',
                  background: isActive ? '#EFF6FF' : 'white',
                  color: isActive ? '#035F9E' : '#6B7280',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                {pill.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
