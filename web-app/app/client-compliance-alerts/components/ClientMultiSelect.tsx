'use client'

import { useState, useRef, useEffect } from 'react'
import { X, ChevronDown, Search, Check } from 'lucide-react'

interface Client {
  id: string
  name: string
  nmlsId?: string | null
  status?: string
}

interface ClientMultiSelectProps {
  selectedClientIds: string[]
  onChange: (clientIds: string[]) => void
  placeholder?: string
  label?: string
  required?: boolean
}

export default function ClientMultiSelect({
  selectedClientIds,
  onChange,
  placeholder = 'Search and select clients...',
  label,
  required = false,
}: ClientMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Fetch clients on mount and when dropdown opens
  useEffect(() => {
    if (isOpen && clients.length === 0) {
      fetchClients()
    }
  }, [isOpen])

  const fetchClients = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/clients')
      if (!response.ok) {
        throw new Error('Failed to fetch clients')
      }
      const data = await response.json()
      setClients(data || [])
    } catch (err) {
      console.error('Error fetching clients:', err)
      setError('Failed to load clients')
    } finally {
      setLoading(false)
    }
  }

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        setSearchQuery('')
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Filter clients based on search query
  const filteredClients = clients.filter(client => {
    if (!searchQuery) return true
    
    const query = searchQuery.toLowerCase()
    const nameMatch = client.name?.toLowerCase().includes(query)
    const nmlsMatch = client.nmlsId?.toLowerCase().includes(query)
    
    return (nameMatch || nmlsMatch) && !selectedClientIds.includes(client.id)
  })

  const selectedClients = clients.filter(c => selectedClientIds.includes(c.id))

  const handleToggle = (clientId: string) => {
    if (selectedClientIds.includes(clientId)) {
      onChange(selectedClientIds.filter(id => id !== clientId))
    } else {
      onChange([...selectedClientIds, clientId])
    }
    setSearchQuery('') // Clear search after selection
  }

  const handleRemove = (clientId: string) => {
    onChange(selectedClientIds.filter(id => id !== clientId))
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      {/* Selected Clients Display */}
      {selectedClients.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {selectedClients.map((client) => (
            <span
              key={client.id}
              className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 rounded-md text-sm"
            >
              {client.name}
              {client.nmlsId && (
                <span className="text-xs text-blue-600 dark:text-blue-400">
                  (NMLS: {client.nmlsId})
                </span>
              )}
              <button
                type="button"
                onClick={() => handleRemove(client.id)}
                className="ml-1 hover:text-blue-900 dark:hover:text-blue-100"
                aria-label={`Remove ${client.name}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Dropdown Trigger */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm border rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            selectedClients.length > 0 ? 'pl-2' : ''
          }`}
        >
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <span className={selectedClients.length > 0 ? 'text-gray-500 dark:text-gray-400' : 'text-gray-500 dark:text-gray-400'}>
              {selectedClients.length > 0 
                ? `${selectedClients.length} client${selectedClients.length > 1 ? 's' : ''} selected`
                : placeholder
              }
            </span>
          </div>
          <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'transform rotate-180' : ''}`} />
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-hidden">
            {/* Search Input */}
            <div className="p-2 border-b border-gray-200 dark:border-gray-700">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name or NMLS ID..."
                  className="w-full pl-8 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  autoFocus
                />
              </div>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="p-4 text-center text-sm text-gray-500 dark:text-gray-400">
                Loading clients...
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="p-4 text-center text-sm text-red-600 dark:text-red-400">
                {error}
              </div>
            )}

            {/* Client List */}
            {!loading && !error && (
              <div className="overflow-y-auto max-h-48">
                {filteredClients.length === 0 ? (
                  <div className="p-4 text-center text-sm text-gray-500 dark:text-gray-400">
                    {searchQuery ? 'No clients found matching your search' : 'No clients available'}
                  </div>
                ) : (
                  filteredClients.map((client) => (
                    <button
                      key={client.id}
                      type="button"
                      onClick={() => handleToggle(client.id)}
                      className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-between"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="text-gray-900 dark:text-white font-medium truncate">
                          {client.name}
                        </div>
                        {client.nmlsId && (
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            NMLS: {client.nmlsId}
                          </div>
                        )}
                        {client.status && (
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            Status: {client.status}
                          </div>
                        )}
                      </div>
                      {selectedClientIds.includes(client.id) && (
                        <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 ml-2" />
                      )}
                    </button>
                  ))
                )}
              </div>
            )}

            {/* Selected Count */}
            {selectedClients.length > 0 && (
              <div className="p-2 border-t border-gray-200 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400 text-center">
                {selectedClients.length} client{selectedClients.length > 1 ? 's' : ''} selected
              </div>
            )}
          </div>
        )}
      </div>

      {/* Click outside overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => {
            setIsOpen(false)
            setSearchQuery('')
          }}
        />
      )}
    </div>
  )
}



