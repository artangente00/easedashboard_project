'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, AlertCircle, Plus, Search, Calendar } from 'lucide-react'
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

export default function AddRAServiceClient() {
  const router = useRouter()
  const { getClient, clients, loading: clientsLoading } = useClients()
  const [selectedClientId, setSelectedClientId] = useState<string>('')
  const client = selectedClientId ? getClient(selectedClientId) : null
  
  const [formData, setFormData] = useState<Partial<CreateRAServiceInput & { filing_service_type?: FilingType; dba_name?: string; started_ra_on?: string | Date; task_id?: string }>>({
    client_id: '',
    filing_service_type: FilingType.PERIODIC_REPORT,
    entity_name: '',
    entity_type: '',
    jurisdiction: '',
    domestic_or_foreign: DomesticOrForeign.DOMESTIC,
    started_ra_on: new Date().toISOString().split('T')[0] as any,
    billing_anchor_type: RABillingAnchorType.ANNIVERSARY as any,
    billing_anchor_value: null,
    dba_name: '',
    expedite_level: ExpediteLevel.STANDARD,
    delivery_method: DeliveryMethod.ONLINE,
    notes: '',
    registration_number: '',
    effective_date: '',
    expiration_date: '',
    task_id: '',
  })
  const [tasks, setTasks] = useState<Array<{ id: string; name: string; status: string; internalTaskType?: string }>>([])
  const [loadingTasks, setLoadingTasks] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [currentStep, setCurrentStep] = useState(1)
  const [fees, setFees] = useState<{
    stateFee: number
    eliteMargin: number
    totalClientCharge: number
    feeBreakdown?: {
      baseFee: number
      additionalFees: Array<{ description: string; amount: number }>
      totalStateFee: number
    }
  } | null>(null)
  const [calculatingFees, setCalculatingFees] = useState(false)
  const [deliveryMethodFees, setDeliveryMethodFees] = useState<{
    online: number | null
    mail: number | null
  }>({ online: null, mail: null })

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

  // Fetch tasks for Task Selection field
  useEffect(() => {
    const fetchTasks = async () => {
      setLoadingTasks(true)
      try {
        // Fetch all open tasks, filtering for Compliance Operations if possible
        const response = await fetch('/api/tasks?tab=all-open&limit=100')
        if (response.ok) {
          const data = await response.json()
          // Filter for internal tasks with Compliance Operations type, or show all if needed
          const complianceTasks = data.filter((task: any) => 
            task.isInternal && task.internalTaskType === 'COMPLIANCE_OPERATIONS'
          ) || data
          setTasks(complianceTasks || [])
        }
      } catch (error) {
        console.error('Error fetching tasks:', error)
      } finally {
        setLoadingTasks(false)
      }
    }
    fetchTasks()
  }, [])


  // Clear DBA name when switching away from DBA / Trade Name
  useEffect(() => {
    if (formData.filing_service_type !== FilingType.DBA_TRADE_NAME && formData.dba_name) {
      setFormData((prev) => ({
        ...prev,
        dba_name: '',
      }))
    }
  }, [formData.filing_service_type])

  // Fetch delivery method fees from service management
  useEffect(() => {
    const fetchDeliveryMethodFees = async () => {
      if (
        formData.filing_service_type &&
        formData.jurisdiction &&
        formData.expedite_level
      ) {
        try {
          // Fetch fees for both Online and Mail delivery methods
          // Use entity_type and domestic_or_foreign if available, otherwise use null
          const [onlineResponse, mailResponse] = await Promise.all([
            fetch('/api/elite-registered-agent/calculate-fee', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                filing_type: formData.filing_service_type,
                jurisdiction: formData.jurisdiction,
                expedite_level: formData.expedite_level,
                delivery_method: DeliveryMethod.ONLINE,
                entity_type: formData.entity_type || null,
                domestic_or_foreign: formData.domestic_or_foreign || null,
                entity_name: formData.entity_name || null,
                client_id: selectedClientId || null,
              }),
            }),
            fetch('/api/elite-registered-agent/calculate-fee', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                filing_type: formData.filing_service_type,
                jurisdiction: formData.jurisdiction,
                expedite_level: formData.expedite_level,
                delivery_method: DeliveryMethod.MAIL,
                entity_type: formData.entity_type || null,
                domestic_or_foreign: formData.domestic_or_foreign || null,
                entity_name: formData.entity_name || null,
                client_id: selectedClientId || null,
              }),
            }),
          ])

          const onlineData = onlineResponse.ok ? await onlineResponse.json() : null
          const mailData = mailResponse.ok ? await mailResponse.json() : null

          setDeliveryMethodFees({
            online: onlineData?.stateFee || null,
            mail: mailData?.stateFee || null,
          })
        } catch (error) {
          console.error('Error fetching delivery method fees:', error)
          setDeliveryMethodFees({ online: null, mail: null })
        }
      } else {
        setDeliveryMethodFees({ online: null, mail: null })
      }
    }

    fetchDeliveryMethodFees()
  }, [
    formData.filing_service_type,
    formData.jurisdiction,
    formData.expedite_level,
    formData.entity_type,
    formData.domestic_or_foreign,
    selectedClientId,
  ])

  // Calculate fees when relevant fields change
  useEffect(() => {
    const calculateFees = async () => {
      if (
        formData.filing_service_type &&
        formData.jurisdiction &&
        formData.expedite_level &&
        formData.delivery_method
      ) {
        setCalculatingFees(true)
        try {
          const response = await fetch('/api/elite-registered-agent/calculate-fee', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              filing_type: formData.filing_service_type,
              jurisdiction: formData.jurisdiction,
              expedite_level: formData.expedite_level,
              delivery_method: formData.delivery_method,
              entity_type: formData.entity_type || null,
              domestic_or_foreign: formData.domestic_or_foreign || null,
              entity_name: formData.entity_name || null,
              client_id: selectedClientId || null,
            }),
          })

          if (response.ok) {
            const feeData = await response.json()
            setFees(feeData)
          } else {
            // Fee calculation failed - set to null to show $0.00
            setFees(null)
          }
        } catch (error) {
          console.error('Error calculating fees:', error)
          setFees(null)
        } finally {
          setCalculatingFees(false)
        }
      } else {
        // Not enough data to calculate fees
        setFees(null)
      }
    }

    calculateFees()
  }, [
    formData.filing_service_type,
    formData.jurisdiction,
    formData.expedite_level,
    formData.delivery_method,
    formData.entity_type,
    formData.domestic_or_foreign,
    formData.entity_name,
    selectedClientId,
  ])

  // Validate Step 1: Service Details
  const validateStep1 = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (!selectedClientId) {
      newErrors.client_id = 'Client is required'
    }
    if (!formData.filing_service_type) {
      newErrors.filing_service_type = 'Filing service type is required'
    }
    if (!formData.jurisdiction) {
      newErrors.jurisdiction = 'Jurisdiction is required'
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

  // Validate Step 2: Entity Info
  const validateStep2 = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (!formData.entity_name?.trim()) {
      newErrors.entity_name = 'Entity name is required'
    }
    if (!formData.entity_type) {
      newErrors.entity_type = 'Entity type is required'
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
      newErrors.billing_anchor_value = 'Billing date is required when Fixed Month/Day is selected'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Validate Step 3: Registration Details (no required fields, all optional)
  const validateStep3 = (): boolean => {
    return true
  }

  const validateForm = (): boolean => {
    return validateStep1() && validateStep2() && validateStep3()
  }

  const handleNext = () => {
    if (currentStep === 1 && validateStep1()) {
      setCurrentStep(2)
    } else if (currentStep === 2 && validateStep2()) {
      setCurrentStep(3)
    } else if (currentStep === 3 && validateStep3()) {
      setCurrentStep(4)
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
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
      
      // Clean up the payload - ALWAYS include task_id so we can see what's being sent
      const payload: any = {
        client_id: selectedClientId,
        entity_name: formData.entity_name,
        entity_type: formData.entity_type,
        jurisdiction: formData.jurisdiction,
        domestic_or_foreign: formData.domestic_or_foreign,
        started_ra_on: startedRaOn.toISOString(),
        filing_type: formData.filing_service_type,
        expedite_level: formData.expedite_level || ExpediteLevel.STANDARD,
        delivery_method: formData.delivery_method || DeliveryMethod.ONLINE,
        billing_anchor_type: formData.billing_anchor_type,
        billing_anchor_value: formData.billing_anchor_value || null,
        dba_name: formData.dba_name || null,
        notes: formData.notes || null,
        registration_number: formData.registration_number || null,
        effective_date: formData.effective_date || null,
        expiration_date: formData.expiration_date || null,
        // ALWAYS include task_id (even if empty) so backend can see it
        task_id: formData.task_id || null,
      }
      
      // Validate and clean up task_id
      console.log('[AddRAServiceClient] ===== TASK_ID CHECK BEFORE SUBMIT =====')
      console.log('[AddRAServiceClient] formData.task_id:', formData.task_id)
      console.log('[AddRAServiceClient] formData.task_id type:', typeof formData.task_id)
      console.log('[AddRAServiceClient] payload.task_id (before validation):', payload.task_id)
      
      // Clean up task_id - if it's an empty string, set to null
      if (payload.task_id === '' || payload.task_id === undefined) {
        payload.task_id = null
        console.log('[AddRAServiceClient] Set task_id to null (was empty/undefined)')
      } else if (payload.task_id) {
        const trimmedTaskId = String(payload.task_id).trim()
        if (trimmedTaskId.length > 0) {
          // Validate UUID format
          if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmedTaskId)) {
            payload.task_id = trimmedTaskId
            console.log('[AddRAServiceClient] ✅ Valid task_id in payload:', payload.task_id)
          } else {
            console.warn('[AddRAServiceClient] ⚠️ Invalid task_id format, but keeping in payload:', trimmedTaskId)
            payload.task_id = trimmedTaskId // Keep it, backend will validate
          }
        } else {
          payload.task_id = null
          console.log('[AddRAServiceClient] Set task_id to null (empty after trim)')
        }
      }
      
      console.log('[AddRAServiceClient] Final payload.task_id:', payload.task_id)
      console.log('[AddRAServiceClient] Final payload being sent:', JSON.stringify(payload, null, 2))
      console.log('[AddRAServiceClient] ===== END TASK_ID CHECK =====')
      
      const response = await fetch('/api/elite-registered-agent/ra-services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create RA service')
      }

      alert('✓ RA Service created successfully! Redirecting to billing page...')
      router.push('/billing')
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
    field: keyof CreateRAServiceInput | 'filing_service_type' | 'dba_name' | 'expedite_level' | 'delivery_method' | 'task_id',
    value: string | null | ExpediteLevel | DeliveryMethod | DomesticOrForeign | RABillingAnchorType | FilingType
  ) => {
    // Log task_id changes specifically
    if (field === 'task_id') {
      console.log('[AddRAServiceClient] handleChange - task_id:', value)
      console.log('[AddRAServiceClient] handleChange - value type:', typeof value)
      console.log('[AddRAServiceClient] handleChange - value length:', (value as string)?.length)
    }
    
    setFormData((prev) => {
      const updated = { ...prev, [field]: value }
      
      // Log after update for task_id
      if (field === 'task_id') {
        console.log('[AddRAServiceClient] Updated formData.task_id:', updated.task_id)
        console.log('[AddRAServiceClient] Full formData after update:', JSON.stringify(updated, null, 2))
      }
      
      // Auto-update domestic/foreign when jurisdiction changes
      if (field === 'jurisdiction' && value && client?.stateOfFormation) {
        updated.domestic_or_foreign = value === client.stateOfFormation ? DomesticOrForeign.DOMESTIC : DomesticOrForeign.FOREIGN
      }
      
      return updated
    })
    // Clear error for this field when user starts typing
    if (errors[field as string]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[field as string]
        return newErrors
      })
    }
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/company-licensing-management')}
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Company Licensing Management
          </button>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">New RA Service</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Create a new Registered Agent service for a client.
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-center gap-4">
            <div className={`flex items-center ${currentStep >= 1 ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`}>
              <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                currentStep >= 1 
                  ? 'bg-blue-600 border-blue-600 text-white' 
                  : 'border-gray-300 dark:border-gray-600'
              }`}>
                {currentStep > 1 ? '✓' : '1'}
              </div>
              <span className={`ml-2 font-medium ${currentStep === 1 ? 'text-blue-600 dark:text-blue-400' : ''}`}>
                Service Details
              </span>
            </div>
            <div className={`h-0.5 w-16 ${currentStep >= 2 ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`} />
            <div className={`flex items-center ${currentStep >= 2 ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`}>
              <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                currentStep >= 2 
                  ? 'bg-blue-600 border-blue-600 text-white' 
                  : 'border-gray-300 dark:border-gray-600'
              }`}>
                {currentStep > 2 ? '✓' : '2'}
              </div>
              <span className={`ml-2 font-medium ${currentStep === 2 ? 'text-blue-600 dark:text-blue-400' : ''}`}>
                Entity Info
              </span>
            </div>
            <div className={`h-0.5 w-16 ${currentStep >= 3 ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`} />
            <div className={`flex items-center ${currentStep >= 3 ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`}>
              <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                currentStep >= 3 
                  ? 'bg-blue-600 border-blue-600 text-white' 
                  : 'border-gray-300 dark:border-gray-600'
              }`}>
                {currentStep > 3 ? '✓' : '3'}
              </div>
              <span className={`ml-2 font-medium ${currentStep === 3 ? 'text-blue-600 dark:text-blue-400' : ''}`}>
                Registration Details
              </span>
            </div>
            <div className={`h-0.5 w-16 ${currentStep >= 4 ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`} />
            <div className={`flex items-center ${currentStep >= 4 ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`}>
              <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                currentStep >= 4 
                  ? 'bg-blue-600 border-blue-600 text-white' 
                  : 'border-gray-300 dark:border-gray-600'
              }`}>
                4
              </div>
              <span className={`ml-2 font-medium ${currentStep === 4 ? 'text-blue-600 dark:text-blue-400' : ''}`}>
                Review
              </span>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Card - Left Side */}
          <div className="lg:col-span-2">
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

              {/* Step 1: Service Details */}
              {currentStep === 1 && (
                <>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Service Details</h2>
              
              {/* Client Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Client <span className="text-red-500">*</span>
                </label>
                {clientsLoading ? (
                  <div className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    <span className="text-sm text-gray-500 dark:text-gray-400">Loading clients...</span>
                  </div>
                ) : (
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
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                      errors.client_id
                        ? 'border-red-500'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                    required
                    disabled={clientsLoading || clients.length === 0}
                  >
                    <option value="">Select a client...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
                {errors.client_id && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.client_id}
                  </p>
                )}
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {clientsLoading ? 'Loading client list...' : clients.length === 0 ? 'No clients available' : 'Select the client for this RA service'}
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
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                      errors.filing_service_type
                        ? 'border-red-500'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                  >
                    {Object.entries(FILING_TYPE_LABELS)
                      .filter(([value]) => value !== FilingType.DBA_TRADE_NAME)
                      .map(([value, label]) => {
                        const enumValue = value as FilingType
                        return (
                          <option key={enumValue} value={enumValue}>
                            {label as string}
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
                </div>
                {errors.expedite_level && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.expedite_level}
                  </p>
                )}
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Select the processing speed for the filing. This affects the state fee.
                </p>
              </div>

              {/* Task Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Related Task
                </label>
                <select
                  value={formData.task_id || ''}
                  onChange={(e) => handleChange('task_id', e.target.value)}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                    errors.task_id
                      ? 'border-red-500'
                      : 'border-gray-300 dark:border-gray-600'
                  }`}
                  disabled={loadingTasks}
                >
                  <option value="">Select a task (optional)...</option>
                  {tasks.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.name} {task.status ? `(${task.status.replace(/_/g, ' ')})` : ''}
                    </option>
                  ))}
                </select>
                {errors.task_id && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.task_id}
                  </p>
                )}
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Link this RA service to a Compliance Operations task (optional)
                </p>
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
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {deliveryMethodFees.online !== null 
                          ? `$${deliveryMethodFees.online.toFixed(2)}`
                          : 'No extra charge'}
                      </div>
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
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {deliveryMethodFees.mail !== null && deliveryMethodFees.online !== null
                          ? deliveryMethodFees.mail > deliveryMethodFees.online
                            ? `+$${(deliveryMethodFees.mail - deliveryMethodFees.online).toFixed(2)}`
                            : deliveryMethodFees.mail < deliveryMethodFees.online
                            ? `-$${(deliveryMethodFees.online - deliveryMethodFees.mail).toFixed(2)}`
                            : 'Same as Online'
                          : deliveryMethodFees.mail !== null
                          ? `$${deliveryMethodFees.mail.toFixed(2)}`
                          : '+$15.00'}
                      </div>
                    </div>
                  </label>
                </div>
                {errors.delivery_method && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.delivery_method}
                  </p>
                )}
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Select how the filing will be submitted to the state. This affects the state fee.
                </p>
              </div>

              {/* Jurisdiction */}
              <div>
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
                </>
              )}

              {/* Step 2: Entity Info */}
              {currentStep === 2 && (
                <>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Entity Info</h2>
              
              {/* Entity Name */}
              <div>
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
              <div>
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

              {/* Domestic or Foreign */}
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

                </>
              )}

              {/* Step 3: Registration Details */}
              {currentStep === 3 && (
                <>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Registration Details</h2>
                  
                  {/* Registration Number */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Registration Number (if available)
                    </label>
                    <input
                      type="text"
                      value={formData.registration_number || ''}
                      onChange={(e) => handleChange('registration_number', e.target.value)}
                      placeholder="Enter registration number..."
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  {/* Effective Date and Expiration Date */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Effective Date
                      </label>
                      <div className="relative">
                        <input
                          type="date"
                          value={formData.effective_date || ''}
                          onChange={(e) => handleChange('effective_date', e.target.value)}
                          className="w-full px-4 py-3 pl-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Expiration Date
                      </label>
                      <div className="relative">
                        <input
                          type="date"
                          value={formData.expiration_date || ''}
                          onChange={(e) => handleChange('expiration_date', e.target.value)}
                          className="w-full px-4 py-3 pl-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                      </div>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Leave expiration blank if ongoing
                      </p>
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
                      placeholder="Add any additional notes..."
                    />
                  </div>
                </>
              )}

              {/* Step 4: Review */}
              {currentStep === 4 && (
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Review Your Information</h2>
                  
                  <div className="space-y-4">
                    <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Service Details</h3>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Client:</span>
                          <span className="ml-2 text-gray-900 dark:text-white">{client?.name || 'Not selected'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Filing Service Type:</span>
                          <span className="ml-2 text-gray-900 dark:text-white">
                            {formData.filing_service_type ? FILING_TYPE_LABELS[formData.filing_service_type] : 'Not selected'}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Jurisdiction:</span>
                          <span className="ml-2 text-gray-900 dark:text-white">
                            {formData.jurisdiction ? US_STATES.find(s => s.code === formData.jurisdiction)?.name : 'Not selected'}
                          </span>
                        </div>
                            <div>
                              <span className="text-gray-500 dark:text-gray-400">Expedite Level:</span>
                              <span className="ml-2 text-gray-900 dark:text-white">
                                Standard
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-500 dark:text-gray-400">Delivery Method:</span>
                              <span className="ml-2 text-gray-900 dark:text-white">
                                {formData.delivery_method === DeliveryMethod.ONLINE ? 'Online / Electronic' : 'Mail Delivery'}
                              </span>
                            </div>
                      </div>
                    </div>

                    <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Entity Information</h3>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Entity Name:</span>
                          <span className="ml-2 text-gray-900 dark:text-white">{formData.entity_name || 'Not provided'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Entity Type:</span>
                          <span className="ml-2 text-gray-900 dark:text-white">{formData.entity_type || 'Not selected'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Domestic/Foreign:</span>
                          <span className="ml-2 text-gray-900 dark:text-white">
                            {formData.domestic_or_foreign === DomesticOrForeign.DOMESTIC ? 'Domestic' : 'Foreign'}
                          </span>
                        </div>
                        {formData.filing_service_type === FilingType.STATE_REGISTRATION && (
                          <>
                            <div>
                              <span className="text-gray-500 dark:text-gray-400">Started RA On:</span>
                              <span className="ml-2 text-gray-900 dark:text-white">
                                {typeof formData.started_ra_on === 'string' ? formData.started_ra_on : 
                                 formData.started_ra_on instanceof Date ? formData.started_ra_on.toISOString().split('T')[0] : 'Not provided'}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-500 dark:text-gray-400">Billing Anchor Type:</span>
                              <span className="ml-2 text-gray-900 dark:text-white">
                                {formData.billing_anchor_type === RABillingAnchorType.ANNIVERSARY ? 'Anniversary' :
                                 formData.billing_anchor_type === RABillingAnchorType.FIXED_MONTH_DAY ? 'Fixed Month/Day' : 'Annual Report'}
                              </span>
                            </div>
                            {formData.billing_anchor_type === 'FIXED_MONTH_DAY' && (
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Billing Date:</span>
                                <span className="ml-2 text-gray-900 dark:text-white">{formData.billing_anchor_value || 'Not provided'}</span>
                              </div>
                            )}
                          </>
                        )}
                        {formData.filing_service_type === FilingType.DBA_TRADE_NAME && formData.dba_name && (
                          <div>
                            <span className="text-gray-500 dark:text-gray-400">DBA Name:</span>
                            <span className="ml-2 text-gray-900 dark:text-white">{formData.dba_name}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Registration Details</h3>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        {formData.registration_number && (
                          <div>
                            <span className="text-gray-500 dark:text-gray-400">Registration Number:</span>
                            <span className="ml-2 text-gray-900 dark:text-white">{formData.registration_number}</span>
                          </div>
                        )}
                        {formData.effective_date && (
                          <div>
                            <span className="text-gray-500 dark:text-gray-400">Effective Date:</span>
                            <span className="ml-2 text-gray-900 dark:text-white">{formData.effective_date}</span>
                          </div>
                        )}
                        {formData.expiration_date && (
                          <div>
                            <span className="text-gray-500 dark:text-gray-400">Expiration Date:</span>
                            <span className="ml-2 text-gray-900 dark:text-white">{formData.expiration_date}</span>
                          </div>
                        )}
                        {formData.notes && (
                          <div className="col-span-2">
                            <span className="text-gray-500 dark:text-gray-400">Notes:</span>
                            <span className="ml-2 text-gray-900 dark:text-white">{formData.notes}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="bg-gray-50 dark:bg-gray-900 px-6 py-6 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <button
                type="button"
                onClick={() => router.push('/company-licensing-management')}
                className="px-6 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <div className="flex items-center gap-3">
                {currentStep > 1 && (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="px-6 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    Back
                  </button>
                )}
                {currentStep < 4 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-6 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
                  >
                    {submitting && (
                      <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    )}
                    <Plus className="w-4 h-4" />
                    {submitting ? 'Creating...' : 'Create RA Service'}
                  </button>
                )}
              </div>
            </div>
          </form>
            </div>
          </div>

          {/* ORDER SUMMARY Sidebar - Right Side */}
      <div className="lg:col-span-1">
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm sticky top-6">
          <div className="bg-blue-600 text-white px-6 py-4 rounded-t-lg">
            <h2 className="text-lg font-semibold">ORDER SUMMARY</h2>
          </div>
          <div className="p-6">
            {formData.filing_service_type && formData.jurisdiction && formData.expedite_level && formData.delivery_method ? (
              <div className="space-y-4">
                <div className="text-center py-4">
                  <div className="text-3xl font-bold text-gray-900 dark:text-white">
                    {calculatingFees ? (
                      <span className="text-sm">Calculating...</span>
                    ) : fees ? (
                      `$${fees.totalClientCharge.toFixed(2)}`
                    ) : (
                      '$0.00'
                    )}
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                    {FILING_TYPE_LABELS[formData.filing_service_type]}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {formData.jurisdiction} • Standard
                  </p>
                </div>
                <div className="border-t border-gray-200 dark:border-gray-700 pt-4 space-y-2">
                  <div className="text-sm font-semibold text-gray-900 dark:text-white mb-2">FEE BREAKDOWN</div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Service Fee</span>
                    <span className="text-gray-900 dark:text-white">
                      {fees ? `$${fees.eliteMargin.toFixed(2)}` : '$0.00'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">State Filing Fee</span>
                    <span className="text-gray-900 dark:text-white">
                      {fees ? `$${fees.stateFee.toFixed(2)}` : '$0.00'}
                    </span>
                  </div>
                  {fees?.feeBreakdown?.additionalFees && fees.feeBreakdown.additionalFees.length > 0 && (
                    <>
                      {fees.feeBreakdown.additionalFees.map((fee, index) => (
                        <div key={index} className="flex justify-between text-xs">
                          <span className="text-gray-500 dark:text-gray-400">{fee.description}</span>
                          <span className="text-gray-700 dark:text-gray-300">${fee.amount.toFixed(2)}</span>
                        </div>
                      ))}
                    </>
                  )}
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {formData.jurisdiction}
                  </div>
                  <div className="border-t border-gray-200 dark:border-gray-700 pt-2 flex justify-between">
                    <span className="font-semibold text-gray-900 dark:text-white">Total</span>
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {fees ? `$${fees.totalClientCharge.toFixed(2)}` : '$0.00'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                  <span>⏱</span>
                  <span>10-15 business days</span>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                  $0.00
                </div>
                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                    <span>ℹ️</span>
                    <span>Select a filing type and jurisdiction to see the fee breakdown.</span>
                  </div>
                </div>
              </div>
            )}
            <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
              <div className="text-sm font-medium text-gray-900 dark:text-white mb-1">Need help?</div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                Fees are based on the selected service type, jurisdiction, and processing speed. Contact support for custom pricing.
              </div>
            </div>
          </div>
        </div>
      </div>
        </div>
      </div>
    </div>
  )
}
