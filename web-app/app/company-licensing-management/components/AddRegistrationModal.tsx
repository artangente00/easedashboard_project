'use client'

import { useState, useEffect, useRef } from 'react'
import { X, ChevronDown, Info, Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface Client {
  id: string
  name: string
  nmlsId?: string | null
}

interface AddRegistrationModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

const US_STATES = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' },
  { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' },
  { code: 'DC', name: 'District of Columbia' },
]

const TERM_OF_EXISTENCE_OPTIONS = [
  'Perpetual',
  'Limited',
  'Other',
]

export default function AddRegistrationModal({ isOpen, onClose, onSuccess }: AddRegistrationModalProps) {
  const router = useRouter()
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)
  
  // Dropdown states
  const [companyDropdownOpen, setCompanyDropdownOpen] = useState(false)
  const [jurisdictionDropdownOpen, setJurisdictionDropdownOpen] = useState(false)
  const [companySearch, setCompanySearch] = useState('')
  const [jurisdictionSearch, setJurisdictionSearch] = useState('')
  
  const companyDropdownRef = useRef<HTMLDivElement>(null)
  const jurisdictionDropdownRef = useRef<HTMLDivElement>(null)

  const [formData, setFormData] = useState({
    companyId: '',
    companyName: '',
    jurisdiction: '',
    registrationNumber: '',
    effectiveDate: '',
    termOfExistence: 'Perpetual',
  })

  // Fetch clients
  useEffect(() => {
    if (isOpen && clients.length === 0) {
      fetchClients()
    }
  }, [isOpen])

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (companyDropdownRef.current && !companyDropdownRef.current.contains(event.target as Node)) {
        setCompanyDropdownOpen(false)
      }
      if (jurisdictionDropdownRef.current && !jurisdictionDropdownRef.current.contains(event.target as Node)) {
        setJurisdictionDropdownOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const fetchClients = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/clients')
      if (response.ok) {
        const data = await response.json()
        setClients(data || [])
      }
    } catch (error) {
      console.error('Error fetching clients:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredClients = clients.filter(client => {
    if (!companySearch) return true
    const query = companySearch.toLowerCase()
    return (
      client.name?.toLowerCase().includes(query) ||
      client.nmlsId?.toLowerCase().includes(query)
    )
  })

  const filteredJurisdictions = US_STATES.filter(state => {
    if (!jurisdictionSearch) return true
    const query = jurisdictionSearch.toLowerCase()
    return (
      state.name.toLowerCase().includes(query) ||
      state.code.toLowerCase().includes(query)
    )
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.companyId || !formData.jurisdiction) {
      return
    }

    setSaving(true)
    try {
      // TODO: Create API endpoint for adding registration
      // For now, we'll just log and close
      console.log('Form data:', formData)
      
      // Reset form
      setFormData({
        companyId: '',
        companyName: '',
        jurisdiction: '',
        registrationNumber: '',
        effectiveDate: '',
        termOfExistence: 'Perpetual',
      })
      setCompanySearch('')
      setJurisdictionSearch('')
      setShowAdvanced(false)
      
      if (onSuccess) {
        onSuccess()
      }
      onClose()
    } catch (error) {
      console.error('Error submitting registration:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleAddCompany = () => {
    // Navigate to add client page or open add client modal
    router.push('/clients?action=add')
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="mb-2">
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
              Company Licensing Management &gt; Add Registration
            </div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Add Registration
            </h2>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Company */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1">
              <span>*Company</span>
              <Info className="w-4 h-4 text-gray-400" />
            </label>
            <div className="relative" ref={companyDropdownRef}>
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={companySearch || formData.companyName}
                    onChange={(e) => {
                      setCompanySearch(e.target.value)
                      setCompanyDropdownOpen(true)
                    }}
                    onFocus={() => setCompanyDropdownOpen(true)}
                    placeholder="Search company name"
                    className="w-full px-4 py-2 pr-8 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                  <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
                  
                  {companyDropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                      {loading ? (
                        <div className="p-4 text-sm text-gray-500 dark:text-gray-400">Loading...</div>
                      ) : filteredClients.length === 0 ? (
                        <div className="p-4 text-sm text-gray-500 dark:text-gray-400">No companies found</div>
                      ) : (
                        filteredClients.map((client) => (
                          <button
                            key={client.id}
                            type="button"
                            onClick={() => {
                              setFormData({
                                ...formData,
                                companyId: client.id,
                                companyName: client.name || '',
                              })
                              setCompanySearch('')
                              setCompanyDropdownOpen(false)
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-white"
                          >
                            {client.name} {client.nmlsId && `(NMLS: ${client.nmlsId})`}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleAddCompany}
                  className="px-4 py-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-medium whitespace-nowrap"
                >
                  + Add Company
                </button>
              </div>
            </div>
          </div>

          {/* Jurisdiction */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1">
              <span>*Jurisdiction</span>
              <Info className="w-4 h-4 text-gray-400" />
            </label>
            <div className="relative" ref={jurisdictionDropdownRef}>
              <input
                type="text"
                value={jurisdictionSearch || formData.jurisdiction}
                onChange={(e) => {
                  setJurisdictionSearch(e.target.value)
                  setJurisdictionDropdownOpen(true)
                }}
                onFocus={() => setJurisdictionDropdownOpen(true)}
                placeholder="Search for Jurisdiction"
                className="w-full px-4 py-2 pr-8 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
              
              {jurisdictionDropdownOpen && (
                <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {filteredJurisdictions.length === 0 ? (
                    <div className="p-4 text-sm text-gray-500 dark:text-gray-400">No jurisdictions found</div>
                  ) : (
                    filteredJurisdictions.map((state) => (
                      <button
                        key={state.code}
                        type="button"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            jurisdiction: state.code,
                          })
                          setJurisdictionSearch('')
                          setJurisdictionDropdownOpen(false)
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-white"
                      >
                        {state.name} ({state.code})
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Registration Number */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1">
              <span>Registration Number</span>
              <Info className="w-4 h-4 text-gray-400" />
            </label>
            <input
              type="text"
              value={formData.registrationNumber}
              onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Please enter leading 0's, if any (e.g. 008123)
            </p>
          </div>

          {/* Effective Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1">
              <span>Effective Date</span>
              <Info className="w-4 h-4 text-gray-400" />
            </label>
            <input
              type="text"
              value={formData.effectiveDate}
              onChange={(e) => setFormData({ ...formData, effectiveDate: e.target.value })}
              placeholder="MM/DD/YYYY"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Term of Existence */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1">
              <span>Term of Existence</span>
              <Info className="w-4 h-4 text-gray-400" />
            </label>
            <div className="relative">
              <select
                value={formData.termOfExistence}
                onChange={(e) => setFormData({ ...formData, termOfExistence: e.target.value })}
                className="w-full px-4 py-2 pr-8 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
              >
                {TERM_OF_EXISTENCE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            </div>
          </div>

          {/* Advanced Details */}
          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-medium"
            >
              Advanced Details
              <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? 'transform rotate-180' : ''}`} />
            </button>
            {showAdvanced && (
              <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Advanced details section - to be implemented
                </p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Submitting...' : 'Submit'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
