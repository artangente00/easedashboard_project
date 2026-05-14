'use client'

import React, { useState, useEffect } from 'react'
import { X, AlertCircle } from 'lucide-react'
import { useClients } from '@/context/ClientContext'
import type {
  CreateRAServiceInput,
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

interface AddRAServiceModalProps {
  clientId?: string
  onClose: () => void
  onSuccess: () => void
}

export default function AddRAServiceModal({
  clientId: initialClientId,
  onClose,
  onSuccess,
}: AddRAServiceModalProps) {
  const { getClient, clients } = useClients()
  const [selectedClientId, setSelectedClientId] = useState<string>(initialClientId || '')
  const client = selectedClientId ? getClient(selectedClientId) : null
  
  const [formData, setFormData] = useState<Partial<CreateRAServiceInput & { filing_service_type?: FilingType; dba_name?: string; started_ra_on?: string | Date }>>({
    client_id: initialClientId || '',
    filing_service_type: FilingType.PERIODIC_REPORT,
    entity_name: '',
    entity_type: '',
    jurisdiction: '',
    domestic_or_foreign: DomesticOrForeign.DOMESTIC,
    started_ra_on: new Date().toISOString().split('T')[0] as any, // Default to today for non-State Registration (as string for date input)
    billing_anchor_type: RABillingAnchorType.ANNIVERSARY as any,
    billing_anchor_value: null,
    dba_name: '',
    expedite_level: ExpediteLevel.STANDARD,
    delivery_method: DeliveryMethod.ONLINE,
    notes: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  // Update formData client_id when selectedClientId changes
  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      client_id: selectedClientId,
    }))
  }, [selectedClientId])

  // Auto-fill from client profile when modal opens or client data changes
  useEffect(() => {
    if (client) {
      setFormData((prev) => ({
        ...prev,
        // Only auto-fill if field is empty (allows user to override)
        entity_name: prev.entity_name || client.name || '',
        entity_type: prev.entity_type || client.entityType || '',
        jurisdiction: prev.jurisdiction || client.stateOfFormation || '',
        // Determine domestic/foreign: if jurisdiction matches state of formation, it's domestic
        domestic_or_foreign: prev.domestic_or_foreign || 
          (client.stateOfFormation && prev.jurisdiction === client.stateOfFormation 
            ? DomesticOrForeign.DOMESTIC 
            : prev.jurisdiction && prev.jurisdiction !== client.stateOfFormation
            ? DomesticOrForeign.FOREIGN
            : DomesticOrForeign.DOMESTIC),
        // Only auto-fill started_ra_on if State Registration is selected
        started_ra_on: (typeof prev.started_ra_on === 'string' ? prev.started_ra_on : 
          (prev.filing_service_type === FilingType.STATE_REGISTRATION && client.establishedDate
            ? new Date(client.establishedDate).toISOString().split('T')[0]
            : typeof prev.started_ra_on === 'string' ? prev.started_ra_on : new Date().toISOString().split('T')[0])) as any,
      } as any))
    }
  }, [client, selectedClientId])

  // Auto-fill started_ra_on when State Registration is selected
  useEffect(() => {
    if (formData.filing_service_type === FilingType.STATE_REGISTRATION && client?.establishedDate) {
      const formationDate = new Date(client.establishedDate).toISOString().split('T')[0]
      setFormData((prev: any) => ({
        ...prev,
        started_ra_on: formationDate as any,
      }))
    } else if (formData.filing_service_type !== FilingType.STATE_REGISTRATION) {
      // For non-State Registration, use today's date as default (hidden field)
      setFormData((prev: any) => ({
        ...prev,
        started_ra_on: new Date().toISOString().split('T')[0] as any,
      }))
    }
  }, [formData.filing_service_type, client?.establishedDate])

  // Clear DBA name when switching away from DBA / Trade Name
  useEffect(() => {
    if (formData.filing_service_type !== FilingType.DBA_TRADE_NAME && formData.dba_name) {
      setFormData((prev) => ({
        ...prev,
        dba_name: '',
      }))
    }
  }, [formData.filing_service_type])

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!selectedClientId) {
      newErrors.client_id = 'Client is required'
    }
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
    // Only require started_ra_on if State Registration is selected
    if (formData.filing_service_type === FilingType.STATE_REGISTRATION && !formData.started_ra_on) {
      newErrors.started_ra_on = 'Started RA on date is required for State Registration'
    }
    // Require DBA name if DBA / Trade Name is selected
    if (formData.filing_service_type === FilingType.DBA_TRADE_NAME && !formData.dba_name?.trim()) {
      newErrors.dba_name = 'DBA name is required for DBA / Trade Name filing'
    }
    // Only require billing anchor type if State Registration is selected
    if (formData.filing_service_type === FilingType.STATE_REGISTRATION && !formData.billing_anchor_type) {
      newErrors.billing_anchor_type = 'Billing anchor type is required'
    }
    if (
      formData.filing_service_type === FilingType.STATE_REGISTRATION &&
      formData.billing_anchor_type === 'FIXED_MONTH_DAY' &&
      !formData.billing_anchor_value
    ) {
      newErrors.billing_anchor_value =
        'Billing anchor value is required for Fixed Month/Day'
    }
    // Require expedite level and delivery method for fee calculation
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
      // Ensure started_ra_on is set (use today if not provided for non-State Registration)
      const startedRaOn = formData.started_ra_on 
        ? (typeof formData.started_ra_on === 'string' ? new Date(formData.started_ra_on) : formData.started_ra_on)
        : new Date()
      
      const response = await fetch('/api/elite-registered-agent/ra-services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          client_id: selectedClientId,
          started_ra_on: startedRaOn.toISOString(),
          filing_type: formData.filing_service_type,
          expedite_level: formData.expedite_level || ExpediteLevel.STANDARD,
          delivery_method: formData.delivery_method || DeliveryMethod.ONLINE,
          // Remove filing_service_type from the payload (it's mapped to filing_type)
          filing_service_type: undefined,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create RA service')
      }

      onSuccess()
    } catch (error) {
      console.error('Error creating RA service:', error)
      setErrors({
        submit: error instanceof Error ? error.message : 'Failed to create RA service',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleChange = (
    field: keyof CreateRAServiceInput | 'filing_service_type' | 'dba_name' | 'expedite_level' | 'delivery_method',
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

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        {/* Background overlay */}
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
          onClick={onClose}
        />

        {/* Modal panel */}
        <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-3xl sm:w-full">
          {/* Header */}
          <div className="bg-white dark:bg-gray-800 px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                New RA Service
              </h3>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="px-6 py-4 space-y-6 max-h-[70vh] overflow-y-auto">
              {/* Error message */}
              {errors.submit && (
                <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  <span className="text-sm text-red-600 dark:text-red-400">
                    {errors.submit}
                  </span>
                </div>
              )}

              {/* Client Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Client <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedClientId}
                  onChange={(e) => {
                    setSelectedClientId(e.target.value)
                    // Clear auto-filled fields when client changes
                    setFormData((prev) => ({
                      ...prev,
                      client_id: e.target.value,
                      entity_name: '',
                      entity_type: '',
                      jurisdiction: '',
                      domestic_or_foreign: DomesticOrForeign.DOMESTIC,
                    }))
                  }}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                    errors.client_id
                      ? 'border-red-500'
                      : 'border-gray-300 dark:border-gray-600'
                  }`}
                  required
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
                  Select the client for this RA service
                </p>
              </div>

              {/* Filing Service Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Filing Service Type <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.filing_service_type || FilingType.PERIODIC_REPORT}
                  onChange={(e) => {
                    const selectedValue = e.target.value as FilingType
                    handleChange('filing_service_type', selectedValue)
                  }}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                    errors.filing_service_type
                      ? 'border-red-500'
                      : 'border-gray-300 dark:border-gray-600'
                  }`}
                >
                  {Object.entries(FILING_TYPE_LABELS).map(([value, label]) => {
                    // Ensure value is the enum value string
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
                  Select the type of filing service this RA service is associated with
                </p>
              </div>

              {/* DBA Name - Only show when DBA / Trade Name is selected */}
              {formData.filing_service_type === FilingType.DBA_TRADE_NAME && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    DBA / Trade Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.dba_name || ''}
                    onChange={(e) => handleChange('dba_name', e.target.value)}
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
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
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Enter the Doing Business As (DBA) or Trade Name to be registered.
                  </p>
                </div>
              )}

              {/* Expedite Level */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Expedite Level <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.expedite_level || ExpediteLevel.STANDARD}
                  onChange={(e) =>
                    handleChange('expedite_level', e.target.value as ExpediteLevel)
                  }
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                    errors.expedite_level
                      ? 'border-red-500'
                      : 'border-gray-300 dark:border-gray-600'
                  }`}
                >
                  <option value={ExpediteLevel.STANDARD}>Standard</option>
                  <option value={ExpediteLevel.EXPEDITED}>Expedited</option>
                  <option value={ExpediteLevel.SAME_DAY}>Same Day</option>
                  <option value={ExpediteLevel.NEXT_DAY}>Next Day</option>
                  <option value={ExpediteLevel.TWO_HOUR}>Two Hour</option>
                </select>
                {errors.expedite_level && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.expedite_level}
                  </p>
                )}
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Select the processing speed for the filing. This affects the state fee.
                </p>
              </div>

              {/* Delivery Method */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Delivery Method <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.delivery_method || DeliveryMethod.ONLINE}
                  onChange={(e) =>
                    handleChange('delivery_method', e.target.value as DeliveryMethod)
                  }
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                    errors.delivery_method
                      ? 'border-red-500'
                      : 'border-gray-300 dark:border-gray-600'
                  }`}
                >
                  <option value={DeliveryMethod.ONLINE}>Online</option>
                  <option value={DeliveryMethod.PAPER}>Paper</option>
                  <option value={DeliveryMethod.PORTAL}>Portal</option>
                  <option value={DeliveryMethod.MAIL}>Mail</option>
                  <option value={DeliveryMethod.IN_PERSON}>In Person</option>
                </select>
                {errors.delivery_method && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.delivery_method}
                  </p>
                )}
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Select how the filing will be submitted to the state. This affects the state fee.
                </p>
              </div>

              {/* Entity Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Entity Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.entity_name || ''}
                  onChange={(e) => handleChange('entity_name', e.target.value)}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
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
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Entity Type <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.entity_type || ''}
                  onChange={(e) => handleChange('entity_type', e.target.value)}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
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

              {/* Jurisdiction and Domestic/Foreign */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Jurisdiction <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.jurisdiction || ''}
                    onChange={(e) => handleChange('jurisdiction', e.target.value)}
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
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
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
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

              {/* Started RA On - Only show when State Registration is selected */}
              {formData.filing_service_type === FilingType.STATE_REGISTRATION && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Started RA On (Formation Date) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={typeof formData.started_ra_on === 'string' ? formData.started_ra_on : formData.started_ra_on instanceof Date ? formData.started_ra_on.toISOString().split('T')[0] : ''}
                    onChange={(e) => handleChange('started_ra_on', e.target.value)}
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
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
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Auto-filled from client's established date. This is the formation date for the state registration.
                  </p>
                </div>
              )}

              {/* Billing Anchor Type - Only show when State Registration is selected */}
              {formData.filing_service_type === FilingType.STATE_REGISTRATION && (
                <div>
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
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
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
                <div>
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
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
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

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={formData.notes || ''}
                  onChange={(e) => handleChange('notes', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
                  placeholder="Additional notes about this RA service"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="bg-gray-50 dark:bg-gray-900 px-6 py-4 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Creating...' : 'Create RA Service'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

