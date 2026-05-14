'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import { X, ChevronDown } from 'lucide-react'
import { toastError } from '@/components/ui/Toast'

// LICENSE_TYPES - Full list from CompanyLicensingOrdersView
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

const getStatePattern = (stateCode: string): string[] => {
  const stateMap: Record<string, string[]> = {
    'AL': ['alabama'], 'AK': ['alaska'], 'AZ': ['arizona'], 'AR': ['arkansas'],
    'CA': ['california'], 'CO': ['colorado'], 'CT': ['connecticut'], 'DE': ['delaware'],
    'DC': ['district_of_columbia', 'district of columbia'], 'FL': ['florida'], 'GA': ['georgia'],
    'HI': ['hawaii'], 'ID': ['idaho'], 'IL': ['illinois'], 'IN': ['indiana'], 'IA': ['iowa'],
    'KS': ['kansas'], 'KY': ['kentucky'], 'LA': ['louisiana'], 'ME': ['maine'], 'MD': ['maryland'],
    'MA': ['massachusetts'], 'MI': ['michigan'], 'MN': ['minnesota'], 'MS': ['mississippi'],
    'MO': ['missouri'], 'MT': ['montana'], 'NE': ['nebraska'], 'NV': ['nevada'],
    'NH': ['new_hampshire', 'new hampshire'], 'NJ': ['new_jersey', 'new jersey'],
    'NM': ['new_mexico', 'new mexico'], 'NY': ['new_york', 'new york'],
    'NC': ['north_carolina', 'north carolina'], 'ND': ['north_dakota', 'north dakota'],
    'OH': ['ohio'], 'OK': ['oklahoma'], 'OR': ['oregon'], 'PA': ['pennsylvania'],
    'RI': ['rhode_island', 'rhode island'], 'SC': ['south_carolina', 'south carolina'],
    'SD': ['south_dakota', 'south dakota'], 'TN': ['tennessee'], 'TX': ['texas'],
    'UT': ['utah'], 'VT': ['vermont'], 'VA': ['virginia'], 'WA': ['washington'],
    'WV': ['west_virginia', 'west virginia'], 'WI': ['wisconsin'], 'WY': ['wyoming'],
  }
  return stateMap[stateCode] || []
}

interface AddLicenseOrderModalProps {
  clientId: string
  onClose: () => void
  onSave: (order: { state: string; licenseName: string; licenseType?: string; dueDate?: string; easeOwnerId?: string }) => void
}

