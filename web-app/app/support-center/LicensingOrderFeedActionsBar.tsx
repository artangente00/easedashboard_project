'use client'

import { FileText, Mail, Search, MessageSquare } from 'lucide-react'

type FilterType = 'all' | 'emails' | 'internal_notes' | 'comments' | 'call_log'

interface LicensingOrderFeedActionsBarProps {
  onPost?: () => void
  onEmail?: () => void
  onComment?: () => void
  onSearchChange?: (query: string) => void
  searchQuery?: string
  onSortChange?: (sort: string) => void
  onFilterByAction?: (filterType: FilterType) => void
}

export default function LicensingOrderFeedActionsBar({
  onPost,
  onEmail,
  onComment,
  onSearchChange,
  searchQuery = '',
  onSortChange,
  onFilterByAction
}: LicensingOrderFeedActionsBarProps) {
  return (
    <div className="mb-4 flex items-center gap-2 border-b border-gray-200 dark:border-gray-700 pb-4">
      {/* Action Buttons */}
      <button
        onClick={() => {
          onFilterByAction?.('internal_notes')
          onPost?.()
        }}
        className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded border border-gray-300 dark:border-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
        aria-label="Post internal note"
      >
        <FileText className="w-4 h-4 inline mr-2" />
        Post
      </button>
      <button
        onClick={() => {
          onFilterByAction?.('comments')
          onComment?.()
        }}
        className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded border border-gray-300 dark:border-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
        aria-label="Add comment"
      >
        <MessageSquare className="w-4 h-4 inline mr-2" />
        Comment
      </button>
      <button
        onClick={() => {
          onFilterByAction?.('emails')
          onEmail?.()
        }}
        className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded border border-gray-300 dark:border-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
        aria-label="Send email"
      >
        <Mail className="w-4 h-4 inline mr-2" />
        Email
      </button>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Search and Sort */}
      <div className="flex items-center gap-2">
        <select
          className="text-xs border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label="Sort activity feed"
          onChange={(e) => onSortChange?.(e.target.value)}
        >
          <option>Most Recent Activity</option>
          <option>Oldest First</option>
          <option>By Type</option>
        </select>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search this feed"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            className="text-xs border border-gray-300 dark:border-gray-600 rounded pl-8 pr-2 py-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-40"
            aria-label="Search activity feed"
          />
        </div>
      </div>
    </div>
  )
}

