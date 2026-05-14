'use client'

import React, { useState, useEffect } from 'react'
import { ArrowLeft, Edit, Save, X, Upload, FileText, Calendar, AlertCircle, CheckCircle, Clock, Plus, Trash2 } from 'lucide-react'

interface VendorProfileViewProps {
  clientId: string
  vendorId: string
  onBack: () => void
}

interface Vendor {
  id: string
  name: string
  category: string
  riskTier: string
  status: string
  description: string | null
  accessPII: boolean
  systemAccess: string[]
  ownerId: string | null
  ownerName: string | null
  nextReviewDate: string | null
  notes: string | null
  contracts: VendorContract[]
  dueDiligence: VendorDueDiligence[]
  monitoringItems: VendorMonitoring[]
  offboarding: VendorOffboarding | null
}

interface VendorContract {
  id: string
  effectiveDate: string
  renewalDate: string | null
  expirationDate: string | null
  autoRenew: boolean
  value: number | null
  fileUrl: string | null
  fileName: string | null
}

interface VendorDueDiligence {
  id: string
  type: string
  status: string
  fileUrl: string | null
  fileName: string | null
  completedDate: string | null
}

interface VendorMonitoring {
  id: string
  date: string
  type: string
  summary: string
  riskImpact: string
  status: string
  fileUrl: string | null
  fileName: string | null
}

interface VendorOffboarding {
  id: string
  date: string
  reason: string | null
  dataDestroyed: boolean
  accessRemoved: boolean
  finalInvoicePaid: boolean
  replacementVendorName: string | null
}

const TABS = ['Overview', 'Due Diligence', 'Contracts', 'Monitoring', 'Offboarding']

