'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { Plus, Edit, Trash2, X, ChevronDown } from 'lucide-react'

interface OnboardingStepLicensingProps {
  clientId: string | null
  data?: any
  onChange: (data: any) => void
  onNext?: () => void
}

// US States and District of Columbia - EXACT SAME AS CLIENT PROFILE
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

// License types data - EXACT SAME AS CLIENT PROFILE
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

export default function OnboardingStepLicensing({
  clientId,
  data,
  onChange,
}: OnboardingStepLicensingProps) {
  const [licenses, setLicenses] = useState<any[]>(data?.licenses || [])
  const [handlesCompanyLicenseRenewals, setHandlesCompanyLicenseRenewals] = useState(
    data?.handlesCompanyLicenseRenewals || false
  )
  const [handlesRegisteredAgent, setHandlesRegisteredAgent] = useState(
    data?.handlesRegisteredAgent || false
  )
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingLicense, setEditingLicense] = useState<any | null>(null)
  
  // Track if we've loaded initial data to prevent overwriting user changes
  const [hasLoadedInitialData, setHasLoadedInitialData] = useState(false)

  useEffect(() => {
    if (data && !hasLoadedInitialData) {
      // Only use provided data for initial state if we haven't loaded yet
      setLicenses(data.licenses || [])
      setHandlesCompanyLicenseRenewals(data.handlesCompanyLicenseRenewals || false)
      setHandlesRegisteredAgent(data.handlesRegisteredAgent || false)
      setHasLoadedInitialData(true)
    }
  }, [data]) // Keep data in dependencies but use flag to prevent overwriting

  useEffect(() => {
    onChange({
      licenses,
      handlesCompanyLicenseRenewals,
      handlesRegisteredAgent,
    })
  }, [licenses, handlesCompanyLicenseRenewals, handlesRegisteredAgent])

  const handleAddLicense = (licenseData: any) => {
    if (editingLicense) {
      setLicenses(licenses.map((l, i) => 
        l === editingLicense ? { ...licenseData, id: l.id } : l
      ))
    } else {
      setLicenses([...licenses, { ...licenseData, id: Date.now().toString() }])
    }
    setShowAddModal(false)
    setEditingLicense(null)
  }

  const handleEditLicense = (license: any) => {
    setEditingLicense(license)
    setShowAddModal(true)
  }

  const handleDeleteLicense = (license: any) => {
    if (confirm('Are you sure you want to delete this license?')) {
      setLicenses(licenses.filter(l => l !== license))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Company Licensing
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Add company licenses and configure licensing services.
        </p>
      </div>

      {/* Licenses Table */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-medium text-gray-900 dark:text-white">Active Licenses</h4>
          <button
            onClick={() => {
              setEditingLicense(null)
              setShowAddModal(true)
            }}
            className="flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add License
          </button>
        </div>

        {licenses.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No licenses added yet. Click "Add License" to get started.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left p-3 text-sm font-medium text-gray-700 dark:text-gray-300">State</th>
                  <th className="text-left p-3 text-sm font-medium text-gray-700 dark:text-gray-300">License #</th>
                  <th className="text-left p-3 text-sm font-medium text-gray-700 dark:text-gray-300">License Name/Type</th>
                  <th className="text-left p-3 text-sm font-medium text-gray-700 dark:text-gray-300">Status</th>
                  <th className="text-left p-3 text-sm font-medium text-gray-700 dark:text-gray-300">Actions</th>
                </tr>
              </thead>
              <tbody>
                {licenses.map((license, index) => (
                  <tr key={license.id || index} className="border-b border-gray-200 dark:border-gray-700">
                    <td className="p-3 text-sm text-gray-900 dark:text-white">{license.state}</td>
                    <td className="p-3 text-sm text-gray-900 dark:text-white">{license.licenseNumber}</td>
                    <td className="p-3 text-sm text-gray-900 dark:text-white">{license.licenseNameType || license.licenseType}</td>
                    <td className="p-3 text-sm text-gray-900 dark:text-white">{license.status}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEditLicense(license)}
                          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                        >
                          <Edit className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                        </button>
                        <button
                          onClick={() => handleDeleteLicense(license)}
                          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                        >
                          <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Service Toggles */}
      <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={handlesCompanyLicenseRenewals}
            onChange={(e) => setHandlesCompanyLicenseRenewals(e.target.checked)}
            className="w-4 h-4 text-[#035F9E] border-gray-300 rounded focus:ring-[#035F9E]"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">
            EASE handles Company License Renewals for this client
          </span>
        </label>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={handlesRegisteredAgent}
            onChange={(e) => setHandlesRegisteredAgent(e.target.checked)}
            className="w-4 h-4 text-[#035F9E] border-gray-300 rounded focus:ring-[#035F9E]"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">
            EASE acts as Registered Agent for this client
          </span>
        </label>
      </div>

      {/* Add/Edit License Modal - EXACT SAME AS CLIENT PROFILE */}
      {showAddModal && (
        <LicenseModal
          license={editingLicense}
          onSave={handleAddLicense}
          onClose={() => {
            setShowAddModal(false)
            setEditingLicense(null)
          }}
        />
      )}
    </div>
  )
}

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

function LicenseModal({
  license,
  onSave,
  onClose,
}: {
  license: any
  onSave: (license: any) => void
  onClose: () => void
}) {
  const [formData, setFormData] = useState({
    state: license?.state || '',
    licenseNameType: license?.licenseNameType || license?.license_name_type || license?.licenseType || '',
    licenseNumber: license?.licenseNumber || license?.license_number || '',
    status: license?.status || 'Active',
    effective: license?.effective || license?.effective_date || license?.effectiveDate || '',
    expires: license?.expires || license?.expires_date || license?.expirationDate || '',
    easeRA: license?.easeRA || license?.ease_ra || false,
  })
  const [licenseSearchQuery, setLicenseSearchQuery] = useState('')
  const [isLicenseDropdownOpen, setIsLicenseDropdownOpen] = useState(false)
  const licenseDropdownRef = useRef<HTMLDivElement>(null)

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

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (licenseDropdownRef.current && !licenseDropdownRef.current.contains(event.target as Node)) {
        setIsLicenseDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              {license ? 'Edit Company License' : 'Add Company License'}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  State *
                </label>
                <select
                  value={formData.state}
                  onChange={(e) => {
                    const newState = e.target.value
                    // Clear license type when state changes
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
                  value={formData.licenseNumber}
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
                    required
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
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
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
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Effective
                </label>
                <input
                  type="text"
                  value={formData.effective}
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
                  value={formData.expires}
                  onChange={(e) => setFormData({ ...formData, expires: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="MM/DD/YY"
                />
              </div>
            </div>
          </div>
          <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              {license ? 'Update' : 'Add'} License
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
