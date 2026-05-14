'use client'

import { useState, useMemo, useRef, useEffect } from 'react'
import { X, Search, Loader2, Plus, Check } from 'lucide-react'
import { api } from '@/lib/api-client'
import { toastSuccess, toastError } from '@/components/ui/Toast'

interface Client {
  id: string
  name: string
}

interface CreateSubscriptionModalProps {
  isOpen: boolean
  onClose: () => void
  onCreated: () => void
  clients: Client[]
}

const TIERS = [
  { value: 'launch', label: 'Launch', price: '$999/mo' },
  { value: 'grow', label: 'Grow', price: '$1,499/mo' },
  { value: 'scale', label: 'Scale', price: '$2,599/mo' },
  { value: 'thrive', label: 'Thrive', price: '$4,999/mo' },
  { value: 'enterprise', label: 'Enterprise', price: '$5,999/mo' },
  { value: 'enterprise_plus', label: 'Enterprise Plus', price: '$7,999/mo' },
]

export default function CreateSubscriptionModal({ isOpen, onClose, onCreated, clients }: CreateSubscriptionModalProps) {
  const [selectedClientId, setSelectedClientId] = useState('')
  const [selectedTier, setSelectedTier] = useState('')
  const [clientSearch, setClientSearch] = useState('')
  const [clientDropdownOpen, setClientDropdownOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) {
      setSelectedClientId('')
      setSelectedTier('')
      setClientSearch('')
      setClientDropdownOpen(false)
    }
  }, [isOpen])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setClientDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filteredClients = useMemo(() => {
    if (!clientSearch) return clients
    const q = clientSearch.toLowerCase()
    return clients.filter(c => c.name.toLowerCase().includes(q))
  }, [clients, clientSearch])

  const selectedClient = clients.find(c => c.id === selectedClientId)

  const handleSubmit = async () => {
    if (!selectedClientId || !selectedTier) return
    try {
      setSubmitting(true)
      await api.post(`/billing/subscribe/${selectedClientId}`, { tier: selectedTier })
      toastSuccess('Subscription created successfully')
      onCreated()
      onClose()
    } catch (err: any) {
      toastError(err.message || 'Failed to create subscription')
    } finally {
      setSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#035F9E' }}>
              <Plus className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">New Subscription</h2>
              <p className="text-sm text-gray-500">Create a subscription for a client</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Client Selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Client</label>
            <div ref={dropdownRef} className="relative">
              <div
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white cursor-pointer flex items-center justify-between focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500"
                onClick={() => setClientDropdownOpen(!clientDropdownOpen)}
              >
                <span className={selectedClient ? 'text-gray-900' : 'text-gray-400'}>
                  {selectedClient ? selectedClient.name : 'Select a client...'}
                </span>
                <Search className="w-4 h-4 text-gray-400" />
              </div>
              {clientDropdownOpen && (
                <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-hidden">
                  <div className="p-2 border-b border-gray-100">
                    <input
                      type="text"
                      placeholder="Search clients..."
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-md bg-white text-gray-900"
                      autoFocus
                    />
                  </div>
                  <div className="overflow-y-auto max-h-48">
                    {filteredClients.length === 0 ? (
                      <p className="px-3 py-2 text-sm text-gray-500">No clients found</p>
                    ) : (
                      filteredClients.map(c => (
                        <button
                          key={c.id}
                          onClick={() => {
                            setSelectedClientId(c.id)
                            setClientDropdownOpen(false)
                            setClientSearch('')
                          }}
                          className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-50 transition-colors flex items-center justify-between ${
                            selectedClientId === c.id ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                          }`}
                        >
                          {c.name}
                          {selectedClientId === c.id && <Check className="w-4 h-4" />}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Tier Selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Plan Tier</label>
            <div className="grid grid-cols-2 gap-3">
              {TIERS.map(tier => (
                <button
                  key={tier.value}
                  onClick={() => setSelectedTier(tier.value)}
                  className={`p-4 rounded-lg border-2 text-left transition-all ${
                    selectedTier === tier.value
                      ? 'border-[#035F9E] bg-blue-50 ring-1 ring-[#035F9E]'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <span className={`text-sm font-semibold ${selectedTier === tier.value ? 'text-[#035F9E]' : 'text-gray-900'}`}>
                    {tier.label}
                  </span>
                  <span className={`block text-sm mt-0.5 ${selectedTier === tier.value ? 'text-[#035F9E]' : 'text-gray-500'}`}>
                    {tier.price}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!selectedClientId || !selectedTier || submitting}
            className="px-4 py-2 text-sm font-medium text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors hover:opacity-90"
            style={{ backgroundColor: '#035F9E' }}
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating...
              </span>
            ) : (
              'Create Subscription'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