export default function VendorProfileView({ clientId, vendorId, onBack }: VendorProfileViewProps) {
  const [vendor, setVendor] = useState<Vendor | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('Overview')
  const [editing, setEditing] = useState(false)
  const [formData, setFormData] = useState<any>({})

  useEffect(() => {
    loadVendor()
  }, [vendorId])

  const loadVendor = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/clients/${clientId}/vendors/${vendorId}`)
      if (response.ok) {
        const data = await response.json()
        setVendor(data.vendor)
        setFormData(data.vendor)
      }
    } catch (error) {
      console.error('Error loading vendor:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      // Validate offboarding if status is changing to Inactive
      if (formData.status === 'Inactive' && vendor && vendor.status !== 'Inactive') {
        if (!vendor.offboarding) {
          alert('Please complete the Offboarding checklist before inactivating this vendor.')
          return
        }
        
        const offboarding = vendor.offboarding
        if (!offboarding.reason || !offboarding.dataDestroyed || !offboarding.accessRemoved) {
          alert('Please complete the Offboarding checklist before inactivating this vendor. Required: Reason, Data destruction verified, and Access removed.')
          return
        }
      }

      const response = await fetch(`/api/clients/${clientId}/vendors/${vendorId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        await loadVendor()
        setEditing(false)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to update vendor')
      }
    } catch (error) {
      console.error('Error updating vendor:', error)
      alert('Failed to update vendor')
    }
  }

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-600 dark:text-gray-400">
        Loading vendor...
      </div>
    )
  }

  if (!vendor) {
    return (
      <div className="p-8 text-center">
        <p className="text-gray-600 dark:text-gray-400">Vendor not found</p>
        <button
          onClick={onBack}
          className="mt-4 text-blue-600 hover:text-blue-700 dark:text-blue-400"
        >
          Back to list
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{vendor.name}</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">{vendor.category}</p>
          </div>
        </div>
        {!editing ? (
          <button
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Edit className="w-4 h-4" />
            Edit
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => {
                setEditing(false)
                setFormData(vendor)
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Save className="w-4 h-4" />
              Save
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-8">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        {activeTab === 'Overview' && (
          <OverviewTab vendor={vendor} formData={formData} setFormData={setFormData} editing={editing} />
        )}
        {activeTab === 'Due Diligence' && (
          <DueDiligenceTab clientId={clientId} vendorId={vendorId} vendor={vendor} onUpdate={loadVendor} />
        )}
        {activeTab === 'Contracts' && (
          <ContractsTab clientId={clientId} vendorId={vendorId} vendor={vendor} onUpdate={loadVendor} />
        )}
        {activeTab === 'Monitoring' && (
          <MonitoringTab clientId={clientId} vendorId={vendorId} vendor={vendor} onUpdate={loadVendor} />
        )}
        {activeTab === 'Offboarding' && (
          <OffboardingTab clientId={clientId} vendorId={vendorId} vendor={vendor} onUpdate={loadVendor} />
        )}
      </div>
    </div>
  )
}

// System Access Multi-Select Component
const SYSTEM_ACCESS_OPTIONS = [
  'LOS',
  'CRM',
  'Background Check',
  'Payroll/HR',
  'Marketing/Website',
  'IT/Security',
  'Other',
]

function SystemAccessMultiSelect({ value, onChange }: { value: string[], onChange: (systems: string[]) => void }) {
  const [otherValue, setOtherValue] = useState('')

  const handleToggle = (system: string) => {
    if (value.includes(system)) {
      onChange(value.filter(s => s !== system))
    } else {
      onChange([...value, system])
    }
  }

  const handleOtherAdd = () => {
    if (otherValue.trim() && !value.includes(otherValue.trim())) {
      onChange([...value, otherValue.trim()])
      setOtherValue('')
    }
  }

  const handleRemove = (system: string) => {
    onChange(value.filter(s => s !== system))
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {SYSTEM_ACCESS_OPTIONS.map((system) => (
          <label key={system} className="flex items-center">
            <input
              type="checkbox"
              checked={value.includes(system)}
              onChange={() => handleToggle(system)}
              className="mr-2"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">{system}</span>
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Other (enter custom system)"
          value={otherValue}
          onChange={(e) => setOtherValue(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleOtherAdd()}
          className="flex-1 px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
        />
        <button
          type="button"
          onClick={handleOtherAdd}
          className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
        >
          Add
        </button>
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {value.map((system) => (
            <span
              key={system}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400"
            >
              {system}
              <button
                type="button"
                onClick={() => handleRemove(system)}
                className="ml-1 text-blue-600 hover:text-blue-800 dark:text-blue-400"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

// Overview Tab Component
function OverviewTab({ vendor, formData, setFormData, editing }: any) {
  const getRiskTierColor = (tier: string) => {
    switch (tier) {
      case 'Critical':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      case 'High':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400'
      case 'Moderate':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
      case 'Low':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Vendor Name
          </label>
          {editing ? (
            <input
              type="text"
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          ) : (
            <p className="text-gray-900 dark:text-white">{vendor.name}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Category
          </label>
          {editing ? (
            <input
              type="text"
              value={formData.category || ''}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          ) : (
            <p className="text-gray-900 dark:text-white">{vendor.category}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Risk Tier
          </label>
          {editing ? (
            <select
              value={formData.riskTier || ''}
              onChange={(e) => setFormData({ ...formData, riskTier: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Moderate">Moderate</option>
              <option value="Low">Low</option>
            </select>
          ) : (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRiskTierColor(vendor.riskTier)}`}>
              {vendor.riskTier}
            </span>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Status
          </label>
          {editing ? (
            <select
              value={formData.status || ''}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Pending">Pending</option>
            </select>
          ) : (
            <p className="text-gray-900 dark:text-white">{vendor.status}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Access to Consumer Data (PII)
          </label>
          {editing ? (
            <input
              type="checkbox"
              checked={formData.accessPII || false}
              onChange={(e) => setFormData({ ...formData, accessPII: e.target.checked })}
              className="w-4 h-4"
            />
          ) : (
            <p className="text-gray-900 dark:text-white">{vendor.accessPII ? 'Yes' : 'No'}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            System Access
          </label>
          {editing ? (
            <SystemAccessMultiSelect
              value={formData.systemAccess || []}
              onChange={(systems) => setFormData({ ...formData, systemAccess: systems })}
            />
          ) : (
            <div className="flex flex-wrap gap-2">
              {vendor.systemAccess && vendor.systemAccess.length > 0 ? (
                vendor.systemAccess.map((system: string) => (
                  <span
                    key={system}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400"
                  >
                    {system}
                  </span>
                ))
              ) : (
                <span className="text-gray-400 text-sm">None</span>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Internal Owner
          </label>
          {editing ? (
            <input
              type="text"
              value={formData.ownerName || ''}
              onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          ) : (
            <p className="text-gray-900 dark:text-white">{vendor.ownerName || '-'}</p>
          )}
        </div>
      </div>

      {/* Right Column */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Category
          </label>
          {editing ? (
            <input
              type="text"
              value={formData.category || ''}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          ) : (
            <p className="text-gray-900 dark:text-white">{vendor.category}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Status
          </label>
          {editing ? (
            <select
              value={formData.status || ''}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Pending">Pending</option>
            </select>
          ) : (
            <p className="text-gray-900 dark:text-white">{vendor.status}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Criticality Indicator
          </label>
          {vendor.riskTier === 'Critical' ? (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400 border border-red-300 dark:border-red-800">
              Critical Vendor
            </span>
          ) : (
            <span className="text-gray-400 text-sm">Not a critical vendor</span>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Next Review Date
          </label>
          {(() => {
            const dates: Date[] = []
            if (vendor.nextReviewDate) {
              dates.push(new Date(vendor.nextReviewDate))
            }
            if (vendor.contracts && vendor.contracts.length > 0) {
              vendor.contracts.forEach((contract: any) => {
                if (contract.expirationDate && !contract.autoRenew) {
                  dates.push(new Date(contract.expirationDate))
                }
              })
            }
            const nextReview = dates.length > 0 
              ? dates.reduce((earliest, current) => current < earliest ? current : earliest)
              : null
            const today = new Date()
            const isOverdue = nextReview && nextReview < today
            
            return nextReview ? (
              <div>
                <p className={`text-sm ${isOverdue ? 'text-red-600 dark:text-red-400 font-medium' : 'text-gray-900 dark:text-white'}`}>
                  {nextReview.toLocaleDateString('en-US', {
                    month: '2-digit',
                    day: '2-digit',
                    year: 'numeric',
                  })}
                </p>
                {isOverdue && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400 mt-1">
                    Overdue
                  </span>
                )}
              </div>
            ) : (
              <p className="text-gray-400 text-sm">-</p>
            )
          })()}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Description
        </label>
        {editing ? (
          <textarea
            value={formData.description || ''}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          />
        ) : (
          <p className="text-gray-900 dark:text-white">{vendor.description || '-'}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Notes
        </label>
        {editing ? (
          <textarea
            value={formData.notes || ''}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          />
        ) : (
          <p className="text-gray-900 dark:text-white whitespace-pre-wrap">{vendor.notes || '-'}</p>
        )}
      </div>
    </div>
  )
}

// Due Diligence Tab Component
function DueDiligenceTab({ clientId, vendorId, vendor, onUpdate }: any) {
  const [uploading, setUploading] = useState<string | null>(null)

  const handleFileUpload = async (ddId: string, file: File) => {
    setUploading(ddId)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('documentType', 'dueDiligence')
      formData.append('relatedId', ddId)

      const response = await fetch(`/api/clients/${clientId}/vendors/${vendorId}/documents/upload`, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        onUpdate()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to upload file')
      }
    } catch (error) {
      console.error('Error uploading file:', error)
      alert('Failed to upload file')
    } finally {
      setUploading(null)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Complete':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'Pending':
        return <Clock className="w-5 h-5 text-yellow-500" />
      default:
        return <AlertCircle className="w-5 h-5 text-red-500" />
    }
  }

  const completedCount = vendor.dueDiligence.filter((dd: VendorDueDiligence) => dd.status === 'Complete').length
  const totalCount = vendor.dueDiligence.length

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Required Documents</h3>
        {vendor.nextReviewDate && (
          <div className="text-sm text-gray-600 dark:text-gray-400">
            Next Review: {new Date(vendor.nextReviewDate).toLocaleDateString()}
          </div>
        )}
      </div>

      {/* Completion Pill */}
      <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3 mb-4">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Completed {completedCount} of {totalCount} required items
        </span>
        <div className="mt-2 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${
              completedCount === totalCount
                ? 'bg-green-500'
                : completedCount / totalCount >= 0.5
                ? 'bg-yellow-500'
                : 'bg-red-500'
            }`}
            style={{ width: `${(completedCount / totalCount) * 100}%` }}
          />
        </div>
      </div>

      <div className="space-y-3">
        {vendor.dueDiligence.map((dd: VendorDueDiligence) => (
          <div
            key={dd.id}
            className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
          >
            <div className="flex items-center gap-3">
              {getStatusIcon(dd.status)}
              <div>
                <div className="font-medium text-gray-900 dark:text-white">{dd.type}</div>
                {dd.fileName && (
                  <div className="text-sm text-gray-500 dark:text-gray-400">{dd.fileName}</div>
                )}
                {dd.completedDate && (
                  <div className="text-xs text-gray-400">
                    Completed: {new Date(dd.completedDate).toLocaleDateString()}
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {dd.status !== 'Complete' && (
                <label className="cursor-pointer">
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) handleFileUpload(dd.id, file)
                    }}
                    disabled={uploading === dd.id}
                  />
                  <span className="inline-flex items-center gap-2 px-3 py-1 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700">
                    <Upload className="w-4 h-4" />
                    {uploading === dd.id ? 'Uploading...' : 'Upload'}
                  </span>
                </label>
              )}
              {dd.status === 'Complete' && (
                <span className="text-sm text-green-600 dark:text-green-400">Complete</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Contracts Tab Component
function ContractsTab({ clientId, vendorId, vendor, onUpdate }: any) {
  const [showAddModal, setShowAddModal] = useState(false)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Contracts</h3>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          Add Contract
        </button>
      </div>

      <div className="space-y-3">
        {vendor.contracts.map((contract: VendorContract) => {
          const today = new Date()
          const expirationDate = contract.expirationDate ? new Date(contract.expirationDate) : null
          const daysUntilExpiration = expirationDate 
            ? Math.ceil((expirationDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
            : null
          const isExpiringSoon = daysUntilExpiration !== null && daysUntilExpiration <= 30 && daysUntilExpiration >= 0
          const isExpired = daysUntilExpiration !== null && daysUntilExpiration < 0

          return (
            <div
              key={contract.id}
              className={`p-4 border rounded-lg ${
                isExpiringSoon || isExpired
                  ? 'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/10'
                  : 'border-gray-200 dark:border-gray-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="font-medium text-gray-900 dark:text-white">
                    Effective: {new Date(contract.effectiveDate).toLocaleDateString()}
                  </div>
                  {expirationDate ? (
                    <div className={`text-sm mt-1 ${isExpiringSoon || isExpired ? 'text-red-600 dark:text-red-400 font-medium' : 'text-gray-600 dark:text-gray-400'}`}>
                      Expires: {expirationDate.toLocaleDateString()}
                      {daysUntilExpiration !== null && (
                        <span className="ml-2">
                          {isExpired 
                            ? `(${Math.abs(daysUntilExpiration)} days overdue)`
                            : `(Expires in ${daysUntilExpiration} days)`
                          }
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      No expiration date
                    </div>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    {contract.autoRenew && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">
                        Auto-renew
                      </span>
                    )}
                    {contract.value && (
                      <span className="text-xs text-gray-600 dark:text-gray-400">
                        Value: ${contract.value.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
                {contract.fileName && (
                  <a
                    href="#"
                    className="text-blue-600 hover:text-blue-700 dark:text-blue-400 ml-4"
                  >
                    <FileText className="w-5 h-5" />
                  </a>
                )}
              </div>
            </div>
          )
        })}
        {vendor.contracts.length === 0 && (
          <p className="text-gray-500 dark:text-gray-400 text-center py-8">No contracts added yet</p>
        )}
      </div>

      {showAddModal && (
        <AddContractModal
          clientId={clientId}
          vendorId={vendorId}
          onClose={() => setShowAddModal(false)}
          onSave={() => {
            setShowAddModal(false)
            onUpdate()
          }}
        />
      )}
    </div>
  )
}

// Monitoring Tab Component
function MonitoringTab({ clientId, vendorId, vendor, onUpdate }: any) {
  const [showAddModal, setShowAddModal] = useState(false)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Monitoring & Issues</h3>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          Add Monitoring Item
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Risk Impact</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Summary</th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {vendor.monitoringItems.map((item: VendorMonitoring) => (
              <tr
                key={item.id}
                className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
              >
                <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                  {new Date(item.date).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{item.type}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                    item.riskImpact === 'high'
                      ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                      : item.riskImpact === 'moderate'
                      ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                      : 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                  }`}>
                    {item.riskImpact}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                    item.status === 'open'
                      ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                      : 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                  }`}>
                    {item.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 max-w-md truncate">
                  {item.summary}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {vendor.monitoringItems.length === 0 && (
          <p className="text-gray-500 dark:text-gray-400 text-center py-8">No monitoring items yet</p>
        )}
      </div>

      {showAddModal && (
        <AddMonitoringModal
          clientId={clientId}
          vendorId={vendorId}
          onClose={() => setShowAddModal(false)}
          onSave={() => {
            setShowAddModal(false)
            onUpdate()
          }}
        />
      )}
    </div>
  )
}

// Offboarding Tab Component
function OffboardingTab({ clientId, vendorId, vendor, onUpdate }: any) {
  const [formData, setFormData] = useState({
    reason: vendor.offboarding?.reason || '',
    dataDestroyed: vendor.offboarding?.dataDestroyed || false,
    accessRemoved: vendor.offboarding?.accessRemoved || false,
    finalInvoicePaid: vendor.offboarding?.finalInvoicePaid || false,
    replacementVendorName: vendor.offboarding?.replacementVendorName || '',
  })
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      const response = await fetch(`/api/clients/${clientId}/vendors/${vendorId}/offboarding`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        onUpdate()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to update offboarding')
      }
    } catch (error) {
      console.error('Error updating offboarding:', error)
      alert('Failed to update offboarding')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Offboarding Checklist</h3>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Reason for Offboarding
          </label>
          <textarea
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            rows={3}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          />
        </div>

        <div className="space-y-2">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={formData.dataDestroyed}
              onChange={(e) => setFormData({ ...formData, dataDestroyed: e.target.checked })}
              className="mr-2"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">Data return/destruction verified</span>
          </label>

          <label className="flex items-center">
            <input
              type="checkbox"
              checked={formData.accessRemoved}
              onChange={(e) => setFormData({ ...formData, accessRemoved: e.target.checked })}
              className="mr-2"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">Access removed from systems</span>
          </label>

          <label className="flex items-center">
            <input
              type="checkbox"
              checked={formData.finalInvoicePaid}
              onChange={(e) => setFormData({ ...formData, finalInvoicePaid: e.target.checked })}
              className="mr-2"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">Final invoice paid</span>
          </label>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Replacement Vendor (if applicable)
          </label>
          <input
            type="text"
            value={formData.replacementVendorName}
            onChange={(e) => setFormData({ ...formData, replacementVendorName: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          />
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Offboarding Info'}
        </button>
      </div>
    </div>
  )
}

// Add Contract Modal
function AddContractModal({ clientId, vendorId, onClose, onSave }: any) {
  const [formData, setFormData] = useState({
    effectiveDate: '',
    expirationDate: '',
    autoRenew: false,
    value: '',
    notes: '',
    alert30: false,
    alert60: false,
    alert90: false,
  })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      const alerts = {
        alert30: formData.alert30 || false,
        alert60: formData.alert60 || false,
        alert90: formData.alert90 || false,
      }

      const response = await fetch(`/api/clients/${clientId}/vendors/${vendorId}/contracts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          value: formData.value ? parseFloat(formData.value) : null,
          alerts: Object.keys(alerts).filter(key => alerts[key as keyof typeof alerts]).length > 0 ? alerts : null,
        }),
      })

      if (response.ok) {
        onSave()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to create contract')
      }
    } catch (error) {
      console.error('Error creating contract:', error)
      alert('Failed to create contract')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6">
          <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Add Contract</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Effective Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={formData.effectiveDate}
                onChange={(e) => setFormData({ ...formData, effectiveDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Expiration Date
              </label>
              <input
                type="date"
                value={formData.expirationDate}
                onChange={(e) => setFormData({ ...formData, expirationDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.autoRenew}
                  onChange={(e) => setFormData({ ...formData, autoRenew: e.target.checked })}
                  className="mr-2"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">Auto-renew</span>
              </label>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Contract Value
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.value}
                onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                placeholder="0.00"
              />
            </div>
            {formData.expirationDate && !formData.autoRenew && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Alert me before expiration
                </label>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.alert30 || false}
                      onChange={(e) => setFormData({ ...formData, alert30: e.target.checked })}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">30 days before</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.alert60 || false}
                      onChange={(e) => setFormData({ ...formData, alert60: e.target.checked })}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">60 days before</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.alert90 || false}
                      onChange={(e) => setFormData({ ...formData, alert90: e.target.checked })}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">90 days before</span>
                  </label>
                </div>
              </div>
            )}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Creating...' : 'Create Contract'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

// Add Monitoring Modal
function AddMonitoringModal({ clientId, vendorId, onClose, onSave }: any) {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    type: 'issue',
    summary: '',
    riskImpact: 'low',
    status: 'open',
    notes: '',
  })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      const response = await fetch(`/api/clients/${clientId}/vendors/${vendorId}/monitoring`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        onSave()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to create monitoring item')
      }
    } catch (error) {
      console.error('Error creating monitoring item:', error)
      alert('Failed to create monitoring item')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6">
          <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Add Monitoring Item</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Date
              </label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Type
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="issue">Issue</option>
                <option value="SLA review">SLA Review</option>
                <option value="complaint">Complaint</option>
                <option value="security update">Security Update</option>
                <option value="annual review">Annual Review</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Summary <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                value={formData.summary}
                onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Risk Impact
              </label>
              <select
                value={formData.riskImpact}
                onChange={(e) => setFormData({ ...formData, riskImpact: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Creating...' : 'Create Item'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

