'use client'

import React, { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ArrowLeft, AlertCircle, Save } from 'lucide-react'
import { useClients } from '@/context/ClientContext'
import type {
  UpdateRAServiceInput,
} from '@/lib/types/elite-registered-agent'
import { DomesticOrForeign, RABillingAnchorType, ExpediteLevel, DeliveryMethod, FilingType, FILING_TYPE_LABELS } from '@/lib/types/elite-registered-agent'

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

const ENTITY_TYPES = [
  'LLC',
  'Corporation',
  'Domestic Corporation',
  'Foreign Corporation',
  'LP',
  'LLP',
  'Nonprofit',
  'Other',
]

export default function EditRAServiceClient() {
  const router = useRouter()
  const params = useParams()
  const raServiceId = params?.id as string
  const { getClient, clients } = useClients()
  
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState<Partial<UpdateRAServiceInput & { filing_service_type?: FilingType; dba_name?: string; started_ra_on?: string | Date }>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  // Fetch RA service data
  useEffect(() => {
    const fetchRAService = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/elite-registered-agent/ra-services/${raServiceId}`)
        if (!response.ok) {
          throw new Error('Failed to fetch RA service')
        }
        const data = await response.json()
        
        // Format dates for input fields
        const startedRaOn = data.started_ra_on ? new Date(data.started_ra_on).toISOString().split('T')[0] : ''
        
        setFormData({
          client_id: data.client_id || '',
          filing_service_type: data.filing_type || FilingType.PERIODIC_REPORT,
          entity_name: data.entity_name || '',
          entity_type: data.entity_type || '',
          jurisdiction: data.jurisdiction || '',
          domestic_or_foreign: data.domestic_or_foreign || DomesticOrForeign.DOMESTIC,
          started_ra_on: startedRaOn as any,
          billing_anchor_type: data.billing_anchor_type || RABillingAnchorType.ANNIVERSARY as any,
          billing_anchor_value: data.billing_anchor_value || null,
          dba_name: data.dba_name || '',
          expedite_level: data.expedite_level || ExpediteLevel.STANDARD,
          delivery_method: data.delivery_method || DeliveryMethod.ONLINE,
          notes: data.notes || '',
          status: data.status,
        })
      } catch (error) {
        console.error('Error fetching RA service:', error)
        setErrors({ submit: 'Failed to load RA service data' })
      } finally {
        setLoading(false)
      }
    }

    if (raServiceId) {
      fetchRAService()
    }
  }, [raServiceId])

  const client = formData.client_id ? getClient(formData.client_id) : null

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.filing_service_type) {
      newErrors.filing_service_type = 'Filing service type is required'
    }
    if (!formData.entity_name?.trim()) {
      newErrors.entity_name = 'Entity name is required'
    }
    if (!formData.entity_type) {
      newErrors.entity_type = 'Entity type is required'
    }
    if (!formData.jurisdiction) {
      newErrors.jurisdiction = 'Jurisdiction is required'
    }
    if (!formData.domestic_or_foreign) {
      newErrors.domestic_or_foreign = 'Domestic or Foreign is required'
    }
    if (formData.filing_service_type === FilingType.STATE_REGISTRATION && !formData.started_ra_on) {
      newErrors.started_ra_on = 'Started RA on date is required for State Registration'
    }
    if (formData.filing_service_type === FilingType.DBA_TRADE_NAME && !formData.dba_name?.trim()) {
      newErrors.dba_name = 'DBA name is required for DBA / Trade Name filing'
    }
    if (formData.filing_service_type === FilingType.STATE_REGISTRATION && !formData.billing_anchor_type) {
      newErrors.billing_anchor_type = 'Billing anchor type is required'
    }
    if (
      formData.filing_service_type === FilingType.STATE_REGISTRATION &&
      formData.billing_anchor_type === 'FIXED_MONTH_DAY' &&
      !formData.billing_anchor_value
    ) {
      newErrors.billing_anchor_value = 'Billing anchor value is required for Fixed Month/Day'
    }
    if (!formData.expedite_level) {
      newErrors.expedite_level = 'Expedite level is required'
    }
    if (!formData.delivery_method) {
      newErrors.delivery_method = 'Delivery method is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setSubmitting(true)
    try {
      const startedRaOn = formData.started_ra_on 
        ? (typeof formData.started_ra_on === 'string' ? new Date(formData.started_ra_on) : formData.started_ra_on)
        : null
      
      const updatePayload: any = {
        filing_type: formData.filing_service_type,
        entity_name: formData.entity_name,
        entity_type: formData.entity_type,
        jurisdiction: formData.jurisdiction,
        domestic_or_foreign: formData.domestic_or_foreign,
        billing_anchor_type: formData.billing_anchor_type,
        billing_anchor_value: formData.billing_anchor_value,
        dba_name: formData.dba_name,
        expedite_level: formData.expedite_level,
        delivery_method: formData.delivery_method,
        notes: formData.notes,
        status: formData.status,
      }
      
      // Convert started_ra_on to ISO string for JSON serialization (API accepts string and converts to Date)
      if (startedRaOn) {
        updatePayload.started_ra_on = startedRaOn.toISOString()
      }

      const response = await fetch(`/api/elite-registered-agent/ra-services/${raServiceId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatePayload),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to update RA service')
      }

      alert('✓ RA Service updated successfully!')
      router.push('/company-licensing-management')
    } catch (error) {
      console.error('Error updating RA service:', error)
      setErrors({
        submit: error instanceof Error ? error.message : 'Failed to update RA service',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleChange = (
    field: keyof UpdateRAServiceInput | 'filing_service_type' | 'dba_name' | 'expedite_level' | 'delivery_method',
    value: string | null
  ) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value }
      
      // Auto-update domestic/foreign when jurisdiction changes
      if (field === 'jurisdiction' && value && client?.stateOfFormation) {
        updated.domestic_or_foreign = value === client.stateOfFormation ? DomesticOrForeign.DOMESTIC : DomesticOrForeign.FOREIGN
      }
      
      return updated
    })
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
  }

  // Clear DBA name when switching away from DBA / Trade Name
  useEffect(() => {
    if (formData.filing_service_type !== FilingType.DBA_TRADE_NAME && formData.dba_name) {
      setFormData((prev) => ({
        ...prev,
        dba_name: '',
      }))
    }
  }, [formData.filing_service_type])

  if (loading) {
    return (
      <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading RA service...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/company-licensing-management')}
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Company Licensing Management
          </button>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Edit RA Service</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Update the Registered Agent service details.
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
          <form onSubmit={handleSubmit}>
            <div className="p-6 space-y-6">
              {/* Error message */}
              {errors.submit && (
                <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  <span className="text-sm text-red-600 dark:text-red-400">
                    {errors.submit}
                  </span>
                </div>
              )}

              {/* Service Details Section */}
              <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Service Details</h2>
                
                {/* Client Selection */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Client <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.client_id || ''}
                    onChange={(e) => handleChange('client_id', e.target.value)}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                      errors.client_id
                        ? 'border-red-500'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                    disabled
                  >
                    <option value="">Select a client...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {errors.client_id && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.client_id}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    The client for this RA service (cannot be changed)
                  </p>
                </div>
                
                {/* Filing Service Type */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Filing Service Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.filing_service_type || FilingType.PERIODIC_REPORT}
                    onChange={(e) => {
                      const selectedValue = e.target.value as FilingType
                      handleChange('filing_service_type', selectedValue)
                    }}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                      errors.filing_service_type
                        ? 'border-red-500'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                  >
                    {Object.entries(FILING_TYPE_LABELS).map(([value, label]) => {
                      const enumValue = value as FilingType
                      return (
                        <option key={enumValue} value={enumValue}>
                          {label}
                        </option>
                      )
                    })}
                  </select>
                  {errors.filing_service_type && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.filing_service_type}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    The type of filing service this RA service is associated with.
                  </p>
                </div>

                {/* Jurisdiction */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Jurisdiction <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.jurisdiction || ''}
                    onChange={(e) => handleChange('jurisdiction', e.target.value)}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                      errors.jurisdiction
                        ? 'border-red-500'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                  >
                    <option value="">Select state</option>
                    {US_STATES.map((state) => (
                      <option key={state.code} value={state.code}>
                        {state.name}
                      </option>
                    ))}
                  </select>
                  {errors.jurisdiction && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.jurisdiction}
                    </p>
                  )}
                </div>

                {/* Expedite Level */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Expedite Level <span className="text-red-500">*</span>
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <input
                        type="radio"
                        name="expedite_level"
                        value={ExpediteLevel.STANDARD}
                        checked={formData.expedite_level === ExpediteLevel.STANDARD}
                        onChange={(e) => handleChange('expedite_level', e.target.value as ExpediteLevel)}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <div className="font-medium text-gray-900 dark:text-white">Standard</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">10-15 business days</div>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <input
                        type="radio"
                        name="expedite_level"
                        value={ExpediteLevel.EXPEDITED}
                        checked={formData.expedite_level === ExpediteLevel.EXPEDITED}
                        onChange={(e) => handleChange('expedite_level', e.target.value as ExpediteLevel)}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <div className="font-medium text-gray-900 dark:text-white">Expedited</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">3-5 business days (1.5x)</div>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <input
                        type="radio"
                        name="expedite_level"
                        value={ExpediteLevel.SAME_DAY}
                        checked={formData.expedite_level === ExpediteLevel.SAME_DAY || formData.expedite_level === ExpediteLevel.NEXT_DAY || formData.expedite_level === ExpediteLevel.TWO_HOUR}
                        onChange={(e) => {
                          // Map any rush-level option to SAME_DAY for display
                          const currentValue = formData.expedite_level
                          if (currentValue === ExpediteLevel.NEXT_DAY || currentValue === ExpediteLevel.TWO_HOUR) {
                            handleChange('expedite_level', ExpediteLevel.SAME_DAY as ExpediteLevel)
                          } else {
                            handleChange('expedite_level', e.target.value as ExpediteLevel)
                          }
                        }}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <div className="font-medium text-gray-900 dark:text-white">Rush</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">1-2 business days (2.2x)</div>
                      </div>
                    </label>
                  </div>
                  {errors.expedite_level && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.expedite_level}
                    </p>
                  )}
                </div>

                {/* Delivery Method */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Delivery Method <span className="text-red-500">*</span>
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <input
                        type="radio"
                        name="delivery_method"
                        value={DeliveryMethod.ONLINE}
                        checked={formData.delivery_method === DeliveryMethod.ONLINE}
                        onChange={(e) => handleChange('delivery_method', e.target.value as DeliveryMethod)}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <div className="font-medium text-gray-900 dark:text-white">Online / Electronic</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">No extra charge</div>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <input
                        type="radio"
                        name="delivery_method"
                        value={DeliveryMethod.MAIL}
                        checked={formData.delivery_method === DeliveryMethod.MAIL}
                        onChange={(e) => handleChange('delivery_method', e.target.value as DeliveryMethod)}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <div className="font-medium text-gray-900 dark:text-white">Mail Delivery</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">+$15.00</div>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <input
                        type="radio"
                        name="delivery_method"
                        value={DeliveryMethod.PAPER}
                        checked={formData.delivery_method === DeliveryMethod.PAPER}
                        onChange={(e) => handleChange('delivery_method', e.target.value as DeliveryMethod)}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <div className="font-medium text-gray-900 dark:text-white">Certified Mail</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">+$25.00</div>
                      </div>
                    </label>
                  </div>
                  {errors.delivery_method && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.delivery_method}
                    </p>
                  )}
                </div>
              </div>

              {/* Entity Information Section */}
              <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Entity Information</h2>
                
                {/* DBA Name - Only show when DBA / Trade Name is selected */}
                {formData.filing_service_type === FilingType.DBA_TRADE_NAME && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      DBA / Trade Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.dba_name || ''}
                      onChange={(e) => handleChange('dba_name', e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                        errors.dba_name
                          ? 'border-red-500'
                          : 'border-gray-300 dark:border-gray-600'
                      }`}
                      placeholder="Enter the DBA or Trade Name"
                    />
                    {errors.dba_name && (
                      <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                        {errors.dba_name}
                      </p>
                    )}
                  </div>
                )}

                {/* Entity Name */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Entity Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.entity_name || ''}
                    onChange={(e) => handleChange('entity_name', e.target.value)}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                      errors.entity_name
                        ? 'border-red-500'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                    placeholder="Enter entity name"
                  />
                  {errors.entity_name && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.entity_name}
                    </p>
                  )}
                </div>

                {/* Entity Type */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Entity Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.entity_type || ''}
                    onChange={(e) => handleChange('entity_type', e.target.value)}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                      errors.entity_type
                        ? 'border-red-500'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                  >
                    <option value="">Select entity type</option>
                    {ENTITY_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  {errors.entity_type && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.entity_type}
                    </p>
                  )}
                </div>

                {/* Domestic/Foreign */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Domestic or Foreign <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.domestic_or_foreign || DomesticOrForeign.DOMESTIC}
                    onChange={(e) =>
                      handleChange(
                        'domestic_or_foreign',
                        e.target.value as DomesticOrForeign
                      )
                    }
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                      errors.domestic_or_foreign
                        ? 'border-red-500'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                  >
                    <option value={DomesticOrForeign.DOMESTIC}>Domestic</option>
                    <option value={DomesticOrForeign.FOREIGN}>Foreign</option>
                  </select>
                  {errors.domestic_or_foreign && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.domestic_or_foreign}
                    </p>
                  )}
                </div>
              </div>

              {/* Billing Information Section */}
              <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Billing Information</h2>

                {/* Started RA On - Only show when State Registration is selected */}
                {formData.filing_service_type === FilingType.STATE_REGISTRATION && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Started RA On (Formation Date) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={typeof formData.started_ra_on === 'string' ? formData.started_ra_on : formData.started_ra_on instanceof Date ? formData.started_ra_on.toISOString().split('T')[0] : ''}
                      onChange={(e) => handleChange('started_ra_on', e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                        errors.started_ra_on
                          ? 'border-red-500'
                          : 'border-gray-300 dark:border-gray-600'
                      }`}
                    />
                    {errors.started_ra_on && (
                      <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                        {errors.started_ra_on}
                      </p>
                    )}
                  </div>
                )}

                {/* Billing Anchor Type - Only show when State Registration is selected */}
                {formData.filing_service_type === FilingType.STATE_REGISTRATION && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Billing Anchor Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.billing_anchor_type || RABillingAnchorType.ANNIVERSARY}
                      onChange={(e) =>
                        handleChange(
                          'billing_anchor_type',
                          e.target.value as RABillingAnchorType
                        )
                      }
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                        errors.billing_anchor_type
                          ? 'border-red-500'
                          : 'border-gray-300 dark:border-gray-600'
                      }`}
                    >
                      <option value={RABillingAnchorType.ANNIVERSARY}>Anniversary</option>
                      <option value={RABillingAnchorType.FIXED_MONTH_DAY}>Fixed Month/Day</option>
                      <option value={RABillingAnchorType.ANNUAL_REPORT}>Annual Report</option>
                    </select>
                    {errors.billing_anchor_type && (
                      <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                        {errors.billing_anchor_type}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {formData.billing_anchor_type === 'ANNIVERSARY' &&
                        'Billing will occur on the anniversary of the Started RA On date'}
                      {formData.billing_anchor_type === RABillingAnchorType.FIXED_MONTH_DAY &&
                        'Billing will occur on a fixed month and day each year (e.g., Jan 15)'}
                      {formData.billing_anchor_type === RABillingAnchorType.ANNUAL_REPORT &&
                        'Billing will be linked to the annual report filing date'}
                    </p>
                  </div>
                )}

                {/* Billing Anchor Value (conditional) - Only show when State Registration is selected and FIXED_MONTH_DAY is chosen */}
                {formData.filing_service_type === FilingType.STATE_REGISTRATION && formData.billing_anchor_type === 'FIXED_MONTH_DAY' && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Billing Date (MM-DD) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.billing_anchor_value || ''}
                      onChange={(e) =>
                        handleChange('billing_anchor_value', e.target.value)
                      }
                      placeholder="01-15"
                      pattern="\d{2}-\d{2}"
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                        errors.billing_anchor_value
                          ? 'border-red-500'
                          : 'border-gray-300 dark:border-gray-600'
                      }`}
                    />
                    {errors.billing_anchor_value && (
                      <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                        {errors.billing_anchor_value}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Format: MM-DD (e.g., 01-15 for January 15th)
                    </p>
                  </div>
                )}
              </div>

              {/* Status Section */}
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Status</h2>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Status <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.status || 'ACTIVE'}
                    onChange={(e) => handleChange('status', e.target.value as any)}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="CANCELLED">Cancelled</option>
                    <option value="PENDING">Pending</option>
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  rows={4}
                  value={formData.notes || ''}
                  onChange={(e) => handleChange('notes', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
                  placeholder="Additional notes about this RA service"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="bg-gray-50 dark:bg-gray-900 px-6 py-6 border-t border-gray-200 dark:border-gray-700 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => router.push('/company-licensing-management')}
                className="px-6 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
              >
                {submitting && (
                  <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                )}
                <Save className="w-4 h-4" />
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
