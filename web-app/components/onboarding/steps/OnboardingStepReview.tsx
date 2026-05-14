'use client'

import { useState, useEffect } from 'react'
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react'

interface OnboardingStepReviewProps {
  clientId: string | null
  data?: any
  onChange: (data: any) => void
  onNext?: () => void
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

function getMonthName(monthNumber: number | string): string {
  const num = typeof monthNumber === 'string' ? parseInt(monthNumber) : monthNumber
  return MONTH_NAMES[num - 1] || 'Unknown'
}

export default function OnboardingStepReview({
  clientId,
  data,
  onChange,
}: OnboardingStepReviewProps) {
  const [reviewData, setReviewData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (clientId) {
      fetch(`/api/clients/${clientId}/onboarding`)
        .then((res) => res.json())
        .then((json) => {
          setReviewData(json.client)
          setLoading(false)
        })
        .catch((error) => {
          console.error('Error loading review data:', error)
          setLoading(false)
        })
    } else {
      setLoading(false)
    }
  }, [clientId])
  
  // Check services completion. The Plan step (id='plan') is the source of
  // truth for engagement type, tier, and à la carte add-ons; the wizard
  // stores it as `onboardingData.plan = { engagementType, tier, addOns }`.
  // Earlier code looked for `data.serviceIds` which never matched, so the
  // Review screen always read "No services selected" even after Step 1.
  const servicesComplete = () => {
    const plan = data?.plan
    if (plan?.engagementType) return true
    if (plan?.tier) return true
    if (Array.isArray(plan?.addOns) && plan.addOns.length > 0) return true
    // Legacy shape kept for backward compat
    if (Array.isArray(data?.serviceIds) && data.serviceIds.length > 0) return true
    // Fall back to API data
    if (Array.isArray(reviewData?.client_services) && reviewData.client_services.length > 0) return true
    return false
  }

  const servicesSummary = () => {
    const plan = data?.plan
    if (plan?.engagementType) {
      const parts: string[] = []
      if (plan.engagementType === 'full_service') parts.push('Full-Service')
      else if (plan.engagementType === 'alacarte_only') parts.push('À La Carte')
      else if (plan.engagementType === 'legacy') parts.push('Legacy / Grandfathered')
      if (plan.tier) parts.push(`${plan.tier} tier`)
      const addOnCount = Array.isArray(plan.addOns) ? plan.addOns.length : 0
      if (addOnCount > 0) parts.push(`${addOnCount} à la carte add-on${addOnCount === 1 ? '' : 's'}`)
      return parts.join(' · ') || 'Plan selected'
    }
    if (Array.isArray(data?.serviceIds) && data.serviceIds.length > 0) {
      return `${data.serviceIds.length} service(s) selected`
    }
    if (Array.isArray(reviewData?.client_services) && reviewData.client_services.length > 0) {
      return `${reviewData.client_services.length} service(s) selected`
    }
    return 'No services selected'
  }

  if (loading) {
    return <div className="text-center py-8">Loading review data...</div>
  }

  if (!reviewData && !data) {
    return <div className="text-center py-8 text-gray-500">No data available for review.</div>
  }

  const requiredDocTypes = [
    'OPERATING_AGREEMENT_OR_BYLAWS',
    'EIN_LETTER_CP575',
    'POLICIES_AND_PROCEDURES',
    'COMPENSATION_PLAN',
    'EMPLOYMENT_AGREEMENT_SAMPLE',
    'INDEPENDENT_CONTRACTOR_AGREEMENT_SAMPLE',
    'PAST_EXAM_REPORT',
  ]

  // Handle documents as either object (Record<string, any>) or array
  let uploadedDocTypes: Set<string>
  const documentsData = data?.documents?.documents || reviewData?.documents
  if (documentsData) {
    if (Array.isArray(documentsData)) {
      // If it's an array, extract categories
      uploadedDocTypes = new Set(documentsData.map((d: any) => d.category))
    } else {
      // If it's an object, use the keys (which are document types)
      uploadedDocTypes = new Set(Object.keys(documentsData))
    }
  } else {
    uploadedDocTypes = new Set()
  }
  const documentsNotAvailable = data?.documents?.notAvailable || reviewData?.documentsNotAvailable || {}
  // A document is complete if uploaded OR marked as not available
  const hasAllRequiredDocs = requiredDocTypes.every((type) =>
    uploadedDocTypes.has(type) || documentsNotAvailable[type] === true
  )

