'use client'

import { useState } from 'react'
import { X, Filter } from 'lucide-react'

interface FilterOptions {
  status: string[]
  priority: string[]
  healthStatus: string[]
  projectType: string[]
  clientId: string[]
}

interface FilterModalProps {
  isOpen: boolean
  onClose: () => void
  filters: FilterOptions
  onApply: (filters: FilterOptions) => void
  onReset: () => void
}

const STATUS_OPTIONS = ['NOT_STARTED', 'IN_PROGRESS', 'BLOCKED', 'ON_HOLD', 'COMPLETED', 'CANCELLED']
const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
const HEALTH_OPTIONS = ['ON_TRACK', 'AT_RISK', 'OFF_TRACK', 'UNKNOWN']
const TYPE_OPTIONS = ['SOFTWARE_BUILDOUT', 'BSA_AML_AUDIT', 'POLICIES_PROCEDURE', 'MARKETING_BRANDING', 'TRAINING', 'CONFERENCE_EVENT', 'SPECIAL_PROJECTS', 'OTHER']

export default function FilterModal({ isOpen, onClose, filters, onApply, onReset }: FilterModalProps) {
  const [localFilters, setLocalFilters] = useState<FilterOptions>(filters)
  
  const toggleFilter = (category: keyof FilterOptions, value: string) => {
    setLocalFilters(prev => {
      const current = prev[category] || []
      const newFilters = current.includes(value)
        ? current.filter(v => v !== value)
        : [...current, value]
      return { ...prev, [category]: newFilters }
    })
  }
  
  const handleApply = () => {
    onApply(localFilters)
    onClose()
  }
  
  const handleReset = () => {
    const emptyFilters: FilterOptions = {
      status: [],
      priority: [],
      healthStatus: [],
      projectType: [],
      clientId: [],
    }
    setLocalFilters(emptyFilters)
    onReset()
    onClose()
  }
  
  const hasActiveFilters = Object.values(localFilters).some(arr => arr.length > 0)
  
  if (!isOpen) return null
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Filter Projects</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 space-y-6">
          {/* Status Filter */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Status</h3>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  type="button"
                  onClick={() => toggleFilter('status', status)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    localFilters.status.includes(status)
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {status.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>
          
          {/* Priority Filter */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Priority</h3>
            <div className="flex flex-wrap gap-2">
              {PRIORITY_OPTIONS.map(priority => (
                <button
                  key={priority}
                  type="button"
                  onClick={() => toggleFilter('priority', priority)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    localFilters.priority.includes(priority)
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {priority}
                </button>
              ))}
            </div>
          </div>
          
          {/* Health Status Filter */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Health Status</h3>
            <div className="flex flex-wrap gap-2">
              {HEALTH_OPTIONS.map(health => (
                <button
                  key={health}
                  type="button"
                  onClick={() => toggleFilter('healthStatus', health)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    localFilters.healthStatus.includes(health)
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {health.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>
          
          {/* Project Type Filter */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Project Type</h3>
            <div className="flex flex-wrap gap-2">
              {TYPE_OPTIONS.map(type => (
                <button
                  key={type}
                  type="button"
                  onClick={() => toggleFilter('projectType', type)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    localFilters.projectType.includes(type)
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {type.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>
        </div>
        
        <div className="sticky bottom-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-6 flex justify-between gap-3">
          <button
            onClick={handleReset}
            disabled={!hasActiveFilters}
            className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Reset
          </button>
          <div className="flex gap-3">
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
              Apply Filters
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}





