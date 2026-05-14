'use client'

import { useState } from 'react'
import { X, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'

interface SortOption {
  field: string
  direction: 'asc' | 'desc'
}

interface SortModalProps {
  isOpen: boolean
  onClose: () => void
  sortBy: SortOption
  onApply: (sort: SortOption) => void
}

const SORT_OPTIONS = [
  { field: 'updatedAt', label: 'Last Updated' },
  { field: 'createdAt', label: 'Date Created' },
  { field: 'name', label: 'Project Name' },
  { field: 'dueDate', label: 'Due Date' },
  { field: 'priority', label: 'Priority' },
  { field: 'status', label: 'Status' },
  { field: 'healthStatus', label: 'Health Status' },
  { field: 'progressPercent', label: 'Progress' },
]

export default function SortModal({ isOpen, onClose, sortBy, onApply }: SortModalProps) {
  const [localSort, setLocalSort] = useState<SortOption>(sortBy)
  
  const handleApply = () => {
    onApply(localSort)
    onClose()
  }
  
  if (!isOpen) return null
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Sort Projects</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 space-y-4">
          {SORT_OPTIONS.map(option => (
            <button
              key={option.field}
              type="button"
              onClick={() => {
                if (localSort.field === option.field) {
                  setLocalSort({
                    field: option.field,
                    direction: localSort.direction === 'asc' ? 'desc' : 'asc',
                  })
                } else {
                  setLocalSort({ field: option.field, direction: 'asc' })
                }
              }}
              className={`w-full px-4 py-3 rounded-lg border-2 transition-colors flex items-center justify-between ${
                localSort.field === option.field
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              <span className="text-gray-900 dark:text-white font-medium">{option.label}</span>
              {localSort.field === option.field && (
                <div className="flex items-center gap-2">
                  {localSort.direction === 'asc' ? (
                    <ArrowUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  ) : (
                    <ArrowDown className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  )}
                  <span className="text-sm text-blue-600 dark:text-blue-400">
                    {localSort.direction === 'asc' ? 'Ascending' : 'Descending'}
                  </span>
                </div>
              )}
            </button>
          ))}
        </div>
        
        <div className="border-t border-gray-200 dark:border-gray-700 p-6 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
          >
            Apply Sort
          </button>
        </div>
      </div>
    </div>
  )
}





