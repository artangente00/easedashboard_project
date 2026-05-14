'use client'

import { useState, useEffect } from 'react'
import { useClients } from '@/context/ClientContext'
import { Check, ChevronDown, Search, X } from 'lucide-react'

interface Client {
  id: string
  name: string
  nmlsId?: string
}

interface ClientDropdownProps {
  value?: string
  onChange: (clientId: string | null, clientName: string | null) => void
  allowInternal?: boolean
  onInternalToggle?: (isInternal: boolean) => void
  isInternal?: boolean
  disabled?: boolean
}

export default function ClientDropdown({
  value,
  onChange,
  allowInternal = true,
  onInternalToggle,
  isInternal = false,
  disabled = false,
}: ClientDropdownProps) {
  const { clients } = useClients()
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  
  const selectedClient = clients.find(c => c.id === value)
  
  const filteredClients = clients.filter(client =>
    client.name?.toLowerCase().includes(search.toLowerCase()) ||
    client.nmlsId?.toLowerCase().includes(search.toLowerCase())
  )
  
  const handleSelect = (client: Client | null) => {
    if (client) {
      onChange(client.id, client.name || null)
    } else {
      onChange(null, null)
    }
    setIsOpen(false)
    setSearch('')
  }
  
  return (
    <div className="relative">
      <div className="flex gap-2">
        {allowInternal && (
          <label className={`flex items-center gap-2 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700'}`}>
            <input
              type="checkbox"
              checked={isInternal}
              onChange={(e) => !disabled && onInternalToggle?.(e.target.checked)}
              disabled={disabled}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">Internal</span>
          </label>
        )}
        
        <div className="flex-1 relative">
          <button
            type="button"
            onClick={() => !disabled && setIsOpen(!isOpen)}
            disabled={disabled}
            className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-left flex items-center justify-between ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50 dark:hover:bg-gray-600'}`}
          >
            <span className={selectedClient || isInternal ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}>
              {isInternal ? 'Internal Project' : selectedClient?.name || 'Select client...'}
            </span>
            <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'transform rotate-180' : ''}`} />
          </button>
          
          {isOpen && !isInternal && (
            <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 max-h-60 overflow-hidden">
              <div className="p-2 border-b border-gray-200 dark:border-gray-700">
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search clients..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-8 pr-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-white"
                    autoFocus
                  />
                </div>
              </div>
              
              <div className="overflow-y-auto max-h-48">
                <button
                  type="button"
                  onClick={() => handleSelect(null)}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <span className="text-gray-500 dark:text-gray-400">No client</span>
                </button>
                
                {filteredClients.length === 0 ? (
                  <div className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400 text-center">
                    No clients found
                  </div>
                ) : (
                  filteredClients.map((client) => (
                    <button
                      key={client.id}
                      type="button"
                      onClick={() => handleSelect(client)}
                      className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-between ${
                        value === client.id ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                      }`}
                    >
                      <div>
                        <div className="text-gray-900 dark:text-white font-medium">{client.name}</div>
                        {client.nmlsId && (
                          <div className="text-xs text-gray-500 dark:text-gray-400">NMLS: {client.nmlsId}</div>
                        )}
                      </div>
                      {value === client.id && (
                        <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  )
}