  const hasPrimaryComplianceContact = (reviewData?.contacts || data?.contacts?.contacts || []).some((c: any) =>
    c.roles?.includes('Primary Compliance Contact')
  )

  const sections = [
    {
      id: 'overview',
      name: 'Overview',
      complete: (() => {
        const overviewData = data?.overview || {}
        return !!(reviewData?.name || overviewData.legalName) && 
               !!(reviewData?.entity_type || overviewData.entityType) && 
               !!(reviewData?.state_of_formation || overviewData.stateOfFormation) && 
               !!(reviewData?.nmls_id || overviewData.nmlsId)
      })(),
      details: [
        { label: 'Legal Name', value: reviewData?.name || data?.overview?.legalName || 'Not provided' },
        { label: 'Entity Type', value: reviewData?.entity_type || data?.overview?.entityType || 'Not provided' },
        { label: 'State of Formation', value: reviewData?.state_of_formation || data?.overview?.stateOfFormation || 'Not provided' },
        {
          label: 'Date of Formation',
          value: (() => {
            const date = reviewData?.established_date || data?.overview?.dateOfFormation
            if (!date) return 'Not provided'
            // Render the date string in the user's local timezone WITHOUT
            // letting `new Date()` re-interpret a "YYYY-MM-DD" as UTC midnight
            // (which shifts back a day in negative-offset timezones — the
            // "I entered Jan 15, review shows Jan 14" off-by-one bug).
            const isoDateOnly = String(date).slice(0, 10)
            const m = isoDateOnly.match(/^(\d{4})-(\d{2})-(\d{2})$/)
            if (m) {
              const [, y, mo, d] = m
              return `${parseInt(mo, 10)}/${parseInt(d, 10)}/${y}`
            }
            return new Date(date).toLocaleDateString()
          })()
        },
        { 
          label: 'Fiscal Year End', 
          value: (() => {
            const month = reviewData?.fiscal_year_end_month || data?.overview?.fiscalYearEndMonth
            const day = reviewData?.fiscal_year_end_day || data?.overview?.fiscalYearEndDay
            if (month && day) return `${getMonthName(month)} ${day}`
            if (month || day) return 'Partially provided'
            return 'Not provided'
          })()
        },
        { label: 'NMLS ID', value: reviewData?.nmls_id || data?.overview?.nmlsId || 'Not provided (Required)' },
      ],
    },
    {
      id: 'services',
      name: 'Services',
      complete: servicesComplete(),
      details: [
        {
          label: 'Selected Services',
          value: servicesSummary(),
        },
      ],
    },
    {
      id: 'licensing',
      name: 'Licensing',
      complete: !!(reviewData?.company_licenses && reviewData.company_licenses.length > 0),
      details: [
        {
          label: 'Active Licenses',
          value: reviewData?.company_licenses?.length > 0
            ? `${reviewData.company_licenses.length} license(s)`
            : 'No licenses added',
        },
        {
          label: 'EASE Handles Renewals',
          value: reviewData?.handles_company_license_renewals ? 'Yes' : 'No',
        },
        {
          label: 'EASE Registered Agent',
          value: reviewData?.handles_registered_agent ? 'Yes' : 'No',
        },
      ],
    },
    {
      id: 'documents',
      name: 'Documents',
      complete: hasAllRequiredDocs,
      details: [
        {
          label: 'Required Documents',
          value: hasAllRequiredDocs
            ? `All required documents ${uploadedDocTypes.size > 0 ? 'uploaded' : 'accounted for'} (${uploadedDocTypes.size} uploaded, ${Object.keys(documentsNotAvailable).length} marked as "Do Not Have")`
            : `${uploadedDocTypes.size + Object.keys(documentsNotAvailable).length} of ${requiredDocTypes.length} required documents accounted for`,
        },
      ],
    },
    {
      id: 'contacts',
      name: 'Contacts',
      complete: (() => {
        const contactsData = data?.contacts?.contacts || reviewData?.contacts || []
        return contactsData.length > 0 && hasPrimaryComplianceContact
      })(),
      details: [
        {
          label: 'Total Contacts',
          value: (() => {
            const contactsData = data?.contacts?.contacts || reviewData?.contacts || []
            return `${contactsData.length} contact(s)`
          })(),
        },
        {
          label: 'Primary Compliance Contact',
          value: hasPrimaryComplianceContact ? 'Yes' : 'No',
        },
      ],
    },
    {
      id: 'branding',
      name: 'Branding & DBAs',
      complete: (() => {
        const brandingData = data?.branding?.brandingData || data?.branding?.branding || {}
        const apiBranding = reviewData?.branding || {}
        const legalName = brandingData.legalName || apiBranding.legal_name
        const dbas = brandingData.dbas || apiBranding.dbas || []
        return !!(legalName || (Array.isArray(dbas) && dbas.length > 0))
      })(),
      details: [
        {
          label: 'Legal Brand Name',
          value: (() => {
            const brandingData = data?.branding?.brandingData || data?.branding?.branding || {}
            return brandingData.legalName || reviewData?.branding?.legal_name || 'Not provided'
          })(),
        },
        {
          label: 'Primary DBA',
          value: (() => {
            const brandingData = data?.branding?.brandingData || data?.branding?.branding || {}
            return brandingData.primaryDba || reviewData?.branding?.primary_dba || 'Not provided'
          })(),
        },
        {
          label: 'Additional DBAs',
          value: (() => {
            const brandingData = data?.branding?.brandingData || data?.branding?.branding || {}
            const dbas = brandingData.dbas || reviewData?.branding?.dbas || []
            return dbas.length > 0 ? `${dbas.length} DBA(s)` : 'No additional DBAs'
          })(),
        },
      ],
    },
    {
      id: 'people',
      name: 'People',
      complete: (() => {
        const peopleData = data?.people?.people || reviewData?.people || []
        return Array.isArray(peopleData) && peopleData.length > 0
      })(),
      details: [
        {
          label: 'Team Members',
          value: (() => {
            const peopleData = data?.people?.people || reviewData?.people || []
            return `${peopleData.length} person(s)`
          })(),
        },
      ],
    },
    {
      id: 'branches',
      name: 'Branches & Teams',
      complete: (() => {
        // Check data prop first (from wizard's onboardingData)
        // Data structure: data.branches.headquarters, data.branches.branches, etc.
        const branchesStepData = data?.branches || {}
        const headquartersData = branchesStepData?.headquarters || data?.headquarters || []
        const branchesData = branchesStepData?.branches || []
        const teamsData = branchesStepData?.teams || []
        const noBranch = branchesStepData?.noBranch || data?.noBranch || false
        const noDBATeam = branchesStepData?.noDBATeam || data?.noDBATeam || false
        const noCorporateTeam = branchesStepData?.noCorporateTeam || data?.noCorporateTeam || false
        
        // Filter teams by type
        const dbaTeams = teamsData.filter((t: any) => t.teamType === 'DBA Team' || t.team_type === 'DBA Team')
        const corporateTeams = teamsData.filter((t: any) => t.teamType === 'Corporate Team' || t.team_type === 'Corporate Team')
        
        // All four sections must be complete - headquarters is now always required
        const headquartersComplete = Array.isArray(headquartersData) && headquartersData.length > 0
        const branchesComplete = noBranch || (Array.isArray(branchesData) && branchesData.length > 0)
        const dbaTeamsComplete = noDBATeam || (Array.isArray(dbaTeams) && dbaTeams.length > 0)
        const corporateTeamsComplete = noCorporateTeam || (Array.isArray(corporateTeams) && corporateTeams.length > 0)
        
        if (headquartersComplete && branchesComplete && dbaTeamsComplete && corporateTeamsComplete) {
          return true
        }
        
        // Fall back to API data if data prop not available
        const apiHeadquarters = reviewData?.headquarters || []
        const apiBranches = reviewData?.branches || []
        const apiTeams = reviewData?.teams || []
        const apiNoBranch = reviewData?.noBranch || false
        const apiNoDBATeam = reviewData?.noDBATeam || false
        const apiNoCorporateTeam = reviewData?.noCorporateTeam || false
        
        const apiDbaTeams = apiTeams.filter((t: any) => t.team_type === 'DBA Team' || t.teamType === 'DBA Team')
        const apiCorporateTeams = apiTeams.filter((t: any) => t.team_type === 'Corporate Team' || t.teamType === 'Corporate Team')
        
        const apiHeadquartersComplete = Array.isArray(apiHeadquarters) && apiHeadquarters.length > 0
        const apiBranchesComplete = apiNoBranch || (Array.isArray(apiBranches) && apiBranches.length > 0)
        const apiDbaTeamsComplete = apiNoDBATeam || (Array.isArray(apiDbaTeams) && apiDbaTeams.length > 0)
        const apiCorporateTeamsComplete = apiNoCorporateTeam || (Array.isArray(apiCorporateTeams) && apiCorporateTeams.length > 0)
        
        return apiHeadquartersComplete && apiBranchesComplete && apiDbaTeamsComplete && apiCorporateTeamsComplete
      })(),
      details: [
        {
          label: 'Headquarters',
          value: (() => {
            // The wizard's Step 3 stores HQ as a single object under
            // `onboardingData.headquarters`, while the API and Step 7 store
            // it as an array. Normalize to a count, never let a non-array
            // .length leak through as "undefined headquarters" to the user.
            const branchesStepData = data?.branches || {}
            const raw = branchesStepData?.headquarters || data?.headquarters || reviewData?.headquarters
            let count: number
            if (Array.isArray(raw)) count = raw.length
            else if (raw && typeof raw === 'object') count = Object.keys(raw).length > 0 ? 1 : 0
            else count = 0
            return count === 1 ? '1 headquarters' : `${count} headquarters`
          })(),
        },
        {
          label: 'Branches',
          value: (() => {
            const branchesStepData = data?.branches || {}
            const branchesData = branchesStepData?.branches || data?.branches || reviewData?.branches || []
            const noBranch = branchesStepData?.noBranch || data?.noBranch || reviewData?.noBranch || false
            if (noBranch) return 'No branches (toggle enabled)'
            return `${branchesData.length} branch(es)`
          })(),
        },
        {
          label: 'DBA Teams',
          value: (() => {
            const branchesStepData = data?.branches || {}
            const teamsData = branchesStepData?.teams || data?.teams || reviewData?.teams || []
            const noDBATeam = branchesStepData?.noDBATeam || data?.noDBATeam || reviewData?.noDBATeam || false
            const dbaTeams = teamsData.filter((t: any) => t.teamType === 'DBA Team' || t.team_type === 'DBA Team')
            if (noDBATeam) return 'No DBA teams (toggle enabled)'
            return `${dbaTeams.length} DBA team(s)`
          })(),
        },
        {
          label: 'Corporate Teams',
          value: (() => {
            const branchesStepData = data?.branches || {}
            const teamsData = branchesStepData?.teams || data?.teams || reviewData?.teams || []
            const noCorporateTeam = branchesStepData?.noCorporateTeam || data?.noCorporateTeam || reviewData?.noCorporateTeam || false
            const corporateTeams = teamsData.filter((t: any) => t.teamType === 'Corporate Team' || t.team_type === 'Corporate Team')
            if (noCorporateTeam) return 'No corporate teams (toggle enabled)'
            return `${corporateTeams.length} corporate team(s)`
          })(),
        },
      ],
    },
  ]