export default function AddLicenseOrderModal({ clientId, onClose, onSave }: AddLicenseOrderModalProps) {
  const [formData, setFormData] = useState({
    state: '',
    licenseName: '',
    dueDate: '',
    easeOwnerId: ''
  })
  const [saving, setSaving] = useState(false)
  const [licenseSearchQuery, setLicenseSearchQuery] = useState('')
  const [isLicenseDropdownOpen, setIsLicenseDropdownOpen] = useState(false)
  const licenseDropdownRef = useRef<HTMLDivElement>(null)

  const US_STATES = [
    { code: 'AL', name: 'Alabama' }, { code: 'AK', name: 'Alaska' }, { code: 'AZ', name: 'Arizona' },
    { code: 'AR', name: 'Arkansas' }, { code: 'CA', name: 'California' }, { code: 'CO', name: 'Colorado' },
    { code: 'CT', name: 'Connecticut' }, { code: 'DE', name: 'Delaware' },
    { code: 'DC', name: 'District of Columbia' }, { code: 'FL', name: 'Florida' },
    { code: 'GA', name: 'Georgia' }, { code: 'HI', name: 'Hawaii' }, { code: 'ID', name: 'Idaho' },
    { code: 'IL', name: 'Illinois' }, { code: 'IN', name: 'Indiana' }, { code: 'IA', name: 'Iowa' },
    { code: 'KS', name: 'Kansas' }, { code: 'KY', name: 'Kentucky' }, { code: 'LA', name: 'Louisiana' },
    { code: 'ME', name: 'Maine' }, { code: 'MD', name: 'Maryland' }, { code: 'MA', name: 'Massachusetts' },
    { code: 'MI', name: 'Michigan' }, { code: 'MN', name: 'Minnesota' }, { code: 'MS', name: 'Mississippi' },
    { code: 'MO', name: 'Missouri' }, { code: 'MT', name: 'Montana' }, { code: 'NE', name: 'Nebraska' },
    { code: 'NV', name: 'Nevada' }, { code: 'NH', name: 'New Hampshire' }, { code: 'NJ', name: 'New Jersey' },
    { code: 'NM', name: 'New Mexico' }, { code: 'NY', name: 'New York' }, { code: 'NC', name: 'North Carolina' },
    { code: 'ND', name: 'North Dakota' }, { code: 'OH', name: 'Ohio' }, { code: 'OK', name: 'Oklahoma' },
    { code: 'OR', name: 'Oregon' }, { code: 'PA', name: 'Pennsylvania' }, { code: 'RI', name: 'Rhode Island' },
    { code: 'SC', name: 'South Carolina' }, { code: 'SD', name: 'South Dakota' }, { code: 'TN', name: 'Tennessee' },
    { code: 'TX', name: 'Texas' }, { code: 'UT', name: 'Utah' }, { code: 'VT', name: 'Vermont' },
    { code: 'VA', name: 'Virginia' }, { code: 'WA', name: 'Washington' }, { code: 'WV', name: 'West Virginia' },
    { code: 'WI', name: 'Wisconsin' }, { code: 'WY', name: 'Wyoming' },
  ]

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

  const filteredLicenseTypes = useMemo(() => {
    let filtered = LICENSE_TYPES

    if (formData.state) {
      const statePatterns = getStatePattern(formData.state)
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
        const matchesState = statePatterns.some(pattern => 
          licenseValue.startsWith(pattern + '_') || licenseValue.startsWith(pattern + ' ')
        )
        const isGeneric = !allStateStartPatterns.some(pattern => 
          licenseValue.startsWith(pattern + '_') || licenseValue.startsWith(pattern + ' ')
        )
        return matchesState || isGeneric
      })
    }

    if (licenseSearchQuery) {
      const query = licenseSearchQuery.toLowerCase()
      filtered = filtered.filter(license => 
        license.label.toLowerCase().includes(query) ||
        license.value.toLowerCase().includes(query)
      )
    }

    return filtered
  }, [formData.state, licenseSearchQuery])

  const selectedLicenseLabel = useMemo(() => {
    if (!formData.licenseName) return ''
    const license = LICENSE_TYPES.find(l => l.value === formData.licenseName || l.label === formData.licenseName)
    return license ? license.label : formData.licenseName
  }, [formData.licenseName])

  const handleLicenseSelect = (licenseValue: string, licenseLabel: string) => {
    setFormData({ ...formData, licenseName: licenseLabel })
    setLicenseSearchQuery('')
    setIsLicenseDropdownOpen(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.state || !formData.licenseName) {
      toastError('Please fill in all required fields (State and License Name)')
      return
    }

    setSaving(true)
    try {
      onSave({
        state: formData.state,
        licenseName: formData.licenseName,
        licenseType: formData.licenseName || undefined,
        dueDate: formData.dueDate || undefined,
        easeOwnerId: formData.easeOwnerId || undefined
      })
    } catch (error) {
      console.error('Error saving license order:', error)
      toastError('Failed to save license order')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add New Company License Order</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              State *
            </label>
            <select
              required
              value={formData.state}
              onChange={(e) => {
                setFormData({ ...formData, state: e.target.value, licenseName: '' })
                setLicenseSearchQuery('')
              }}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="">Select State</option>
              {US_STATES.map((state) => (
                <option key={state.code} value={state.code}>
                  {state.code} - {state.name}
                </option>
              ))}
            </select>
          </div>

          <div className="relative" ref={licenseDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              License Name *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={isLicenseDropdownOpen ? licenseSearchQuery : selectedLicenseLabel}
                onChange={(e) => {
                  setLicenseSearchQuery(e.target.value)
                  setIsLicenseDropdownOpen(true)
                }}
                onFocus={() => {
                  setIsLicenseDropdownOpen(true)
                  setLicenseSearchQuery(selectedLicenseLabel)
                }}
                className="w-full px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder="Search or select license name..."
              />
              <button
                type="button"
                onClick={() => setIsLicenseDropdownOpen(!isLicenseDropdownOpen)}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <ChevronDown className={`w-5 h-5 transition-transform ${isLicenseDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
            {isLicenseDropdownOpen && (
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
                    No license types found
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Due Date
            </label>
            <input
              type="date"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              EASE Owner (User ID)
            </label>
            <input
              type="text"
              value={formData.easeOwnerId}
              onChange={(e) => setFormData({ ...formData, easeOwnerId: e.target.value })}
              placeholder="Optional - User ID of the owner"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Leave empty if not assigning an owner yet
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Creating...' : 'Create License Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

