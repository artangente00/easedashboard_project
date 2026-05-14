'use client'

import { useState, useEffect } from 'react'
import { X, Search, Loader2, Link as LinkIcon, FileText, FolderKanban, ShoppingCart, DollarSign, Shield } from 'lucide-react'

interface LinkRecordModalProps {
  isOpen: boolean
  onClose: () => void
  onLink: (type: string, id: string, name: string) => void
}

type RecordType = 'task' | 'project' | 'service_order' | 'billing' | 'general_compliance'

interface RecordOption {
  id: string
  name: string
  type: RecordType
}

export default function LinkRecordModal({ isOpen, onClose, onLink }: LinkRecordModalProps) {
  const [selectedType, setSelectedType] = useState<RecordType | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [records, setRecords] = useState<RecordOption[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<RecordOption | null>(null)

  const recordTypes: { value: RecordType; label: string; icon: any }[] = [
    { value: 'task', label: 'Task', icon: FileText },
    { value: 'project', label: 'Project', icon: FolderKanban },
    { value: 'service_order', label: 'Service Order', icon: ShoppingCart },
    { value: 'billing', label: 'Billing', icon: DollarSign },
    { value: 'general_compliance', label: 'General Compliance', icon: Shield },
  ]

  useEffect(() => {
    if (isOpen) {
      // Reset state when modal opens
      setSelectedType(null)
      setSearchQuery('')
      setRecords([])
      setSelectedRecord(null)
    }
  }, [isOpen])

  useEffect(() => {
    if (selectedType && searchQuery.length >= 2) {
      searchRecords()
    } else {
      setRecords([])
    }
  }, [selectedType, searchQuery])

  const searchRecords = async () => {
    if (!selectedType) return

    setLoading(true)
    try {
      let results: RecordOption[] = []

      if (selectedType === 'task') {
        const response = await fetch(`/api/tasks?search=${encodeURIComponent(searchQuery)}&limit=20`)
        if (response.ok) {
          const data = await response.json()
          results = (data.tasks || data || []).map((task: any) => ({
            id: task.id,
            name: task.name || task.title || `Task ${task.id.substring(0, 8)}`,
            type: 'task' as RecordType,
          }))
        }
      } else if (selectedType === 'project') {
        const response = await fetch(`/api/projects?search=${encodeURIComponent(searchQuery)}&limit=20`)
        if (response.ok) {
          const data = await response.json()
          results = (data.projects || data || []).map((project: any) => ({
            id: project.id,
            name: project.name || `Project ${project.id.substring(0, 8)}`,
            type: 'project' as RecordType,
          }))
        }
      } else if (selectedType === 'service_order') {
        // Service orders are stored in servicesData - we'll need to search by name
        // For now, return empty - this would need a service orders API endpoint
        results = []
      } else if (selectedType === 'billing' || selectedType === 'general_compliance') {
        // These are special types that don't need a specific record ID
        // We can create a generic record
        results = [{
          id: selectedType,
          name: selectedType === 'billing' ? 'Billing Inquiry' : 'General Compliance',
          type: selectedType,
        }]
      }

      setRecords(results)
    } catch (error) {
      console.error('Error searching records:', error)
      setRecords([])
    } finally {
      setLoading(false)
    }
  }

  const handleLink = () => {
    if (selectedRecord) {
      onLink(selectedRecord.type, selectedRecord.id, selectedRecord.name)
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <LinkIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Link Related Record</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Step 1: Select Record Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Step 1: Select Record Type
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {recordTypes.map((type) => {
                const Icon = type.icon
                return (
                  <button
                    key={type.value}
                    onClick={() => {
                      setSelectedType(type.value)
                      setSearchQuery('')
                      setRecords([])
                      setSelectedRecord(null)
                    }}
                    className={`p-4 border-2 rounded-lg transition-all text-left ${
                      selectedType === type.value
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    <Icon className={`w-5 h-5 mb-2 ${
                      selectedType === type.value
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-gray-400'
                    }`} />
                    <div className="text-sm font-medium text-gray-900 dark:text-white">{type.label}</div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Step 2: Search and Select Record */}
          {selectedType && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                Step 2: {selectedType === 'billing' || selectedType === 'general_compliance' ? 'Confirm Selection' : 'Search and Select Record'}
              </label>
              
              {(selectedType === 'billing' || selectedType === 'general_compliance') ? (
                <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-900">
                  <div className="flex items-center gap-3">
                    <Shield className="w-5 h-5 text-gray-400" />
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">
                        {selectedType === 'billing' ? 'Billing Inquiry' : 'General Compliance'}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        Link this ticket to {selectedType === 'billing' ? 'billing' : 'general compliance'} category
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      const name = selectedType === 'billing' ? 'Billing Inquiry' : 'General Compliance'
                      setSelectedRecord({ id: selectedType, name, type: selectedType })
                    }}
                    className={`mt-3 w-full px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      selectedRecord?.id === selectedType
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                    }`}
                  >
                    {selectedRecord?.id === selectedType ? 'Selected' : 'Select'}
                  </button>
                </div>
              ) : (
                <>
                  <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={`Search ${selectedType}...`}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {loading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                      <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">Searching...</span>
                    </div>
                  ) : records.length > 0 ? (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {records.map((record) => (
                        <button
                          key={record.id}
                          onClick={() => setSelectedRecord(record)}
                          className={`w-full text-left p-3 border-2 rounded-lg transition-all ${
                            selectedRecord?.id === record.id
                              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                              : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                          }`}
                        >
                          <div className="font-medium text-gray-900 dark:text-white">{record.name}</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {record.type} • {record.id.substring(0, 8)}
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : searchQuery.length >= 2 ? (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                      No {selectedType}s found matching "{searchQuery}"
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                      Type at least 2 characters to search
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleLink}
            disabled={!selectedRecord}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <LinkIcon className="w-4 h-4" />
            Link Record
          </button>
        </div>
      </div>
    </div>
  )
}