  const allComplete = sections.every((s) => s.complete)
  // Calculate completion percentage based on current sections state
  const calculatedCompletionPercent = Math.round((sections.filter((s) => s.complete).length / sections.length) * 100)
  // Use calculated percentage if all sections are complete, otherwise use database value
  const completionPercent = allComplete ? 100 : (reviewData?.onboarding_completion_percent || calculatedCompletionPercent)

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Review & Complete Onboarding
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Review all information before completing onboarding. All sections must be complete to activate the client.
        </p>
      </div>

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <div className="flex items-center gap-3">
          {allComplete ? (
            <CheckCircle2 className="w-5 h-5 text-green-500" />
          ) : (
            <AlertCircle className="w-5 h-5 text-yellow-500" />
          )}
          <div>
            <div className="font-medium text-gray-900 dark:text-white">
              {allComplete
                ? 'All sections are complete!'
                : 'Some sections are incomplete'}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Completion: {completionPercent}%
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {sections.map((section) => (
          <div
            key={section.id}
            className={`p-4 border-2 rounded-lg ${
              section.complete
                ? 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20'
                : 'border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-900/20'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                {section.complete ? (
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                ) : (
                  <XCircle className="w-5 h-5 text-yellow-500" />
                )}
                <h4 className="font-medium text-gray-900 dark:text-white">
                  {section.name}
                </h4>
              </div>
              <span
                className={`px-2 py-1 rounded text-xs ${
                  section.complete
                    ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                    : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300'
                }`}
              >
                {section.complete ? 'Complete' : 'Incomplete'}
              </span>
            </div>
            <div className="space-y-1 ml-7">
              {section.details.map((detail, idx) => (
                <div key={idx} className="text-sm text-gray-600 dark:text-gray-400">
                  <span className="font-medium">{detail.label}:</span> {detail.value}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {!allComplete && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-500 mt-0.5" />
            <div>
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                Cannot Complete Onboarding
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Please complete all required sections before activating the client. You can go back to any step to make changes.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

