'use client'

import { useState, useMemo, useEffect, useRef, useCallback, Fragment } from 'react'
import { Plus, Edit, ChevronRight, X, Search, ChevronDown, Trash2, Loader2, ChevronUp, Save, Info, Upload } from 'lucide-react'
import { useClients } from '@/context/ClientContext'
import { useAuth } from '@/context/AuthContext'
import LicenseImportModal from './LicenseImportModal'

interface LicensingViewProps {
  clientId: string
}

// US States and District of Columbia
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

/**
 * Extract state code from license name
 * Handles: "Connecticut Mortgage Lender License" -> "CT", "Nevada Mortgage Company License" -> "NV"
 */
function extractStateFromLicenseName(licenseNameType: string): string | null {
  if (!licenseNameType) return null
  
  const upperName = licenseNameType.toUpperCase().trim()
  
  // Sort states by name length (longest first) to match multi-word states first
  // e.g., "District of Columbia" before "District", "New York" before "New"
  const sortedStates = [...US_STATES].sort((a, b) => {
    // Prioritize multi-word state names
    const aWords = a.name.split(' ').length
    const bWords = b.name.split(' ').length
    if (aWords !== bWords) return bWords - aWords
    return b.name.length - a.name.length
  })
  
  // Try to match state names anywhere in the license name
  for (const state of sortedStates) {
    const upperStateName = state.name.toUpperCase()
    const upperStateCode = state.code.toUpperCase()
    
    // Check if state name appears at the start (most common case)
    if (upperName.startsWith(upperStateName + ' ') || 
        upperName.startsWith(upperStateName + '-') ||
        upperName.startsWith(upperStateName + ':')) {
      return state.code
    }
    
    // Check if state code appears at the start
    if (upperName.startsWith(upperStateCode + ' ') ||
        upperName.startsWith(upperStateCode + '-') ||
        upperName.startsWith(upperStateCode + ':')) {
      return state.code
    }
    
    // Check if state name appears as a whole word anywhere (for edge cases)
    // Escape special regex characters in state name
    const escapedStateName = upperStateName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const stateNameRegex = new RegExp(`\\b${escapedStateName.replace(/\s+/g, '\\s+')}\\b`)
    if (stateNameRegex.test(upperName)) {
      return state.code
    }
  }
  
  return null
}

// License types data
const LICENSE_TYPES = [
  { value: 'alabama_consumer_credit_license', label: 'Alabama Consumer Credit License' },
  { value: 'alabama_mortgage_brokers_license', label: 'Alabama Mortgage Brokers License' },
  { value: 'alaska_mortgage_broker_lender_license', label: 'Alaska Mortgage Broker/Lender License' },
  { value: 'arizona_mortgage_banker_license', label: 'Arizona Mortgage Banker License' },
  { value: 'arizona_mortgage_broker_license', label: 'Arizona Mortgage Broker License' },
  { value: 'arkansas_combination_mortgage_banker_broker_servicer_license', label: 'Arkansas Combination Mortgage Banker-Broker-Servicer License' },
  { value: 'arkansas_mortgage_banker_license', label: 'Arkansas Mortgage Banker License' },
  { value: 'arkansas_mortgage_broker_license', label: 'Arkansas Mortgage Broker License' },
  { value: 'california_dfpi_financing_law_license', label: 'California - DFPI Financing Law License' },
  { value: 'california_dre_real_estate_corporation_license_mortgage_loan_originator_mlo_license_endorsement', label: 'California - DRE Real Estate Corporation License Mortgage Loan Originator (MLO) License Endorsement' },
  { value: 'colorado_mortgage_company_registration', label: 'Colorado Mortgage Company Registration' },
  { value: 'connecticut_mortgage_broker_license', label: 'Connecticut Mortgage Broker License' },
  { value: 'connecticut_mortgage_correspondent_lender_license', label: 'Connecticut Mortgage Correspondent Lender License' },
  { value: 'connecticut_mortgage_lender_license', label: 'Connecticut Mortgage Lender License' },
  { value: 'connecticut_mortgage_servicer_license', label: 'Connecticut Mortgage Servicer License' },
  { value: 'delaware_broker_license', label: 'Delaware Broker License' },
  { value: 'delaware_lender_license', label: 'Delaware Lender License' },
  { value: 'district_of_columbia_mortgage_broker_license', label: 'District of Columbia Mortgage Broker License' },
  { value: 'district_of_columbia_mortgage_dual_authority_license', label: 'District of Columbia Mortgage Dual Authority License' },
  { value: 'district_of_columbia_mortgage_lender_license', label: 'District of Columbia Mortgage Lender License' },
  { value: 'florida_mortgage_broker_license', label: 'Florida Mortgage Broker License' },
  { value: 'florida_mortgage_lender_license', label: 'Florida Mortgage Lender License' },
  { value: 'florida_mortgage_lender_servicer_license', label: 'Florida Mortgage Lender Servicer License' },
  { value: 'georgia_mortgage_broker_processor_license_registration', label: 'Georgia Mortgage Broker/Processor License/Registration' },
  { value: 'georgia_mortgage_lender_license', label: 'Georgia Mortgage Lender License' },
  { value: 'hawaii_mortgage_loan_originator_company_license', label: 'Hawaii Mortgage Loan Originator Company License' },
  { value: 'hawaii_mortgage_servicer_license', label: 'Hawaii Mortgage Servicer License' },
  { value: 'idaho_exempt_entity_registration', label: 'Idaho Exempt Entity Registration' },
  { value: 'idaho_money_transmitters', label: 'Idaho Money Transmitters' },
  { value: 'idaho_mortgage_broker_lender_license', label: 'Idaho Mortgage Broker/Lender License' },
  { value: 'idaho_regulated_lender_license', label: 'Idaho Regulated Lender License' },
  { value: 'illinois_exempt_entity_processor_registration', label: 'Illinois Exempt Entity Processor Registration' },
  { value: 'illinois_residential_mortgage_license', label: 'Illinois Residential Mortgage License' },
  { value: 'indiana_dfi_mortgage_lending_license', label: 'Indiana-DFI Mortgage Lending License' },
  { value: 'indiana_sos_loan_broker_license', label: 'Indiana-SOS Loan Broker License' },
  { value: 'indiana_sos_loan_processing_company_registration', label: 'Indiana-SOS Loan Processing Company Registration' },
  { value: 'iowa_mortgage_broker_license', label: 'Iowa Mortgage Broker License' },
  { value: 'kansas_mortgage_company_license', label: 'Kansas Mortgage Company License' },
  { value: 'kentucky_mortgage_broker_license', label: 'Kentucky Mortgage Broker License' },
  { value: 'kentucky_mortgage_company_license', label: 'Kentucky Mortgage Company License' },
  { value: 'louisiana_residential_mortgage_lending_license', label: 'Louisiana Residential Mortgage Lending License' },
  { value: 'maine_loan_broker_license', label: 'Maine Loan Broker License' },
  { value: 'maine_supervised_lender_license', label: 'Maine Supervised Lender License' },
  { value: 'maryland_mortgage_lender_license', label: 'Maryland Mortgage Lender License' },
  { value: 'massachusetts_mortgage_broker_license', label: 'Massachusetts Mortgage Broker License' },
  { value: 'massachusetts_mortgage_lender_license', label: 'Massachusetts Mortgage Lender License' },
  { value: 'michigan_1st_mortgage_broker_license', label: 'Michigan 1st Mortgage Broker License' },
  { value: 'michigan_1st_mortgage_broker_lender_license', label: 'Michigan 1st Mortgage Broker/Lender License' },
  { value: 'michigan_1st_mortgage_broker_lender_servicer_license', label: 'Michigan 1st Mortgage Broker/Lender/Servicer License' },
  { value: 'michigan_2nd_mortgage_broker_registrant', label: 'Michigan 2nd Mortgage Broker Registrant' },
  { value: 'michigan_2nd_mortgage_broker_lender_license', label: 'Michigan 2nd Mortgage Broker/Lender License' },
  { value: 'michigan_2nd_mortgage_broker_lender_registrant', label: 'Michigan 2nd Mortgage Broker/Lender Registrant' },
  { value: 'michigan_2nd_mortgage_broker_lender_servicer_license', label: 'Michigan 2nd Mortgage Broker/Lender/Servicer License' },
  { value: 'michigan_2nd_mortgage_broker_lender_servicer_registrant', label: 'Michigan 2nd Mortgage Broker/Lender/Servicer Registrant' },
  { value: 'minnesota_residential_mortgage_originator_license', label: 'Minnesota Residential Mortgage Originator License' },
  { value: 'mississippi_mortgage_broker_license', label: 'Mississippi Mortgage Broker License' },
  { value: 'mississippi_mortgage_lender_license', label: 'Mississippi Mortgage Lender License' },
  { value: 'missouri_mortgage_company_license', label: 'Missouri Mortgage Company License' },
  { value: 'montana_mortgage_broker_license', label: 'Montana Mortgage Broker License' },
  { value: 'montana_mortgage_lender_license', label: 'Montana Mortgage Lender License' },
  { value: 'nebraska_mortgage_banker_license', label: 'Nebraska Mortgage Banker License' },
  { value: 'nevada_mortgage_company_license', label: 'Nevada Mortgage Company License' },
  { value: 'new_hampshire_mortgage_banker_license', label: 'New Hampshire Mortgage Banker License' },
  { value: 'new_hampshire_mortgage_broker_license', label: 'New Hampshire Mortgage Broker License' },
  { value: 'new_jersey_residential_mortgage_broker_license', label: 'New Jersey Residential Mortgage Broker License' },
  { value: 'new_jersey_residential_mortgage_lender_license', label: 'New Jersey Residential Mortgage Lender License' },
  { value: 'new_mexico_mortgage_loan_company_license', label: 'New Mexico Mortgage Loan Company License' },
  { value: 'new_york_mortgage_banker_license', label: 'New York Mortgage Banker License' },
  { value: 'new_york_mortgage_broker_registration', label: 'New York Mortgage Broker Registration' },
  { value: 'north_carolina_mortgage_broker_license', label: 'North Carolina Mortgage Broker License' },
  { value: 'north_carolina_mortgage_lender_license', label: 'North Carolina Mortgage Lender License' },
  { value: 'north_carolina_reverse_mortgage_lender_license', label: 'North Carolina Reverse Mortgage Lender License' },
  { value: 'north_dakota_money_broker_license', label: 'North Dakota Money Broker License' },
  { value: 'north_dakota_residential_mortgage_lender', label: 'North Dakota Residential Mortgage Lender' },
  { value: 'ohio_residential_mortgage_lending_act_certificate_of_registration', label: 'Ohio Residential Mortgage Lending Act Certificate of Registration' },
  { value: 'ohio_third_party_processing_and_or_underwriting_company_exemption', label: 'Ohio Third Party Processing and/or Underwriting Company Exemption' },
  { value: 'oklahoma_mortgage_lender_license', label: 'Oklahoma Mortgage Lender License' },
  { value: 'oregon_mortgage_lending_license', label: 'Oregon Mortgage Lending License' },
  { value: 'pennsylvania_mortgage_broker_license', label: 'Pennsylvania Mortgage Broker License' },
  { value: 'rhode_island_lender_license', label: 'Rhode Island Lender License' },
  { value: 'rhode_island_loan_broker_license', label: 'Rhode Island Loan Broker License' },
  { value: 'south_carolina_mortgage_lender_servicer_license', label: 'South Carolina Mortgage Lender / Servicer License' },
  { value: 'south_carolina_dca_mortgage_broker_license', label: 'South Carolina-DCA Mortgage Broker License' },
  { value: 'south_dakota_mortgage_brokerage_license', label: 'South Dakota Mortgage Brokerage License' },
  { value: 'tennessee_mortgage_license', label: 'Tennessee Mortgage License' },
  { value: 'texas_auxiliary_mortgage_loan_activity_license', label: 'Texas Auxiliary Mortgage Loan Activity License' },
  { value: 'texas_financial_services_company_registration', label: 'Texas Financial Services Company Registration' },
  { value: 'texas_mortgage_banker_registration', label: 'Texas Mortgage Banker Registration' },
  { value: 'texas_mortgage_company_license', label: 'Texas Mortgage Company License' },
  { value: 'texas_regulated_lender_company_license', label: 'Texas Regulated Lender Company License' },
  { value: 'texas_residential_mortgage_loan_servicer_registration', label: 'Texas Residential Mortgage Loan Servicer Registration' },
  { value: 'utah_commercial_financing_registration', label: 'Utah Commercial Financing Registration' },
  { value: 'utah_consumer_credit_notification', label: 'Utah Consumer Credit Notification' },
  { value: 'utah_deferred_deposit_lender_registration', label: 'Utah Deferred Deposit Lender Registration' },
  { value: 'utah_escrow_agency_registration', label: 'Utah Escrow Agency Registration' },
  { value: 'utah_money_transmitter_license', label: 'Utah Money Transmitter License' },
  { value: 'utah_mortgage_entity_license', label: 'Utah Mortgage Entity License' },
  { value: 'utah_residential_first_mortgage_notification', label: 'Utah Residential First Mortgage Notification' },
  { value: 'utah_title_lender_registration', label: 'Utah Title Lender Registration' },
  { value: 'vermont_lender_license', label: 'Vermont Lender License' },
  { value: 'vermont_mortgage_broker_license', label: 'Vermont Mortgage Broker License' },
  { value: 'virginia_broker_license', label: 'Virginia Broker License' },
  { value: 'virginia_lender_license', label: 'Virginia Lender License' },
  { value: 'washington_consumer_loan_company_license', label: 'Washington Consumer Loan Company License' },
  { value: 'washington_mortgage_broker_license', label: 'Washington Mortgage Broker License' },
  { value: 'west_virginia_mortgage_broker_license', label: 'West Virginia Mortgage Broker License' },
  { value: 'west_virginia_mortgage_lender_license', label: 'West Virginia Mortgage Lender License' },
  { value: 'wisconsin_mortgage_banker_license', label: 'Wisconsin Mortgage Banker License' },
  { value: 'wisconsin_mortgage_broker_license', label: 'Wisconsin Mortgage Broker License' },
  { value: 'wyoming_mortgage_broker_license', label: 'Wyoming Mortgage Broker License' },
  { value: 'wyoming_mortgage_lender_broker_license', label: 'Wyoming Mortgage Lender/Broker License' },
]

