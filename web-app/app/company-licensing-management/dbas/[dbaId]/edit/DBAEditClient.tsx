'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ArrowLeft, Save, X } from 'lucide-react'

const US_STATES = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'DC', name: 'District of Columbia' },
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
]

interface DBAFormData {
  dbaName: string
  selectedState: string
  registrationNumber: string
  effectiveDate: string
  expirationDate: string
  assignedTo: string
  notes: string
}

interface User {
  id: string
  username: string
  email: string
  first_name?: string
  last_name?: string
}

export default function DBAEditClient() {
  const router = useRouter()
  const params = useParams()
  const dbaId = params.dbaId as string

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dbaData, setDbaData] = useState<any>(null)
  const [clients, setClients] = useState<Array<{ id: string; name: string }>>([])
  const [users, setUsers] = useState<User[]>([])
  const [formData, setFormData] = useState<DBAFormData>({
    dbaName: '',
    selectedState: '',
    registrationNumber: '',
    effectiveDate: '',
    expirationDate: '',
    assignedTo: '',
    notes: '',
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch all DBAs to find the one we're editing
        const dbasResponse = await fetch('/api/dbas/all')
        if (dbasResponse.ok) {
          const dbas = await dbasResponse.json()
          // Find the DBA by dbaId (original ID, not the transformed ID)
          const dba = dbas.find((d: any) => {
            const originalId = d.dbaId || d.id.split('-')[0]
            return originalId === dbaId
          })

          if (dba) {
            setDbaData(dba)
            // Parse dates from display format (MM/DD/YYYY) to input format (YYYY-MM-DD)
            let effectiveDate = ''
            let expirationDate = ''
            
            if (dba.effectiveDate && dba.effectiveDate !== '-') {
              try {
                // Try parsing MM/DD/YYYY format
                const parts = dba.effectiveDate.split('/')
                if (parts.length === 3) {
                  const date = new Date(parseInt(parts[2] ?? '0'), parseInt(parts[0] ?? '0') - 1, parseInt(parts[1] ?? '0'))
                  effectiveDate = date.toISOString().split('T')[0] ?? ''
                } else {
                  // Try parsing as ISO string
                  effectiveDate = new Date(dba.effectiveDate).toISOString().split('T')[0] ?? ''
                }
              } catch (e) {
                console.error('Error parsing effective date:', e)
              }
            }

            if (dba.expirationDate && dba.expirationDate !== '-') {
              try {
                // Try parsing MM/DD/YYYY format
                const parts = dba.expirationDate.split('/')
                if (parts.length === 3) {
                  const date = new Date(parseInt(parts[2] ?? '0'), parseInt(parts[0] ?? '0') - 1, parseInt(parts[1] ?? '0'))
                  expirationDate = date.toISOString().split('T')[0] ?? ''
                } else {
                  // Try parsing as ISO string
                  expirationDate = new Date(dba.expirationDate).toISOString().split('T')[0] ?? ''
                }
              } catch (e) {
                console.error('Error parsing expiration date:', e)
              }
            }

            setFormData({
              dbaName: dba.dba || '',
              selectedState: dba.jurisdiction !== '-' ? dba.jurisdiction : '',
              registrationNumber: dba.idNumber !== '-' ? dba.idNumber : '',
              effectiveDate,
              expirationDate,
              assignedTo: dba.assignedTo !== '-' ? dba.assignedTo : '',
              notes: dba.notes || '',
            })
          }
        }

        // Fetch clients for display
        const clientsResponse = await fetch('/api/clients')
        if (clientsResponse.ok) {
          const clientsData = await clientsResponse.json()
          setClients(clientsData || [])
        }

        // Fetch users for assigned to field
        const usersResponse = await fetch('/api/users')
        if (usersResponse.ok) {
          const usersData = await usersResponse.json()
          setUsers(usersData || [])
        }
      } catch (error) {
        console.error('Error fetching DBA data:', error)
      } finally {
        setLoading(false)
      }
    }

    if (dbaId) {
      fetchData()
    }
  }, [dbaId])

  const handleSave = async () => {
    if (!formData.dbaName || !formData.selectedState) {
      alert('Please fill in all required fields (DBA Name and State)')
      return
    }

    try {
      setSaving(true)
      const response = await fetch(`/api/dbas/${dbaId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dbaName: formData.dbaName,
          stateJurisdictions: [formData.selectedState], // API expects array, but we only allow one state
          registrationNumber: formData.registrationNumber || null,
          effectiveDate: formData.effectiveDate || null,
          expirationDate: formData.expirationDate || null,
          assignedTo: formData.assignedTo || null,
          notes: formData.notes || null,
        }),
      })

      if (response.ok) {
        alert('DBA updated successfully')
        router.push('/company-licensing-management')
      } else {
        const errorData = await response.json()
        alert(`Failed to update DBA: ${errorData.error || 'Unknown error'}`)
      }
    } catch (error: any) {
      console.error('Error updating DBA:', error)
      alert(`Failed to update DBA: ${error.message || 'Unknown error'}`)
    } finally {
      setSaving(false)
    }
  }


  if (loading) {
    return (
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-8 py-8">
          <div className="flex items-center justify-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="ml-3 text-sm text-gray-500 dark:text-gray-400">Loading DBA details...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!dbaData) {
    return (
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-8 py-8">
          <div className="text-center py-12">
            <p className="text-gray-500 dark:text-gray-400">DBA not found.</p>
            <button
              onClick={() => router.push('/company-licensing-management')}
              className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
            >
              Back to Company Licensing Management
            </button>
          </div>
        </div>
      </div>
    )
  }

  const client = clients.find(c => c.id === dbaData.clientId)

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => router.push('/company-licensing-management')}
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Company Licensing Management
          </button>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Edit DBA</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Update the DBA registration information for {client?.name || 'Unknown Client'}
          </p>
        </div>

        {/* Form */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="p-6 space-y-6">
            {/* Client (Read-only) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Client
              </label>
              <input
                type="text"
                value={client?.name || 'Unknown Client'}
                disabled
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed"
              />
            </div>

            {/* DBA Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                DBA Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.dbaName}
                onChange={(e) => setFormData({ ...formData, dbaName: e.target.value })}
                placeholder="Enter DBA name..."
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* State Jurisdictions - Single Select Dropdown */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                State Jurisdictions <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.selectedState}
                onChange={(e) => setFormData({ ...formData, selectedState: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select a state...</option>
                {US_STATES.map((state) => (
                  <option key={state.code} value={state.code}>
                    {state.code} - {state.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Registration Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Registration Number
              </label>
              <input
                type="text"
                value={formData.registrationNumber}
                onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                placeholder="Enter registration number..."
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Assigned To */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Assigned To
              </label>
              <select
                value={formData.assignedTo}
                onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select a user...</option>
                {users.map((user) => {
                  const userName = user.first_name && user.last_name
                    ? `${user.first_name} ${user.last_name}`
                    : user.username || user.email
                  return (
                    <option key={user.id} value={user.id}>
                      {userName} {user.email ? `(${user.email})` : ''}
                    </option>
                  )
                })}
              </select>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Effective Date
                </label>
                <input
                  type="date"
                  value={formData.effectiveDate}
                  onChange={(e) => setFormData({ ...formData, effectiveDate: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Expiration Date
                </label>
                <input
                  type="date"
                  value={formData.expirationDate}
                  onChange={(e) => setFormData({ ...formData, expirationDate: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={4}
                placeholder="Add any additional notes..."
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-gray-200 dark:border-gray-700 p-6">
            <button
              type="button"
              onClick={() => router.push('/company-licensing-management')}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {saving && (
                <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              )}
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
