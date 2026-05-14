'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, X, Search, CheckCircle2, Plus, AlertCircle } from 'lucide-react'
import { FilingType, ExpediteLevel, DeliveryMethod, FILING_TYPE_LABELS, DomesticOrForeign } from '@/lib/types/elite-registered-agent'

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

interface DBAFormData {
  clientId: string
  clientName: string
  dbaName: string
  entityName: string
  entityType: string
  domesticOrForeign: DomesticOrForeign
  selectedStates: string[]
  registrationNumber: string
  effectiveDate: string
  expirationDate: string
  task_id: string
  notes: string
}


export default function DBAAddClient() {
  const router = useRouter()

  const [saving, setSaving] = useState(false)
  const [clients, setClients] = useState<Array<{ id: string; name: string }>>([])
  const [tasks, setTasks] = useState<Array<{ id: string; name: string; status: string; internalTaskType?: string }>>([])
  const [loadingTasks, setLoadingTasks] = useState(false)
  const [existingClientDBAs, setExistingClientDBAs] = useState<any[]>([])
  const [loadingClientDBAs, setLoadingClientDBAs] = useState(false)
  const [stateSearch, setStateSearch] = useState('')
  const [clientSearch, setClientSearch] = useState('')
  const [isClientDropdownOpen, setIsClientDropdownOpen] = useState(false)
  const clientDropdownRef = useRef<HTMLDivElement | null>(null)
  const [currentStep, setCurrentStep] = useState(1)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [expediteLevel, setExpediteLevel] = useState<ExpediteLevel>(ExpediteLevel.STANDARD)
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(DeliveryMethod.ONLINE)
  const [selectedJurisdiction, setSelectedJurisdiction] = useState<string>('')
  const [fees, setFees] = useState<Array<{
    stateCode: string
    stateName: string
    stateFee: number
    eliteMargin: number
    totalClientCharge: number
    feeBreakdown?: {
      baseFee: number
      additionalFees: Array<{ description: string; amount: number }>
      totalStateFee: number
    }
  }>>([])
  const [calculatingFees, setCalculatingFees] = useState(false)
  const [deliveryMethodFees, setDeliveryMethodFees] = useState<{
    online: number | null
    mail: number | null
  }>({ online: null, mail: null })

  const [formData, setFormData] = useState<DBAFormData>({
    clientId: '',
    clientName: '',
    dbaName: '',
    entityName: '',
    entityType: '',
    domesticOrForeign: DomesticOrForeign.DOMESTIC,
    selectedStates: [],
    registrationNumber: '',
    effectiveDate: '',
    expirationDate: '',
    task_id: '',
    notes: '',
  })

  useEffect(() => {
    const fetchClients = async () => {
      try {
        const response = await fetch('/api/clients')
        if (response.ok) {
          const data = await response.json()
          setClients(data || [])
        }
      } catch (error) {
        console.error('Error fetching clients:', error)
      }
    }
    fetchClients()
  }, [])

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

  useEffect(() => {
    const fetchClientDBAs = async () => {
      if (formData.clientId) {
        setLoadingClientDBAs(true)
        try {
          const response = await fetch(`/api/clients/${formData.clientId}/dbas`)
          if (response.ok) {
            const dbas = await response.json()
            setExistingClientDBAs(dbas || [])
          } else {
            setExistingClientDBAs([])
          }
        } catch (error) {
          console.error('Error fetching client DBAs:', error)
          setExistingClientDBAs([])
        } finally {
          setLoadingClientDBAs(false)
        }
      } else {
        setExistingClientDBAs([])
      }
    }
    fetchClientDBAs()
  }, [formData.clientId])

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (clientDropdownRef.current && !clientDropdownRef.current.contains(event.target as Node)) {
        setIsClientDropdownOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const filteredClients = useMemo(() => {
    if (!clientSearch) return clients
    const query = clientSearch.toLowerCase()
    return clients.filter(client =>
      client.name?.toLowerCase().includes(query)
    )
  }, [clients, clientSearch])

  const selectedTask = tasks.find(t => t.id === formData.task_id)
  const selectedTaskName = selectedTask ? `${selectedTask.name}${selectedTask.status ? ` (${selectedTask.status.replace(/_/g, ' ')})` : ''}` : null

  const filteredStates = useMemo(() => {
    if (!stateSearch) return US_STATES
    const query = stateSearch.toLowerCase()
    return US_STATES.filter(state =>
      state.code.toLowerCase().includes(query) ||
      state.name.toLowerCase().includes(query)
    )
  }, [stateSearch])

  // Validate Step 1: Service Details
  const validateStep1 = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (!formData.clientId) {
      newErrors.clientId = 'Client is required'
    }
    if (!formData.dbaName?.trim()) {
      newErrors.dbaName = 'DBA name is required'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Validate Step 2: Entity Info
  const validateStep2 = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (!formData.entityName?.trim()) {
      newErrors.entityName = 'Entity name is required'
    }
    if (!formData.entityType) {
      newErrors.entityType = 'Entity type is required'
    }
    if (!formData.domesticOrForeign) {
      newErrors.domesticOrForeign = 'Domestic or Foreign is required'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Validate Step 3: Registration Details
  const validateStep3 = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (formData.selectedStates.length === 0) {
      newErrors.selectedStates = 'At least one state is required'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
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

  // Calculate sample fees based on expedite level and delivery method for a specific state
  const calculateSampleFees = (stateCode: string, expedite: ExpediteLevel, delivery: DeliveryMethod): {
    stateCode: string
    stateName: string
    stateFee: number
    eliteMargin: number
    totalClientCharge: number
    feeBreakdown: {
      baseFee: number
      additionalFees: Array<{ description: string; amount: number }>
      totalStateFee: number
    }
  } => {
    const state = stateCode && stateCode !== 'N/A' ? US_STATES.find(s => s.code === stateCode) : null
    const stateName = state?.name || (stateCode && stateCode !== 'N/A' ? stateCode : 'General')
    
    // Base state fee for DBA registration (varies by state, using average)
    // You can customize this per state if needed
    const baseStateFee = 50.00
    
    // Expedite multipliers (only Standard now)
    let expediteMultiplier = 1.0
    let expediteFee = 0
    
    // Delivery method fees
    let deliveryFee = 0
    if (delivery === DeliveryMethod.MAIL) {
      deliveryFee = 15.00
    }
    
    const totalStateFee = (baseStateFee * expediteMultiplier) + deliveryFee
    const eliteMargin = Math.round(totalStateFee * 0.3 * 100) / 100 // 30% margin
    const totalClientCharge = totalStateFee + eliteMargin
    
    return {
      stateCode,
      stateName,
      stateFee: Math.round(totalStateFee * 100) / 100,
      eliteMargin: Math.round(eliteMargin * 100) / 100,
      totalClientCharge: Math.round(totalClientCharge * 100) / 100,
      feeBreakdown: {
        baseFee: baseStateFee,
        additionalFees: [
          ...(deliveryFee > 0 ? [{ description: 'Mail Delivery', amount: deliveryFee }] : []),
        ],
        totalStateFee: Math.round(totalStateFee * 100) / 100,
      },
    }
  }

  // Fetch delivery method fees from service management
  useEffect(() => {
    const fetchDeliveryMethodFees = async () => {
      // Use first selected state or selectedJurisdiction for fee calculation
      const stateToUse = formData.selectedStates.length > 0 
        ? formData.selectedStates[0] 
        : (selectedJurisdiction || null)
      
      if (
        formData.dbaName &&
        stateToUse &&
        expediteLevel &&
        formData.entityType &&
        formData.domesticOrForeign
      ) {
        try {
          // Fetch fees for both Online and Mail delivery methods
          const [onlineResponse, mailResponse] = await Promise.all([
            fetch('/api/elite-registered-agent/calculate-fee', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                filing_type: FilingType.DBA_TRADE_NAME,
                jurisdiction: stateToUse,
                expedite_level: expediteLevel,
                delivery_method: DeliveryMethod.ONLINE,
                entity_type: formData.entityType || null,
                domestic_or_foreign: formData.domesticOrForeign || null,
                dba_name: formData.dbaName,
                client_id: formData.clientId || null,
              }),
            }),
            fetch('/api/elite-registered-agent/calculate-fee', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                filing_type: FilingType.DBA_TRADE_NAME,
                jurisdiction: stateToUse,
                expedite_level: expediteLevel,
                delivery_method: DeliveryMethod.MAIL,
                entity_type: formData.entityType || null,
                domestic_or_foreign: formData.domesticOrForeign || null,
                dba_name: formData.dbaName,
                client_id: formData.clientId || null,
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
    formData.dbaName,
    formData.selectedStates,
    selectedJurisdiction,
    expediteLevel,
    formData.entityType,
    formData.domesticOrForeign,
    formData.clientId,
  ])

  // Calculate fees when relevant fields change
  useEffect(() => {
    const calculateFees = async () => {
      // Use selected states if available, otherwise use selectedJurisdiction
      const statesToCalculate = formData.selectedStates.length > 0 
        ? formData.selectedStates 
        : (selectedJurisdiction ? [selectedJurisdiction] : [])
      
      if (formData.dbaName && statesToCalculate.length > 0 && expediteLevel && deliveryMethod) {
        setCalculatingFees(true)
        try {
          // Calculate fees for each selected state
          const feesPromises = statesToCalculate.map(async (stateCode) => {
            try {
              const response = await fetch('/api/elite-registered-agent/calculate-fee', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  filing_type: FilingType.DBA_TRADE_NAME,
                  jurisdiction: stateCode,
                  expedite_level: expediteLevel,
                  delivery_method: deliveryMethod,
                  dba_name: formData.dbaName,
                  client_id: formData.clientId || null,
                  entity_type: formData.entityType || null,
                  domestic_or_foreign: formData.domesticOrForeign || null,
                }),
              })

              if (response.ok) {
                const feeData = await response.json()
                const state = US_STATES.find(s => s.code === stateCode)
                return {
                  stateCode,
                  stateName: state?.name || stateCode,
                  ...feeData,
                }
              } else {
                // Use sample fees if API doesn't return fees
                return calculateSampleFees(stateCode, expediteLevel, deliveryMethod)
              }
            } catch (error) {
              console.error(`Error calculating fees for ${stateCode}:`, error)
              // Use sample fees on error
              return calculateSampleFees(stateCode, expediteLevel, deliveryMethod)
            }
          })

          const calculatedFees = await Promise.all(feesPromises)
          setFees(calculatedFees)
        } catch (error) {
          console.error('Error calculating fees:', error)
          // Fallback to sample fees for all states
          const sampleFees = statesToCalculate.map(stateCode => 
            calculateSampleFees(stateCode, expediteLevel, deliveryMethod)
          )
          setFees(sampleFees)
        } finally {
          setCalculatingFees(false)
        }
      } else if (formData.dbaName && expediteLevel && deliveryMethod && formData.selectedStates.length === 0 && !selectedJurisdiction) {
        // Show sample fees for a single state even without jurisdiction
        const sampleFees = [calculateSampleFees('N/A', expediteLevel, deliveryMethod)]
        setFees(sampleFees)
      } else {
        setFees([])
      }
    }

    calculateFees()
  }, [formData.dbaName, selectedJurisdiction, formData.selectedStates, expediteLevel, deliveryMethod, formData.clientId, formData.entityType, formData.domesticOrForeign])

  const handleSave = async () => {
    if (!validateForm()) {
      return
    }

    setSaving(true)
    try {
      // Prepare fee information for each selected state
      // Match fees to selected states by state code
      const stateFees = formData.selectedStates.map(stateCode => {
        // Find the fee for this state
        const fee = fees.find(f => f.stateCode === stateCode)
        if (fee) {
          return {
            stateCode: fee.stateCode,
            stateName: fee.stateName,
            stateFee: fee.stateFee,
            eliteMargin: fee.eliteMargin,
            totalClientCharge: fee.totalClientCharge,
          }
        } else {
          // Fallback: calculate sample fee if not found
          const sampleFee = calculateSampleFees(stateCode, expediteLevel, deliveryMethod)
          return {
            stateCode: sampleFee.stateCode,
            stateName: sampleFee.stateName,
            stateFee: sampleFee.stateFee,
            eliteMargin: sampleFee.eliteMargin,
            totalClientCharge: sampleFee.totalClientCharge,
          }
        }
      })

      const response = await fetch('/api/dbas/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: formData.clientId,
          dbaName: formData.dbaName,
          stateJurisdictions: formData.selectedStates,
          registrationNumber: formData.registrationNumber || null,
          effectiveDate: formData.effectiveDate || null,
          expirationDate: formData.expirationDate || null,
          task_id: formData.task_id || null,
          notes: formData.notes || null,
          entityName: formData.entityName || null,
          entityType: formData.entityType || null,
          domesticOrForeign: formData.domesticOrForeign || null,
          expediteLevel: expediteLevel,
          deliveryMethod: deliveryMethod,
          stateFees: stateFees,
        }),
      })

      if (response.ok) {
        alert(`✓ DBA "${formData.dbaName}" created successfully! Redirecting to billing page...`)
        router.push('/billing')
      } else {
        const errorData = await response.json()
        setErrors({
          submit: errorData.error || 'Failed to create DBA',
        })
      }
    } catch (error) {
      console.error('Error creating DBA:', error)
      setErrors({
        submit: 'An error occurred while creating the DBA',
      })
    } finally {
      setSaving(false)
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
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">New DBA Registration</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Register a Doing Business As (DBA) name for a client.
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
              <form onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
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
                        <div className="relative" ref={clientDropdownRef}>
                <div
                  onClick={() => setIsClientDropdownOpen(!isClientDropdownOpen)}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white cursor-pointer flex items-center justify-between hover:border-blue-500 transition-colors"
                >
                  <span className={formData.clientName ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}>
                    {formData.clientName || 'Select a client...'}
                  </span>
                  <Search className="w-4 h-4 text-gray-400" />
                </div>
                {isClientDropdownOpen && (
                  <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    <div className="p-2 sticky top-0 bg-white dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                      <input
                        type="text"
                        placeholder="Search clients..."
                        value={clientSearch}
                        onChange={(e) => setClientSearch(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                    <div className="py-1">
                      {filteredClients.length === 0 ? (
                        <div className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">No clients found</div>
                      ) : (
                        filteredClients.map((client) => (
                          <button
                            key={client.id}
                            type="button"
                            onClick={() => {
                              setFormData({
                                ...formData,
                                clientId: client.id,
                                clientName: client.name,
                                dbaName: '',
                                selectedStates: [],
                                registrationNumber: '',
                              })
                              setIsClientDropdownOpen(false)
                              setClientSearch('')
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors text-sm"
                          >
                            {client.name}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
                        </div>
                        {errors.clientId && (
                          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                            {errors.clientId}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Select the client for this DBA registration
                        </p>
                      </div>

                      {/* DBA Name */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          DBA / Trade Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.dbaName}
                          onChange={(e) => {
                            const dbaName = e.target.value
                            const matchingDBA = existingClientDBAs.find(
                              dba => dba.dbaName.toLowerCase() === dbaName.toLowerCase()
                            )
                            
                            if (matchingDBA) {
                              setFormData({
                                ...formData,
                                dbaName: matchingDBA.dbaName,
                                selectedStates: matchingDBA.stateJurisdictions || [],
                                registrationNumber: matchingDBA.nmlsId || '',
                                notes: matchingDBA.notes || '',
                              })
                            } else {
                              setFormData({ ...formData, dbaName })
                            }
                          }}
                          placeholder="Enter the DBA or Trade Name"
                          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                            errors.dbaName
                              ? 'border-red-500'
                              : 'border-gray-300 dark:border-gray-600'
                          }`}
                        />
                        {errors.dbaName && (
                          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                            {errors.dbaName}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Enter the Doing Business As (DBA) or Trade Name to be registered.
                        </p>
                      </div>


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
                              checked={expediteLevel === ExpediteLevel.STANDARD}
                              onChange={(e) => setExpediteLevel(e.target.value as ExpediteLevel)}
                              className="text-blue-600 focus:ring-blue-500"
                            />
                            <div className="flex-1">
                              <div className="font-medium text-gray-900 dark:text-white">Standard</div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">10-15 business days</div>
                            </div>
                          </label>
                        </div>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Select the processing speed for the filing. This affects the state fee.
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
                              checked={deliveryMethod === DeliveryMethod.ONLINE}
                              onChange={(e) => setDeliveryMethod(e.target.value as DeliveryMethod)}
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
                              checked={deliveryMethod === DeliveryMethod.MAIL}
                              onChange={(e) => setDeliveryMethod(e.target.value as DeliveryMethod)}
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
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Select how the filing will be submitted to the state. This affects the state fee.
                        </p>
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
                          value={formData.entityName}
                          onChange={(e) => setFormData({ ...formData, entityName: e.target.value })}
                          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                            errors.entityName
                              ? 'border-red-500'
                              : 'border-gray-300 dark:border-gray-600'
                          }`}
                          placeholder="Enter entity name"
                        />
                        {errors.entityName && (
                          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                            {errors.entityName}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Enter the legal name of the entity
                        </p>
                      </div>

                      {/* Entity Type */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Entity Type <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={formData.entityType}
                          onChange={(e) => setFormData({ ...formData, entityType: e.target.value })}
                          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                            errors.entityType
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
                        {errors.entityType && (
                          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                            {errors.entityType}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Select the type of entity
                        </p>
                      </div>

                      {/* Domestic or Foreign */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Domestic or Foreign <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={formData.domesticOrForeign}
                          onChange={(e) => setFormData({ ...formData, domesticOrForeign: e.target.value as DomesticOrForeign })}
                          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                            errors.domesticOrForeign
                              ? 'border-red-500'
                              : 'border-gray-300 dark:border-gray-600'
                          }`}
                        >
                          <option value={DomesticOrForeign.DOMESTIC}>Domestic</option>
                          <option value={DomesticOrForeign.FOREIGN}>Foreign</option>
                        </select>
                        {errors.domesticOrForeign && (
                          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                            {errors.domesticOrForeign}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Select whether the entity is domestic or foreign
                        </p>
                      </div>
                    </>
                  )}

                  {/* Step 3: Registration Details */}
                  {currentStep === 3 && (
                    <>
                      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Registration Details</h2>
                      
                      {/* States Where DBA is Registered */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          States Where DBA is Registered <span className="text-red-500">*</span>
                        </label>
                        <div className="mb-4 flex items-center gap-3">
                          <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                              type="text"
                              placeholder="Search states..."
                              value={stateSearch}
                              onChange={(e) => setStateSearch(e.target.value)}
                              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setFormData({
                                ...formData,
                                selectedStates: filteredStates.map(s => s.code),
                              })
                            }}
                            className="px-4 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors text-sm font-medium"
                          >
                            Select All
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFormData({
                                ...formData,
                                selectedStates: [],
                              })
                            }}
                            className="px-4 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors text-sm font-medium"
                          >
                            Clear All
                          </button>
                        </div>
                        <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-4 max-h-96 overflow-y-auto bg-gray-50 dark:bg-gray-900/50">
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                            {filteredStates.map((state) => {
                              const isSelected = formData.selectedStates.includes(state.code)
                              return (
                                <label
                                  key={state.code}
                                  className={`flex items-center gap-2 cursor-pointer p-2 rounded-md transition-colors ${
                                    isSelected
                                      ? 'bg-blue-100 dark:bg-blue-900/30'
                                      : 'hover:bg-gray-100 dark:hover:bg-gray-800'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setFormData({
                                          ...formData,
                                          selectedStates: [...formData.selectedStates, state.code],
                                        })
                                      } else {
                                        setFormData({
                                          ...formData,
                                          selectedStates: formData.selectedStates.filter(s => s !== state.code),
                                        })
                                      }
                                    }}
                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                  />
                                  <span className="text-sm text-gray-700 dark:text-gray-300">
                                    <span className="font-medium">{state.code}</span>
                                    <span className="text-gray-500 dark:text-gray-400"> - </span>
                                    <span>{state.name}</span>
                                  </span>
                                </label>
                              )
                            })}
                          </div>
                        </div>
                        {errors.selectedStates && (
                          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                            {errors.selectedStates}
                          </p>
                        )}
                      </div>

                      {/* Registration Number */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Registration Number (if available)
                        </label>
                        <input
                          type="text"
                          value={formData.registrationNumber}
                          onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                          placeholder="Enter registration number..."
                          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      {/* Related Task */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Related Task
                        </label>
                        <select
                          value={formData.task_id || ''}
                          onChange={(e) => setFormData({ ...formData, task_id: e.target.value })}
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
                          Link this DBA registration to a Compliance Operations task (optional)
                        </p>
                      </div>

                      {/* Effective Date and Expiration Date */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Effective Date
                          </label>
                          <input
                            type="date"
                            value={formData.effectiveDate}
                            onChange={(e) => setFormData({ ...formData, effectiveDate: e.target.value })}
                            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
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
                          value={formData.notes}
                          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                          rows={4}
                          placeholder="Add any additional notes..."
                          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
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
                              <span className="ml-2 text-gray-900 dark:text-white">{formData.clientName || 'Not selected'}</span>
                            </div>
                            <div>
                              <span className="text-gray-500 dark:text-gray-400">DBA Name:</span>
                              <span className="ml-2 text-gray-900 dark:text-white">{formData.dbaName || 'Not provided'}</span>
                            </div>
                            <div>
                              <span className="text-gray-500 dark:text-gray-400">Jurisdiction (for fee calculation):</span>
                              <span className="ml-2 text-gray-900 dark:text-white">
                                {(() => {
                                  const jurisdiction = selectedJurisdiction || (formData.selectedStates.length > 0 ? formData.selectedStates[0] : '')
                                  return jurisdiction ? US_STATES.find(s => s.code === jurisdiction)?.name : 'Not selected'
                                })()}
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
                                {deliveryMethod === DeliveryMethod.ONLINE ? 'Online / Electronic' : 'Mail Delivery'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Entity Info</h3>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-gray-500 dark:text-gray-400">Entity Name:</span>
                              <span className="ml-2 text-gray-900 dark:text-white">{formData.entityName || 'Not provided'}</span>
                            </div>
                            <div>
                              <span className="text-gray-500 dark:text-gray-400">Entity Type:</span>
                              <span className="ml-2 text-gray-900 dark:text-white">{formData.entityType || 'Not selected'}</span>
                            </div>
                            <div>
                              <span className="text-gray-500 dark:text-gray-400">Domestic or Foreign:</span>
                              <span className="ml-2 text-gray-900 dark:text-white">
                                {formData.domesticOrForeign === DomesticOrForeign.DOMESTIC ? 'Domestic' : 'Foreign'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Registration Details</h3>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="col-span-2">
                              <span className="text-gray-500 dark:text-gray-400">States:</span>
                              <span className="ml-2 text-gray-900 dark:text-white">
                                {formData.selectedStates.length > 0 
                                  ? formData.selectedStates.map(code => US_STATES.find(s => s.code === code)?.name).join(', ')
                                  : 'No states selected'}
                              </span>
                            </div>
                            {formData.registrationNumber && (
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Registration Number:</span>
                                <span className="ml-2 text-gray-900 dark:text-white">{formData.registrationNumber}</span>
                              </div>
                            )}
                            {selectedTaskName && (
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Related Task:</span>
                                <span className="ml-2 text-gray-900 dark:text-white">{selectedTaskName}</span>
                              </div>
                            )}
                            {formData.effectiveDate && (
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Effective Date:</span>
                                <span className="ml-2 text-gray-900 dark:text-white">{formData.effectiveDate}</span>
                              </div>
                            )}
                            {formData.expirationDate && (
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Expiration Date:</span>
                                <span className="ml-2 text-gray-900 dark:text-white">{formData.expirationDate}</span>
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
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        className="px-6 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
                      >
                        {saving && (
                          <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        )}
                        <Plus className="w-4 h-4" />
                        {saving ? 'Creating...' : 'Create DBA Registration'}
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
                {formData.dbaName && expediteLevel && deliveryMethod ? (() => {
                  const totalStateFee = fees.reduce((sum, fee) => sum + fee.stateFee, 0)
                  const totalEliteMargin = fees.reduce((sum, fee) => sum + fee.eliteMargin, 0)
                  const totalClientCharge = fees.reduce((sum, fee) => sum + fee.totalClientCharge, 0)
                  const selectedStatesCount = formData.selectedStates.length || (selectedJurisdiction ? 1 : 0)
                  
                  return (
                    <div className="space-y-4">
                      <div className="text-center py-4">
                        <div className="text-3xl font-bold text-gray-900 dark:text-white">
                          {calculatingFees ? (
                            <span className="text-sm">Calculating...</span>
                          ) : fees.length > 0 ? (
                            `$${totalClientCharge.toFixed(2)}`
                          ) : (
                            '$0.00'
                          )}
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                          {FILING_TYPE_LABELS[FilingType.DBA_TRADE_NAME]}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {selectedStatesCount > 0 
                            ? `${selectedStatesCount} ${selectedStatesCount === 1 ? 'State' : 'States'} • Standard`
                            : 'Standard'
                          }
                        </p>
                      </div>
                      <div className="border-t border-gray-200 dark:border-gray-700 pt-4 space-y-2">
                        <div className="text-sm font-semibold text-gray-900 dark:text-white mb-2">FEE BREAKDOWN</div>
                        
                        {/* Show fees for each state */}
                        {fees.length > 0 && fees.map((stateFee, index) => (
                          <div key={stateFee.stateCode || index} className="mb-4 pb-4 border-b border-gray-200 dark:border-gray-700 last:border-b-0 last:pb-0 last:mb-0">
                            <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                              {stateFee.stateName || stateFee.stateCode || 'State'}
                            </div>
                            <div className="space-y-1 pl-2">
                              <div className="flex justify-between text-xs">
                                <span className="text-gray-500 dark:text-gray-400">State Filing Fee</span>
                                <span className="text-gray-700 dark:text-gray-300">${stateFee.stateFee.toFixed(2)}</span>
                              </div>
                              {stateFee.feeBreakdown?.additionalFees && stateFee.feeBreakdown.additionalFees.length > 0 && (
                                <>
                                  {stateFee.feeBreakdown.additionalFees.map((fee, feeIndex) => (
                                    <div key={feeIndex} className="flex justify-between text-xs">
                                      <span className="text-gray-500 dark:text-gray-400">{fee.description}</span>
                                      <span className="text-gray-700 dark:text-gray-300">${fee.amount.toFixed(2)}</span>
                                    </div>
                                  ))}
                                </>
                              )}
                              <div className="flex justify-between text-xs pt-1">
                                <span className="text-gray-600 dark:text-gray-400">Service Fee</span>
                                <span className="text-gray-700 dark:text-gray-300">${stateFee.eliteMargin.toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between text-xs font-medium pt-1">
                                <span className="text-gray-700 dark:text-gray-300">Subtotal</span>
                                <span className="text-gray-900 dark:text-white">${stateFee.totalClientCharge.toFixed(2)}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                        
                        {/* Total across all states */}
                        {fees.length > 1 && (
                          <div className="border-t border-gray-200 dark:border-gray-700 pt-2 mt-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600 dark:text-gray-400">Total Service Fee</span>
                              <span className="text-gray-900 dark:text-white">
                                ${totalEliteMargin.toFixed(2)}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600 dark:text-gray-400">Total State Filing Fee</span>
                              <span className="text-gray-900 dark:text-white">
                                ${totalStateFee.toFixed(2)}
                              </span>
                            </div>
                          </div>
                        )}
                        
                        <div className="border-t border-gray-200 dark:border-gray-700 pt-2 flex justify-between">
                          <span className="font-semibold text-gray-900 dark:text-white">Total</span>
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {fees.length > 0 ? `$${totalClientCharge.toFixed(2)}` : '$0.00'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <span>⏱</span>
                        <span>
                          10-15 business days
                        </span>
                      </div>
                    </div>
                  )
                })() : (
                  <div className="text-center py-8">
                    <div className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                      $0.00
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 mb-4">
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <span>ℹ️</span>
                        <span>Select a DBA name, expedite level, and delivery method to see the fee breakdown.</span>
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