interface CompanyLicense {
  id: string
  state: string
  licenseNameType: string
  licenseNumber: string
  status: 'Active' | 'Pending' | 'Expired' | 'Inactive'
  effective: string
  expires: string
  easeRA: boolean
  renewalStatus?: 'Approved' | 'Submitted' | 'Not Submitted' | null
  rawData?: Record<string, any> | null
}

interface RegisteredAgent {
  id: string
  state: string
  provider: string
  notes: string
  // Core identity
  entity_type?: string
  domestic_or_foreign?: string
  sos_entity_id?: string
  entity_status?: string
  formation_date?: string
  registration_date?: string
  registration_effective_date?: string
  fiscal_year_end_month?: number
  fiscal_year_end_day?: number
  initial_report_filed_date?: string
  last_annual_report_filed_date?: string
  last_tax_report_filed_date?: string
  // Cycles / elections / tax basis
  biennial_cycle_type?: string
  report_cycle_choice?: string
  tax_year_type?: string
}

export default function LicensingView({ clientId }: LicensingViewProps) {
  const { getClient } = useClients()
  const { user, isLoading: authLoading } = useAuth()
  const isClientViewer = !authLoading && user?.role === 'client_viewer'
  const client = getClient(clientId)
  const [licenses, setLicenses] = useState<CompanyLicense[]>([])
  const [registeredAgents, setRegisteredAgents] = useState<RegisteredAgent[]>([])
  const [isEasePrimaryRA, setIsEasePrimaryRA] = useState(true)
  const [handlesCompanyLicenseRenewals, setHandlesCompanyLicenseRenewals] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showAddLicenseModal, setShowAddLicenseModal] = useState(false)
  const [editingLicense, setEditingLicense] = useState<CompanyLicense | null>(null)
  const [viewingLicense, setViewingLicense] = useState<CompanyLicense | null>(null)
  const [formData, setFormData] = useState<Partial<CompanyLicense>>({
    state: '',
    licenseNameType: '',
    licenseNumber: '',
    status: 'Pending',
    effective: '',
    expires: '',
    easeRA: false,
    renewalStatus: null,
  })
  const [licenseSearchQuery, setLicenseSearchQuery] = useState('')
  const [isLicenseDropdownOpen, setIsLicenseDropdownOpen] = useState(false)
  const licenseDropdownRef = useRef<HTMLDivElement>(null)
  const [expandedState, setExpandedState] = useState<string | null>(null)
  const [editingRA, setEditingRA] = useState<Partial<RegisteredAgent> | null>(null)
  const [savingRA, setSavingRA] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)
  
  // Filter states
  const [filters, setFilters] = useState({
    state: '',
    licenseNameType: '',
    licenseNumber: '',
    status: 'Active', // Default to Active
    easeRA: '' as '' | 'Yes' | 'No',
    renewalStatus: '' as '' | 'Approved' | 'Submitted' | 'Not Submitted',
  })

  // Helper to parse fiscal year end from client notes
  const getFiscalYearEndFromClient = useMemo(() => {
    if (!client?.notes) return { month: undefined, day: undefined }
    try {
      const notesData = typeof client.notes === 'string' ? JSON.parse(client.notes) : client.notes
      return {
        month: notesData.fiscalYearEndMonth,
        day: notesData.fiscalYearEndDay,
      }
    } catch {
      return { month: undefined, day: undefined }
    }
  }, [client?.notes])

  // Fetch licenses function
  const fetchLicenses = useCallback(async () => {
    if (!clientId) return
    
    try {
      setLoading(true)
      const response = await fetch(`/api/clients/${clientId}/licenses?per_page=100`)
      if (response.ok) {
        const data = await response.json()
        // FastAPI returns PaginatedResponse {items: [...], total, page, per_page, total_pages}
        const items = Array.isArray(data) ? data : (data.items || [])
        console.log('Fetched licenses:', items.length, 'items')
        setLicenses(items)
      } else {
        const errorText = await response.text()
        console.error('Error fetching licenses:', response.status, response.statusText, errorText)
        setLicenses([])
      }
    } catch (error) {
      console.error('Error fetching licenses:', error)
      setLicenses([])
    } finally {
      setLoading(false)
    }
  }, [clientId])

  const fetchRegisteredAgents = useCallback(async () => {
    if (!clientId) return
    
    try {
      const response = await fetch(`/api/clients/${clientId}/registered-agents`)
      if (response.ok) {
        const data = await response.json()
        setRegisteredAgents(data || [])
      } else {
        console.error('Error fetching registered agents:', response.statusText)
        setRegisteredAgents([])
      }
    } catch (error) {
      console.error('Error fetching registered agents:', error)
      setRegisteredAgents([])
    }
  }, [clientId])

  const fetchLicensingSettings = useCallback(async () => {
    if (!clientId) return
    
    try {
      const response = await fetch(`/api/clients/${clientId}/licensing-settings`)
      if (response.ok) {
        const data = await response.json()
        setIsEasePrimaryRA(data.isEasePrimaryRA ?? true)
        setHandlesCompanyLicenseRenewals(data.handlesCompanyLicenseRenewals ?? false)
      }
    } catch (error) {
      console.error('Error fetching licensing settings:', error)
    }
  }, [clientId])

  const handleImportSuccess = useCallback(() => {
    fetchLicenses()
    fetchRegisteredAgents()
  }, [fetchLicenses, fetchRegisteredAgents])

  // Fetch data from API on mount
  useEffect(() => {
    if (clientId) {
      fetchLicenses()
      fetchRegisteredAgents()
      fetchLicensingSettings()
    }
  }, [clientId, fetchLicenses, fetchRegisteredAgents, fetchLicensingSettings])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (licenseDropdownRef.current && !licenseDropdownRef.current.contains(event.target as Node)) {
        setIsLicenseDropdownOpen(false)
      }
    }

    if (isLicenseDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isLicenseDropdownOpen])

  const handleAddLicense = () => {
    setEditingLicense(null)
    setFormData({
      state: '',
      licenseNameType: '',
      licenseNumber: '',
      status: 'Pending',
      effective: '',
      expires: '',
      easeRA: false,
      renewalStatus: handlesCompanyLicenseRenewals ? 'Not Submitted' : null,
    })
    setLicenseSearchQuery('')
    setIsLicenseDropdownOpen(false)
    setShowAddLicenseModal(true)
  }

  const handleEditLicense = (license: CompanyLicense) => {
    setEditingLicense(license)
    setFormData(license)
    setLicenseSearchQuery(license.licenseNameType || '')
    setIsLicenseDropdownOpen(false)
    setShowAddLicenseModal(true)
  }

  const handleSaveLicense = async () => {
    if (!formData.state || !formData.licenseNameType || !formData.licenseNumber || !formData.status) {
      alert('Please fill in all required fields')
      return
    }

    try {
      setSaving(true)
      
      if (editingLicense) {
        // Update existing license
        const response = await fetch(`/api/clients/${clientId}/licenses/${editingLicense.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(formData),
        })

        if (response.ok) {
          const updatedLicense = await response.json()
          setLicenses(licenses.map(l => l.id === editingLicense.id ? updatedLicense : l))
        } else {
          const errorData = await response.json().catch(() => ({}))
          alert(`Failed to update license: ${errorData.error || 'Unknown error'}`)
          return
        }
      } else {
        // Create new license
        const response = await fetch(`/api/clients/${clientId}/licenses`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(formData),
        })

        if (response.ok) {
          const newLicense = await response.json()
          setLicenses([newLicense, ...licenses])
        } else {
          const errorData = await response.json().catch(() => ({}))
          alert(`Failed to create license: ${errorData.error || 'Unknown error'}`)
          return
        }
      }

      setShowAddLicenseModal(false)
      setEditingLicense(null)
      setLicenseSearchQuery('')
      setIsLicenseDropdownOpen(false)
      setFormData({
        state: '',
        licenseNameType: '',
        licenseNumber: '',
        status: 'Pending',
        effective: '',
        expires: '',
        easeRA: false,
        renewalStatus: handlesCompanyLicenseRenewals ? 'Not Submitted' : null,
      })
    } catch (error) {
      console.error('Error saving license:', error)
      alert('Failed to save license. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteLicense = async (licenseId: string) => {
    if (!confirm('Are you sure you want to delete this license?')) {
      return
    }

    try {
      const response = await fetch(`/api/clients/${clientId}/licenses/${licenseId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setLicenses(licenses.filter(l => l.id !== licenseId))
      } else {
        const errorData = await response.json().catch(() => ({}))
        alert(`Failed to delete license: ${errorData.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error deleting license:', error)
      alert('Failed to delete license. Please try again.')
    }
  }

  const updateLicensingSettings = async (isEasePrimary: boolean) => {
    try {
      const response = await fetch(`/api/clients/${clientId}/licensing-settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isEasePrimaryRA: isEasePrimary }),
      })

      if (!response.ok) {
        console.error('Failed to update licensing settings')
        // Revert on error
        setIsEasePrimaryRA(!isEasePrimary)
      }
    } catch (error) {
      console.error('Error updating licensing settings:', error)
      // Revert on error
      setIsEasePrimaryRA(!isEasePrimary)
    }
  }

  const handleExpandState = (state: string) => {
    if (expandedState === state) {
      setExpandedState(null)
      setEditingRA(null)
    } else {
      setExpandedState(state)
      // Find existing registered agent for this state or create new
      const existingAgent = registeredAgents.find(ra => ra.state === state)
      
      // Auto-determine domestic_or_foreign based on state of formation
      let autoDomesticOrForeign = existingAgent?.domestic_or_foreign || ''
      if (client?.stateOfFormation) {
        if (client.stateOfFormation === state) {
          autoDomesticOrForeign = 'Domestic'
        } else {
          autoDomesticOrForeign = 'Foreign'
        }
      }
      
      // Get fiscal year end from client notes
      const fiscalYearEnd = getFiscalYearEndFromClient
      
      // Format establishedDate for date input (YYYY-MM-DD)
      let formattedFormationDate = existingAgent?.formation_date || ''
      if (client?.establishedDate && !existingAgent?.formation_date) {
        try {
          const date = new Date(client.establishedDate)
          if (!isNaN(date.getTime())) {
            formattedFormationDate = date.toISOString().split('T')[0] ?? ''
          }
        } catch {
          // Keep empty if date parsing fails
        }
      }
      
      setEditingRA({
        state: state,
        provider: existingAgent?.provider || '',
        notes: existingAgent?.notes || '',
        id: existingAgent?.id,
        // Core identity - auto-populate from client Overview
        entity_type: existingAgent?.entity_type || client?.entityType || '',
        domestic_or_foreign: autoDomesticOrForeign,
        sos_entity_id: existingAgent?.sos_entity_id || '',
        entity_status: existingAgent?.entity_status || 'Active',
        formation_date: formattedFormationDate,
        registration_date: existingAgent?.registration_date || '',
        registration_effective_date: existingAgent?.registration_effective_date || '',
        fiscal_year_end_month: existingAgent?.fiscal_year_end_month || fiscalYearEnd.month,
        fiscal_year_end_day: existingAgent?.fiscal_year_end_day || fiscalYearEnd.day,
        initial_report_filed_date: existingAgent?.initial_report_filed_date || '',
        last_annual_report_filed_date: existingAgent?.last_annual_report_filed_date || '',
        last_tax_report_filed_date: existingAgent?.last_tax_report_filed_date || '',
        // Cycles / elections / tax basis
        biennial_cycle_type: existingAgent?.biennial_cycle_type || '',
        report_cycle_choice: existingAgent?.report_cycle_choice || '',
        tax_year_type: existingAgent?.tax_year_type || '',
      })
    }
  }

  const handleSaveRA = async () => {
    if (!editingRA) return

    try {
      setSavingRA(true)

      if (editingRA.id) {
        // Update existing registered agent
        const response = await fetch(`/api/clients/${clientId}/registered-agents/${editingRA.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            provider: editingRA.provider || '',
            notes: editingRA.notes,
            entity_type: editingRA.entity_type,
            domestic_or_foreign: editingRA.domestic_or_foreign,
            sos_entity_id: editingRA.sos_entity_id,
            entity_status: editingRA.entity_status,
            formation_date: editingRA.formation_date,
            registration_date: editingRA.registration_date,
            registration_effective_date: editingRA.registration_effective_date,
            fiscal_year_end_month: editingRA.fiscal_year_end_month,
            fiscal_year_end_day: editingRA.fiscal_year_end_day,
            initial_report_filed_date: editingRA.initial_report_filed_date,
            last_annual_report_filed_date: editingRA.last_annual_report_filed_date,
            last_tax_report_filed_date: editingRA.last_tax_report_filed_date,
            biennial_cycle_type: editingRA.biennial_cycle_type,
            report_cycle_choice: editingRA.report_cycle_choice,
            tax_year_type: editingRA.tax_year_type,
          }),
        })

        if (response.ok) {
          const updatedAgent = await response.json()
          setRegisteredAgents(registeredAgents.map(ra => ra.id === editingRA.id ? updatedAgent : ra))
          setExpandedState(null)
          setEditingRA(null)
        } else {
          const errorData = await response.json().catch(() => ({}))
          alert(`Failed to update registered agent: ${errorData.error || 'Unknown error'}`)
        }
      } else {
        // Create new registered agent
        const response = await fetch(`/api/clients/${clientId}/registered-agents`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            state: editingRA.state,
            provider: editingRA.provider || '',
            notes: editingRA.notes,
            entity_type: editingRA.entity_type,
            domestic_or_foreign: editingRA.domestic_or_foreign,
            sos_entity_id: editingRA.sos_entity_id,
            entity_status: editingRA.entity_status,
            formation_date: editingRA.formation_date,
            registration_date: editingRA.registration_date,
            registration_effective_date: editingRA.registration_effective_date,
            fiscal_year_end_month: editingRA.fiscal_year_end_month,
            fiscal_year_end_day: editingRA.fiscal_year_end_day,
            initial_report_filed_date: editingRA.initial_report_filed_date,
            last_annual_report_filed_date: editingRA.last_annual_report_filed_date,
            last_tax_report_filed_date: editingRA.last_tax_report_filed_date,
            biennial_cycle_type: editingRA.biennial_cycle_type,
            report_cycle_choice: editingRA.report_cycle_choice,
            tax_year_type: editingRA.tax_year_type,
          }),
        })

        if (response.ok) {
          const newAgent = await response.json()
          setRegisteredAgents([...registeredAgents, newAgent])
          setExpandedState(null)
          setEditingRA(null)
        } else {
          const errorData = await response.json().catch(() => ({}))
          alert(`Failed to create registered agent: ${errorData.error || 'Unknown error'}`)
        }
      }
    } catch (error) {
      console.error('Error saving registered agent:', error)
      alert('Failed to save registered agent. Please try again.')
    } finally {
      setSavingRA(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
      case 'Expired':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      case 'Inactive':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }

  // Get unique registered agents only (no duplicates, no license-based states)
  const uniqueStatesForRATable = useMemo(() => {
    // Only show states that actually have registered agents
    // Remove duplicates by state (keep first occurrence)
    const seenStates = new Set<string>()
    return registeredAgents.filter(agent => {
      if (seenStates.has(agent.state)) {
        return false // Skip duplicate states
      }
      seenStates.add(agent.state)
      return true
    })
  }, [registeredAgents])

  // Helper function to normalize state to state code
  const normalizeStateToCode = (state: string | null | undefined): string | null => {
    if (!state) return null
    
    const upperState = state.toUpperCase().trim()
    
    // Check if it's already a state code (2 letters)
    if (upperState.length === 2) {
      const stateObj = US_STATES.find(s => s.code.toUpperCase() === upperState)
      if (stateObj) return stateObj.code
    }
    
    // Check if it's a state name
    const stateObj = US_STATES.find(s => 
      s.name.toUpperCase() === upperState || 
      s.code.toUpperCase() === upperState
    )
    
    return stateObj ? stateObj.code : null
  }

  // Filter licenses based on filter criteria
  const filteredLicenses = useMemo(() => {
    return licenses.filter(license => {
      // Filter by state - use extracted state from license name for accuracy
      if (filters.state) {
        // Try to extract state from license name first (most accurate)
        const extractedState = extractStateFromLicenseName(license.licenseNameType)
        // Fall back to license.state if extraction fails
        const stateToCheck = extractedState || license.state
        
        // Normalize both values to state codes for comparison
        const normalizedStateToCheck = normalizeStateToCode(stateToCheck)
        const normalizedFilterState = normalizeStateToCode(filters.state)
        
        // Only show license if states match
        if (!normalizedStateToCheck || !normalizedFilterState || normalizedStateToCheck !== normalizedFilterState) {
          return false
        }
      }
      
      // Filter by license name/type (case-insensitive search)
      if (filters.licenseNameType) {
        const searchTerm = filters.licenseNameType.toLowerCase()
        if (!license.licenseNameType.toLowerCase().includes(searchTerm)) {
          return false
        }
      }
      
      // Filter by license number (case-insensitive search)
      if (filters.licenseNumber) {
        const searchTerm = filters.licenseNumber.toLowerCase()
        if (!license.licenseNumber.toLowerCase().includes(searchTerm)) {
          return false
        }
      }
      
      // Filter by status
      if (filters.status && license.status !== filters.status) {
        return false
      }
      
      // Filter by EASE RA
      if (filters.easeRA) {
        const hasEaseRA = license.easeRA
        if (filters.easeRA === 'Yes' && !hasEaseRA) {
          return false
        }
        if (filters.easeRA === 'No' && hasEaseRA) {
          return false
        }
      }
      
      // Filter by renewal status
      if (filters.renewalStatus && license.renewalStatus !== filters.renewalStatus) {
        return false
      }
      
      return true
    })
  }, [licenses, filters])

  // Map state codes to state name patterns used in license type values
  const getStatePattern = (stateCode: string): string[] => {
    const stateMap: Record<string, string[]> = {
      'AL': ['alabama'],
      'AK': ['alaska'],
      'AZ': ['arizona'],
      'AR': ['arkansas'],
      'CA': ['california'],
      'CO': ['colorado'],
      'CT': ['connecticut'],
      'DE': ['delaware'],
      'DC': ['district_of_columbia', 'district of columbia'],
      'FL': ['florida'],
      'GA': ['georgia'],
      'HI': ['hawaii'],
      'ID': ['idaho'],
      'IL': ['illinois'],
      'IN': ['indiana'],
      'IA': ['iowa'],
      'KS': ['kansas'],
      'KY': ['kentucky'],
      'LA': ['louisiana'],
      'ME': ['maine'],
      'MD': ['maryland'],
      'MA': ['massachusetts'],
      'MI': ['michigan'],
      'MN': ['minnesota'],
      'MS': ['mississippi'],
      'MO': ['missouri'],
      'MT': ['montana'],
      'NE': ['nebraska'],
      'NV': ['nevada'],
      'NH': ['new_hampshire', 'new hampshire'],
      'NJ': ['new_jersey', 'new jersey'],
      'NM': ['new_mexico', 'new mexico'],
      'NY': ['new_york', 'new york'],
      'NC': ['north_carolina', 'north carolina'],
      'ND': ['north_dakota', 'north dakota'],
      'OH': ['ohio'],
      'OK': ['oklahoma'],
      'OR': ['oregon'],
      'PA': ['pennsylvania'],
      'RI': ['rhode_island', 'rhode island'],
      'SC': ['south_carolina', 'south carolina'],
      'SD': ['south_dakota', 'south dakota'],
      'TN': ['tennessee'],
      'TX': ['texas'],
      'UT': ['utah'],
      'VT': ['vermont'],
      'VA': ['virginia'],
      'WA': ['washington'],
      'WV': ['west_virginia', 'west virginia'],
      'WI': ['wisconsin'],
      'WY': ['wyoming'],
    }
    return stateMap[stateCode] || []
  }

  // Filter license types based on selected state and search query
  const filteredLicenseTypes = useMemo(() => {
    let filtered = LICENSE_TYPES

    // Filter by state if selected
    if (formData.state) {
      const statePatterns = getStatePattern(formData.state)
      
      // Build list of all state patterns that can start a license value
      const allStateStartPatterns = [
        'alabama', 'alaska', 'arizona', 'arkansas', 'california', 'colorado', 
        'connecticut', 'delaware', 'district_of_columbia', 'district of columbia',
        'florida', 'georgia', 'hawaii', 'idaho', 'illinois', 'indiana', 'iowa',
        'kansas', 'kentucky', 'louisiana', 'maine', 'maryland', 'massachusetts',
        'michigan', 'minnesota', 'mississippi', 'missouri', 'montana', 'nebraska',
        'nevada', 'new_hampshire', 'new hampshire', 'new_jersey', 'new jersey',
        'new_mexico', 'new mexico', 'new_york', 'new york', 'north_carolina',
        'north carolina', 'north_dakota', 'north dakota', 'ohio', 'oklahoma',
        'oregon', 'pennsylvania', 'rhode_island', 'rhode island', 'south_carolina',
        'south carolina', 'south_dakota', 'south dakota', 'tennessee', 'texas',
        'utah', 'vermont', 'virginia', 'washington', 'west_virginia', 'west virginia',
        'wisconsin', 'wyoming'
      ]
      
      filtered = filtered.filter(license => {
        const licenseValue = license.value.toLowerCase()
        const licenseLabel = license.label.toLowerCase()
        
        // Check if license matches selected state patterns
        const matchesState = statePatterns.some(pattern => 
          licenseValue.startsWith(pattern + '_') || licenseValue.startsWith(pattern + ' ') ||
          licenseLabel.toLowerCase().includes(US_STATES.find(s => s.code === formData.state)?.name.toLowerCase() || '')
        )
        
        // Check if license is generic (doesn't start with any state name)
        const isGeneric = !allStateStartPatterns.some(pattern => 
          licenseValue.startsWith(pattern + '_') || licenseValue.startsWith(pattern + ' ')
        )
        
        return matchesState || isGeneric
      })
    }

    // Filter by search query if provided
    if (licenseSearchQuery) {
      const query = licenseSearchQuery.toLowerCase()
      filtered = filtered.filter(license => 
        license.label.toLowerCase().includes(query) ||
        license.value.toLowerCase().includes(query)
      )
    }

    return filtered
  }, [formData.state, licenseSearchQuery])

  // Get the selected license label
  const selectedLicenseLabel = useMemo(() => {
    if (!formData.licenseNameType) return ''
    const license = LICENSE_TYPES.find(l => l.value === formData.licenseNameType || l.label === formData.licenseNameType)
    return license ? license.label : formData.licenseNameType
  }, [formData.licenseNameType])

  const handleLicenseSelect = (licenseValue: string, licenseLabel: string) => {
    setFormData({ ...formData, licenseNameType: licenseLabel })
    setLicenseSearchQuery('')
    setIsLicenseDropdownOpen(false)
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Licensing</h2>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Manage licensing information for this client</p>
      </div>

      {/* Import Modal */}
      <LicenseImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        clientId={clientId}
        currentLicenses={licenses}
        existingRAStates={Array.from(new Set(registeredAgents.map(ra => ra.state)))}
        onSuccess={handleImportSuccess}
      />

      {/* COMPANY LICENSES Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md mb-6">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white uppercase">Company Licenses</h3>
            {!isClientViewer && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowImportModal(true)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#3b82f6] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload Excel</span>
                </button>
                <button
                  onClick={handleAddLicense}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#3b82f6] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Company License</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Filters */}
        {!loading && licenses.length > 0 && (
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {/* State Filter */}
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  State
                </label>
                <select
                  value={filters.state}
                  onChange={(e) => setFilters({ ...filters, state: e.target.value })}
                  disabled={isClientViewer}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="">All States</option>
                  {Array.from(new Set(licenses.map(l => l.state))).sort().map(state => (
                    <option key={state} value={state}>
                      {US_STATES.find(s => s.code === state)?.name || state}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Status
                </label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  disabled={isClientViewer}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  <option value="Expired">Expired</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              {/* License Name/Type Filter */}
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  License Type
                </label>
                <input
                  type="text"
                  value={filters.licenseNameType}
                  onChange={(e) => setFilters({ ...filters, licenseNameType: e.target.value })}
                  placeholder="Search type..."
                  disabled={isClientViewer}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              {/* License Number Filter */}
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  License #
                </label>
                <input
                  type="text"
                  value={filters.licenseNumber}
                  onChange={(e) => setFilters({ ...filters, licenseNumber: e.target.value })}
                  placeholder="Search number..."
                  disabled={isClientViewer}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              {/* EASE RA Filter */}
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  EASE RA?
                </label>
                <select
                  value={filters.easeRA}
                  onChange={(e) => setFilters({ ...filters, easeRA: e.target.value as '' | 'Yes' | 'No' })}
                  disabled={isClientViewer}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="">All</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>

              {/* Renewal Status Filter */}
              {handlesCompanyLicenseRenewals && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Renewal Status
                  </label>
                  <select
                    value={filters.renewalStatus}
                    onChange={(e) => setFilters({ ...filters, renewalStatus: e.target.value as '' | 'Approved' | 'Submitted' | 'Not Submitted' })}
                    disabled={isClientViewer}
                    className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">All</option>
                    <option value="Approved">Approved</option>
                    <option value="Submitted">Submitted</option>
                    <option value="Not Submitted">Not Submitted</option>
                  </select>
                </div>
              )}

              {/* Clear Filters Button */}
              {!isClientViewer && (
                <div className="flex items-end">
                  <button
                    onClick={() => setFilters({
                      state: '',
                      licenseNameType: '',
                      licenseNumber: '',
                      status: 'Active', // Reset to default
                      easeRA: '',
                      renewalStatus: '',
                    })}
                    className="w-full px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>
            {filteredLicenses.length !== licenses.length && (
              <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                Showing {filteredLicenses.length} of {licenses.length} licenses
              </div>
            )}
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">Loading licenses...</p>
          </div>
        ) : licenses.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-gray-600 dark:text-gray-400 mb-4">No licenses added yet</p>
            {!isClientViewer && (
              <button
                onClick={handleAddLicense}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
              >
                Add First License
              </button>
            )}
          </div>
        ) : filteredLicenses.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-gray-600 dark:text-gray-400 mb-4">No licenses match the current filters</p>
            {!isClientViewer && (
              <button
                onClick={() => setFilters({
                  state: '',
                  licenseNameType: '',
                  licenseNumber: '',
                  status: 'Active',
                  easeRA: '',
                  renewalStatus: '',
                })}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  State
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  License Name/Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  License #
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Effective
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Expires
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  EASE RA?
                </th>
                {handlesCompanyLicenseRenewals && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Renewal Status
                  </th>
                )}
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredLicenses.map((license) => (
                <tr 
                  key={license.id}
                  onClick={() => setViewingLicense(license)}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                    {extractStateFromLicenseName(license.licenseNameType) || license.state}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {license.licenseNameType}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {license.licenseNumber}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(license.status)}`}>
                      {license.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {license.effective}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {license.expires}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {license.easeRA ? 'Yes' : 'No'}
                  </td>
                  {handlesCompanyLicenseRenewals && (
                    <td className="px-6 py-4 whitespace-nowrap">
                      {license.renewalStatus ? (
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          license.renewalStatus === 'Approved' 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                            : license.renewalStatus === 'Submitted'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
                            : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                        }`}>
                          {license.renewalStatus}
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400 dark:text-gray-500">-</span>
                      )}
                    </td>
                  )}
                  <td className="px-6 py-4 whitespace-nowrap text-sm" onClick={(e) => e.stopPropagation()}>
                    {!isClientViewer && (
                      <div className="flex items-center gap-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleEditLicense(license)
                          }}
                          className="flex items-center gap-1 text-[#3b82f6] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                        >
                          <span>Edit</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteLicense(license.id)
                          }}
                          className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
                          title="Delete license"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </div>

      {/* Registered Agent Summary Card */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white uppercase">Registered Agent Summary</h3>
        </div>
        <div className="p-6 space-y-6">
          {/* RA by State Table */}
          <div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-48">
                      State
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Notes
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {uniqueStatesForRATable.map((agent) => {
                    const isExpanded = expandedState === agent.state
                    return (
                      <Fragment key={agent.id}>
                        <tr 
                          className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer"
                          onClick={() => handleExpandState(agent.state)}
                        >
                          <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white w-48">
                            <div className="flex items-center gap-2">
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4 text-gray-400" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-gray-400" />
                              )}
                              {US_STATES.find(s => s.code === agent.state)?.name || agent.state}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                            {agent.notes || '-'}
                          </td>
                        </tr>
                        {isExpanded && editingRA && editingRA.state === agent.state && (
                          <tr className="bg-gray-50 dark:bg-gray-900/50">
                            <td colSpan={2} className="px-4 py-4">
                              <div className="space-y-4">
                                {/* Core Identity Section */}
                                <div className="border-t border-gray-200 dark:border-gray-700 pt-6 mt-6">
                                  <div className="mb-6">
                                    <h5 className="text-base font-semibold text-gray-900 dark:text-white mb-2">Core Identity</h5>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                      Essential entity information for registered agent services. Fields marked with indicators are automatically populated from the client Overview.
                                    </p>
                                  </div>
                                  
                                  {/* Entity Information Group */}
                                  <div className="mb-6">
                                    <h6 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">Entity Information</h6>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                                    <div className="flex flex-col">
                                      <div className="mb-2 min-h-[1.75rem] flex items-center gap-2 flex-wrap">
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                          Domestic or Foreign
                                        </label>
                                        {client?.stateOfFormation && editingRA?.state && (
                                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300 whitespace-nowrap">
                                            {client.stateOfFormation === editingRA.state ? 'Domestic' : 'Foreign'} (formed in {client.stateOfFormation})
                                          </span>
                                        )}
                                        <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-gray-900 dark:border-b-gray-800"></div>
                                            Auto-determined by comparing State of Formation ({client?.stateOfFormation || 'not set'}) with this state ({editingRA?.state || 'current'}). "Domestic" if formed in this state, "Foreign" if qualified/registered from another state
                                          </div>
                                        </div>
                                      </div>
                                      <select
                                        value={editingRA.domestic_or_foreign || ''}
                                        onChange={(e) => setEditingRA({ ...editingRA, domestic_or_foreign: e.target.value })}
                                        className="w-full h-10 px-4 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <option value="">Select...</option>
                                        <option value="Domestic">Domestic</option>
                                        <option value="Foreign">Foreign</option>
                                      </select>
                                      {!client?.stateOfFormation && (
                                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-1.5">State of Formation not set in Overview - please select manually</p>
                                      )}
                                    </div>
                                    <div className="flex flex-col">
                                      <div className="mb-2 min-h-[1.75rem] flex items-center gap-2 flex-wrap">
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                          Entity Type
                                        </label>
                                        {client?.entityType && (
                                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 whitespace-nowrap">
                                            Auto-filled
                                          </span>
                                        )}
                                        <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-gray-900 dark:border-b-gray-800"></div>
                                            Auto-populated from Overview. Corporation, LLC, Nonprofit, LP, LLP, etc.
                                          </div>
                                        </div>
                                      </div>
                                      <select
                                        value={editingRA.entity_type || client?.entityType || ''}
                                        onChange={(e) => setEditingRA({ ...editingRA, entity_type: e.target.value })}
                                        disabled={!!client?.entityType}
                                        className="w-full h-10 px-4 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed disabled:text-gray-500 dark:disabled:text-gray-400"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <option value="">Select...</option>
                                        <option value="Corporation">Corporation</option>
                                        <option value="LLC">LLC</option>
                                        <option value="Nonprofit">Nonprofit</option>
                                        <option value="LP">LP</option>
                                        <option value="LLP">LLP</option>
                                        <option value="Other">Other</option>
                                      </select>
                                      {!client?.entityType && (
                                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-1.5">Entity Type not set in Overview</p>
                                      )}
                                      {client?.entityType && (
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">Edit in Overview to change this value</p>
                                      )}
                                    </div>
                                    <div className="flex flex-col">
                                      <div className="mb-2 min-h-[1.75rem] flex items-center gap-2 flex-wrap">
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                          Entity Status
                                        </label>
                                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400 whitespace-nowrap">
                                          Default: Active
                                        </span>
                                        <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-gray-900 dark:border-b-gray-800"></div>
                                            Current status: Active (default), Good Standing, Delinquent, Revoked, or Withdrawn
                                          </div>
                                        </div>
                                      </div>
                                      <select
                                        value={editingRA.entity_status || 'Active'}
                                        onChange={(e) => setEditingRA({ ...editingRA, entity_status: e.target.value })}
                                        className="w-full h-10 px-4 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <option value="Active">Active</option>
                                        <option value="GoodStanding">Good Standing</option>
                                        <option value="Delinquent">Delinquent</option>
                                        <option value="Revoked">Revoked</option>
                                        <option value="Withdrawn">Withdrawn</option>
                                      </select>
                                    </div>
                                  </div>
                                  </div>

                                  {/* State Records Group */}
                                  <div className="mb-6">
                                    <h6 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">State Records</h6>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                                        <span>SOS Entity ID</span>
                                        <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-gray-900 dark:border-b-gray-800"></div>
                                            State file/charter/ID number from the Secretary of State
                                          </div>
                                        </div>
                                      </label>
                                      <input
                                        type="text"
                                        value={editingRA.sos_entity_id || ''}
                                        onChange={(e) => setEditingRA({ ...editingRA, sos_entity_id: e.target.value })}
                                        className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                                        placeholder="Enter state file/charter/ID number"
                                        onClick={(e) => e.stopPropagation()}
                                      />
                                    </div>
                                    </div>
                                  </div>

                                  {/* Formation & Registration Dates Group */}
                                  <div className="mb-6">
                                    <h6 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">Formation & Registration</h6>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                                        <span>Formation Date</span>
                                        {client?.establishedDate && (
                                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                            Auto-filled
                                          </span>
                                        )}
                                        <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-gray-900 dark:border-b-gray-800"></div>
                                            Auto-populated from Overview. Original formation date in home state (YYYY-MM-DD)
                                          </div>
                                        </div>
                                      </label>
                                      <input
                                        type="date"
                                        value={editingRA.formation_date || (client?.establishedDate ? (() => {
                                          try {
                                            const date = new Date(client.establishedDate)
                                            return !isNaN(date.getTime()) ? date.toISOString().split('T')[0] : ''
                                          } catch {
                                            return ''
                                          }
                                        })() : '')}
                                        onChange={(e) => setEditingRA({ ...editingRA, formation_date: e.target.value })}
                                        disabled={!!client?.establishedDate}
                                        className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed disabled:text-gray-500 dark:disabled:text-gray-400"
                                        onClick={(e) => e.stopPropagation()}
                                      />
                                      {!client?.establishedDate && (
                                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-1.5">Date of Formation not set in Overview</p>
                                      )}
                                      {client?.establishedDate && (
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">Edit in Overview to change this value</p>
                                      )}
                                    </div>
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                                        <span>Registration Date</span>
                                        <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-gray-900 dark:border-b-gray-800"></div>
                                            Date qualified/registered in this state (for foreign entities; domestic can be null)
                                          </div>
                                        </div>
                                      </label>
                                      <input
                                        type="date"
                                        value={editingRA.registration_date || ''}
                                        onChange={(e) => setEditingRA({ ...editingRA, registration_date: e.target.value })}
                                        className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                                        onClick={(e) => e.stopPropagation()}
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                                        <span>Registration Effective Date</span>
                                        <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-gray-900 dark:border-b-gray-800"></div>
                                            If the state gives a different "effective date" than registration date (otherwise null)
                                          </div>
                                        </div>
                                      </label>
                                      <input
                                        type="date"
                                        value={editingRA.registration_effective_date || ''}
                                        onChange={(e) => setEditingRA({ ...editingRA, registration_effective_date: e.target.value })}
                                        className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                                        onClick={(e) => e.stopPropagation()}
                                      />
                                    </div>
                                  </div>
                                  </div>

                                  {/* Fiscal Year End Group */}
                                  <div className="mb-6">
                                    <h6 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">Fiscal Year End</h6>
                                    <div className="grid grid-cols-2 gap-4">
                                      <div>
                                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                                        <span>Fiscal Year End Month</span>
                                        {getFiscalYearEndFromClient.month && (
                                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                            Auto-filled
                                          </span>
                                        )}
                                          <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                            <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-transparent border-t-gray-900 dark:border-t-gray-800"></div>
                                            Auto-populated from Overview. Month (1-12) for fiscal year-based states
                                            </div>
                                          </div>
                                        </label>
                                        <select
                                          value={editingRA.fiscal_year_end_month || getFiscalYearEndFromClient.month || ''}
                                          onChange={(e) => setEditingRA({ ...editingRA, fiscal_year_end_month: e.target.value ? parseInt(e.target.value) : undefined })}
                                          disabled={!!getFiscalYearEndFromClient.month}
                                          className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed disabled:text-gray-500 dark:disabled:text-gray-400"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <option value="">Select...</option>
                                          {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                                            <option key={month} value={month}>{month}</option>
                                          ))}
                                        </select>
                                        {getFiscalYearEndFromClient.month && (
                                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">Edit in Overview to change this value</p>
                                        )}
                                      </div>
                                      <div>
                                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                                        <span>Fiscal Year End Day</span>
                                        {getFiscalYearEndFromClient.day && (
                                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                            Auto-filled
                                          </span>
                                        )}
                                          <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                            <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-transparent border-t-gray-900 dark:border-t-gray-800"></div>
                                            Auto-populated from Overview. Day (1-31) for fiscal year-based states
                                            </div>
                                          </div>
                                        </label>
                                        <select
                                          value={editingRA.fiscal_year_end_day || getFiscalYearEndFromClient.day || ''}
                                          onChange={(e) => setEditingRA({ ...editingRA, fiscal_year_end_day: e.target.value ? parseInt(e.target.value) : undefined })}
                                          disabled={!!getFiscalYearEndFromClient.day}
                                          className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed disabled:text-gray-500 dark:disabled:text-gray-400"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <option value="">Select...</option>
                                          {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                                            <option key={day} value={day}>{day}</option>
                                          ))}
                                        </select>
                                        {getFiscalYearEndFromClient.day && (
                                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">Edit in Overview to change this value</p>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Report Filing Dates Group */}
                                  <div className="mb-6">
                                    <h6 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">Report Filing Dates</h6>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                                        <span>Initial Report Filed Date</span>
                                        <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-gray-900 dark:border-b-gray-800"></div>
                                            Date initial report/statement of information was filed (if applicable)
                                          </div>
                                        </div>
                                      </label>
                                      <input
                                        type="date"
                                        value={editingRA.initial_report_filed_date || ''}
                                        onChange={(e) => setEditingRA({ ...editingRA, initial_report_filed_date: e.target.value })}
                                        className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                                        onClick={(e) => e.stopPropagation()}
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                                        <span>Last Annual Report Filed Date</span>
                                        <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-gray-900 dark:border-b-gray-800"></div>
                                            Last annual/biennial report filing date
                                          </div>
                                        </div>
                                      </label>
                                      <input
                                        type="date"
                                        value={editingRA.last_annual_report_filed_date || ''}
                                        onChange={(e) => setEditingRA({ ...editingRA, last_annual_report_filed_date: e.target.value })}
                                        className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                                        onClick={(e) => e.stopPropagation()}
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                                        <span>Last Tax Report Filed Date</span>
                                        <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-gray-900 dark:border-b-gray-800"></div>
                                            Last franchise tax/privilege tax report filing date (where relevant)
                                          </div>
                                        </div>
                                      </label>
                                      <input
                                        type="date"
                                        value={editingRA.last_tax_report_filed_date || ''}
                                        onChange={(e) => setEditingRA({ ...editingRA, last_tax_report_filed_date: e.target.value })}
                                        className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                                        onClick={(e) => e.stopPropagation()}
                                      />
                                    </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Cycles / Elections / Tax Basis Section */}
                                <div className="border-t border-gray-200 dark:border-gray-700 pt-6 mt-6">
                                  <div className="mb-6">
                                    <h5 className="text-base font-semibold text-gray-900 dark:text-white mb-2">Cycles / Elections / Tax Basis</h5>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                      Reporting cycles and tax year configuration for this entity.
                                    </p>
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                                        <span>Biennial Cycle Type</span>
                                        <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-gray-900 dark:border-b-gray-800"></div>
                                            "even", "odd", or null
                                          </div>
                                        </div>
                                      </label>
                                      <select
                                        value={editingRA.biennial_cycle_type || ''}
                                        onChange={(e) => setEditingRA({ ...editingRA, biennial_cycle_type: e.target.value || undefined })}
                                        className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <option value="">Select...</option>
                                        <option value="even">Even</option>
                                        <option value="odd">Odd</option>
                                      </select>
                                    </div>
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                                        <span>Report Cycle Choice</span>
                                        <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-gray-900 dark:border-b-gray-800"></div>
                                            "annual", "biennial", or null
                                          </div>
                                        </div>
                                      </label>
                                      <select
                                        value={editingRA.report_cycle_choice || ''}
                                        onChange={(e) => setEditingRA({ ...editingRA, report_cycle_choice: e.target.value || undefined })}
                                        className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <option value="">Select...</option>
                                        <option value="annual">Annual</option>
                                        <option value="biennial">Biennial</option>
                                      </select>
                                    </div>
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                                        <span>Tax Year Type</span>
                                        <div className="group relative inline-flex flex-shrink-0">
                                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                                          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover:block z-[99999] w-64 max-w-[min(90vw,256px)] p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs leading-relaxed rounded-lg shadow-2xl pointer-events-none whitespace-normal">
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-gray-900 dark:border-b-gray-800"></div>
                                            "calendar", "fiscal", or null
                                          </div>
                                        </div>
                                      </label>
                                      <select
                                        value={editingRA.tax_year_type || ''}
                                        onChange={(e) => setEditingRA({ ...editingRA, tax_year_type: e.target.value || undefined })}
                                        className="w-full px-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <option value="">Select...</option>
                                        <option value="calendar">Calendar</option>
                                        <option value="fiscal">Fiscal</option>
                                      </select>
                                    </div>
                                  </div>
                                </div>

                                {/* Notes Section */}
                                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Notes
                                  </label>
                                  <textarea
                                    value={editingRA.notes || ''}
                                    onChange={(e) => setEditingRA({ ...editingRA, notes: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                                    placeholder="Additional notes for registered agent service order"
                                    rows={3}
                                    onClick={(e) => e.stopPropagation()}
                                  />
                                </div>
                                <div className="flex justify-end gap-3">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setExpandedState(null)
                                      setEditingRA(null)
                                    }}
                                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleSaveRA()
                                    }}
                                    disabled={savingRA}
                                    className="px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2"
                                  >
                                    {savingRA && <Loader2 className="w-4 h-4 animate-spin" />}
                                    <Save className="w-4 h-4" />
                                    Save
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit License Modal */}
      {showAddLicenseModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {editingLicense ? 'Edit Company License' : 'Add Company License'}
                </h3>
                <button
                  onClick={() => setShowAddLicenseModal(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    State *
                  </label>
                  <select
                    value={formData.state || ''}
                    onChange={(e) => {
                      const newState = e.target.value
                      // Clear license type when state changes (since available options will be different)
                      setFormData({ 
                        ...formData, 
                        state: newState,
                        licenseNameType: ''
                      })
                      // Clear license search query and close dropdown when state changes
                      setLicenseSearchQuery('')
                      setIsLicenseDropdownOpen(false)
                    }}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    <option value="">Select a state...</option>
                    {US_STATES.map(state => (
                      <option key={state.code} value={state.code}>
                        {state.code} - {state.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    License # *
                  </label>
                  <input
                    type="text"
                    value={formData.licenseNumber || ''}
                    onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    placeholder="e.g., MB-12345"
                  />
                </div>
              </div>
              <div className="relative" ref={licenseDropdownRef}>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  License Name/Type *
                </label>
                <div className="relative">
                  <div className="relative">
                    <input
                      type="text"
                      value={isLicenseDropdownOpen ? licenseSearchQuery : selectedLicenseLabel}
                      onChange={(e) => {
                        if (formData.state) {
                          setLicenseSearchQuery(e.target.value)
                          setIsLicenseDropdownOpen(true)
                        }
                      }}
                      onFocus={() => {
                        if (formData.state) {
                          setIsLicenseDropdownOpen(true)
                          setLicenseSearchQuery(selectedLicenseLabel)
                        }
                      }}
                      disabled={!formData.state}
                      className="w-full px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:cursor-not-allowed disabled:text-gray-400 dark:disabled:text-gray-500"
                      placeholder={formData.state ? "Search or select license type..." : "Please select a state first..."}
                    />
                    <button
                      type="button"
                      onClick={() => formData.state && setIsLicenseDropdownOpen(!isLicenseDropdownOpen)}
                      disabled={!formData.state}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <ChevronDown className={`w-5 h-5 transition-transform ${isLicenseDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                  {isLicenseDropdownOpen && formData.state && (
                    <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-auto">
                      {filteredLicenseTypes.length > 0 ? (
                        filteredLicenseTypes.map((license) => (
                          <button
                            key={license.value}
                            type="button"
                            onClick={() => handleLicenseSelect(license.value, license.label)}
                            className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-sm text-gray-900 dark:text-white"
                          >
                            {license.label}
                          </button>
                        ))
                      ) : (
                        <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
                          No license types found for {US_STATES.find(s => s.code === formData.state)?.name || formData.state}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Status
                  </label>
                  <select
                    value={formData.status || 'Active'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as CompanyLicense['status'] })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Expired">Expired</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    EASE RA?
                  </label>
                  <select
                    value={formData.easeRA ? 'Yes' : 'No'}
                    onChange={(e) => setFormData({ ...formData, easeRA: e.target.value === 'Yes' })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>
                {handlesCompanyLicenseRenewals && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Renewal Status
                    </label>
                    <select
                      value={formData.renewalStatus || ''}
                      onChange={(e) => setFormData({ ...formData, renewalStatus: e.target.value as 'Approved' | 'Submitted' | 'Not Submitted' | null || null })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    >
                      <option value="">Select status...</option>
                      <option value="Approved">Approved</option>
                      <option value="Submitted">Submitted</option>
                      <option value="Not Submitted">Not Submitted</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Effective
                  </label>
                  <input
                    type="text"
                    value={formData.effective || ''}
                    onChange={(e) => setFormData({ ...formData, effective: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    placeholder="MM/DD/YY"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Expires
                  </label>
                  <input
                    type="text"
                    value={formData.expires || ''}
                    onChange={(e) => setFormData({ ...formData, expires: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    placeholder="MM/DD/YY"
                  />
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-4">
              <button
                onClick={() => setShowAddLicenseModal(false)}
                className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveLicense}
                disabled={saving}
                className="px-6 py-2 bg-[#3b82f6] hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingLicense ? 'Update' : 'Add'} License
              </button>
            </div>
          </div>
        </div>
      )}

      {/* License Detail View Modal */}
      {viewingLicense && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                License Details
              </h3>
              <div className="flex items-center gap-3">
                {!isClientViewer && (
                  <button
                    onClick={() => {
                      setViewingLicense(null)
                      handleEditLicense(viewingLicense)
                    }}
                    className="px-4 py-2 text-sm font-medium text-[#3b82f6] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                  >
                    Edit
                  </button>
                )}
                <button
                  onClick={() => setViewingLicense(null)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                {/* Basic Information */}
                <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Basic Information
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        State
                      </label>
                      <p className="text-sm text-gray-900 dark:text-white">
                        {US_STATES.find(s => s.code === viewingLicense.state)?.name || viewingLicense.state}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        License Type
                      </label>
                      <p className="text-sm text-gray-900 dark:text-white">
                        {viewingLicense.licenseNameType || '-'}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        License Number
                      </label>
                      <p className="text-sm text-gray-900 dark:text-white font-mono">
                        {viewingLicense.licenseNumber || '-'}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        Status
                      </label>
                      <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(viewingLicense.status)}`}>
                        {viewingLicense.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Dates */}
                <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Important Dates
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        Effective Date
                      </label>
                      <p className="text-sm text-gray-900 dark:text-white">
                        {viewingLicense.effective || '-'}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        Expiration Date
                      </label>
                      <p className="text-sm text-gray-900 dark:text-white">
                        {viewingLicense.expires || '-'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Additional Information */}
                <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Additional Information
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        EASE Registered Agent
                      </label>
                      <p className="text-sm text-gray-900 dark:text-white">
                        {viewingLicense.easeRA ? 'Yes' : 'No'}
                      </p>
                    </div>
                    {handlesCompanyLicenseRenewals && (
                      <div>
                        <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Renewal Status
                        </label>
                        {viewingLicense.renewalStatus ? (
                          <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${
                            viewingLicense.renewalStatus === 'Approved' 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                              : viewingLicense.renewalStatus === 'Submitted'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
                              : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                          }`}>
                            {viewingLicense.renewalStatus}
                          </span>
                        ) : (
                          <p className="text-sm text-gray-400 dark:text-gray-500">-</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* NMLS Import Data */}
                {viewingLicense.rawData && (
                  <>
                    {/* Company Information */}
                    {(viewingLicense.rawData['Company Id'] || viewingLicense.rawData['Company Name'] || viewingLicense.rawData['Branch Id']) && (
                      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                          Company Information
                        </h4>
                        <div className="grid grid-cols-2 gap-4">
                          {viewingLicense.rawData['Company Id'] && (
                            <div>
                              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Company ID
                              </label>
                              <p className="text-sm text-gray-900 dark:text-white font-mono">
                                {viewingLicense.rawData['Company Id']}
                              </p>
                            </div>
                          )}
                          {viewingLicense.rawData['Company Name'] && (
                            <div>
                              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Company Name
                              </label>
                              <p className="text-sm text-gray-900 dark:text-white">
                                {viewingLicense.rawData['Company Name']}
                              </p>
                            </div>
                          )}
                          {viewingLicense.rawData['Branch Id'] && (
                            <div>
                              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Branch ID
                              </label>
                              <p className="text-sm text-gray-900 dark:text-white font-mono">
                                {viewingLicense.rawData['Branch Id']}
                              </p>
                            </div>
                          )}
                          {viewingLicense.rawData['Industry Type'] && (
                            <div>
                              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Industry Type
                              </label>
                              <p className="text-sm text-gray-900 dark:text-white">
                                {viewingLicense.rawData['Industry Type']}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Address Information */}
                    {(viewingLicense.rawData['Street'] || viewingLicense.rawData['City'] || viewingLicense.rawData['Country'] || viewingLicense.rawData['Postal Code']) && (
                      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                          Address Information
                        </h4>
                        <div className="grid grid-cols-2 gap-4">
                          {viewingLicense.rawData['Street'] && (
                            <div className="col-span-2">
                              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Street
                              </label>
                              <p className="text-sm text-gray-900 dark:text-white">
                                {viewingLicense.rawData['Street']}
                              </p>
                            </div>
                          )}
                          {viewingLicense.rawData['City'] && (
                            <div>
                              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                City
                              </label>
                              <p className="text-sm text-gray-900 dark:text-white">
                                {viewingLicense.rawData['City']}
                              </p>
                            </div>
                          )}
                          {viewingLicense.rawData['Postal Code'] && (
                            <div>
                              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Postal Code
                              </label>
                              <p className="text-sm text-gray-900 dark:text-white">
                                {viewingLicense.rawData['Postal Code']}
                              </p>
                            </div>
                          )}
                          {viewingLicense.rawData['Country'] && (
                            <div>
                              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Country
                              </label>
                              <p className="text-sm text-gray-900 dark:text-white">
                                {viewingLicense.rawData['Country']}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Contact Information */}
                    {(viewingLicense.rawData['Company Contact Name'] || viewingLicense.rawData['Company Contact Phone'] || viewingLicense.rawData['Company Contact Email']) && (
                      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                          Company Contact
                        </h4>
                        <div className="grid grid-cols-2 gap-4">
                          {viewingLicense.rawData['Company Contact Name'] && (
                            <div>
                              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Contact Name
                              </label>
                              <p className="text-sm text-gray-900 dark:text-white">
                                {viewingLicense.rawData['Company Contact Name']}
                              </p>
                            </div>
                          )}
                          {viewingLicense.rawData['Company Contact Phone'] && (
                            <div>
                              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Phone
                              </label>
                              <p className="text-sm text-gray-900 dark:text-white">
                                {viewingLicense.rawData['Company Contact Phone']}
                              </p>
                            </div>
                          )}
                          {viewingLicense.rawData['Company Contact Email'] && (
                            <div className="col-span-2">
                              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Email
                              </label>
                              <p className="text-sm text-gray-900 dark:text-white">
                                {viewingLicense.rawData['Company Contact Email']}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Complaint Contact Information */}
                    {(viewingLicense.rawData['Complaint Contact Name'] || viewingLicense.rawData['Complaint Contact Phone'] || viewingLicense.rawData['Complaint Contact Email']) && (
                      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                          Complaint Contact
                        </h4>
                        <div className="grid grid-cols-2 gap-4">
                          {viewingLicense.rawData['Complaint Contact Name'] && (
                            <div>
                              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Contact Name
                              </label>
                              <p className="text-sm text-gray-900 dark:text-white">
                                {viewingLicense.rawData['Complaint Contact Name']}
                              </p>
                            </div>
                          )}
                          {viewingLicense.rawData['Complaint Contact Phone'] && (
                            <div>
                              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Phone
                              </label>
                              <p className="text-sm text-gray-900 dark:text-white">
                                {viewingLicense.rawData['Complaint Contact Phone']}
                              </p>
                            </div>
                          )}
                          {viewingLicense.rawData['Complaint Contact Email'] && (
                            <div className="col-span-2">
                              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Email
                              </label>
                              <p className="text-sm text-gray-900 dark:text-white">
                                {viewingLicense.rawData['Complaint Contact Email']}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* License Details */}
                    <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6">
                      <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                        License Details
                      </h4>
                      <div className="grid grid-cols-2 gap-4">
                        {viewingLicense.rawData['License Status Date'] && (
                          <div>
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                              License Status Date
                            </label>
                            <p className="text-sm text-gray-900 dark:text-white">
                              {viewingLicense.rawData['License Status Date']}
                            </p>
                          </div>
                        )}
                        {viewingLicense.rawData['Original License Date'] && (
                          <div>
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Original License Date
                            </label>
                            <p className="text-sm text-gray-900 dark:text-white">
                              {viewingLicense.rawData['Original License Date']}
                            </p>
                          </div>
                        )}
                        {viewingLicense.rawData['Renewed Through Year'] && (
                          <div>
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Renewed Through Year
                            </label>
                            <p className="text-sm text-gray-900 dark:text-white">
                              {viewingLicense.rawData['Renewed Through Year']}
                            </p>
                          </div>
                        )}
                        {viewingLicense.rawData['Report Current As Of'] && (
                          <div>
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Report Current As Of
                            </label>
                            <p className="text-sm text-gray-900 dark:text-white">
                              {viewingLicense.rawData['Report Current As Of']}
                            </p>
                          </div>
                        )}
                        {viewingLicense.rawData['Report Generated Time'] && (
                          <div>
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Report Generated Time
                            </label>
                            <p className="text-sm text-gray-900 dark:text-white">
                              {viewingLicense.rawData['Report Generated Time']}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex items-center justify-end gap-3 flex-shrink-0">
              <button
                onClick={() => setViewingLicense(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
