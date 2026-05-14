'use client'

import { useState, useEffect } from 'react'
import { X, ChevronLeft, ChevronRight, CheckCircle2, Circle, AlertCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useClients } from '@/context/ClientContext'
import { toastSuccess, toastError } from '@/components/ui/Toast'
import OnboardingStepPlan from './steps/OnboardingStepPlan'
import OnboardingStepOverview from './steps/OnboardingStepOverview'
import OnboardingStepHeadquarters from './steps/OnboardingStepHeadquarters'
import OnboardingStepControlPersons from './steps/OnboardingStepControlPersons'
import OnboardingStepLicensing from './steps/OnboardingStepLicensing'
import OnboardingStepDocuments from './steps/OnboardingStepDocuments'
import OnboardingStepContacts from './steps/OnboardingStepContacts'
import OnboardingStepBranding from './steps/OnboardingStepBranding'
import OnboardingStepPeople from './steps/OnboardingStepPeople'
import OnboardingStepBranchesTeams from './steps/OnboardingStepBranchesTeams'
import OnboardingStepReview from './steps/OnboardingStepReview'

interface OnboardingWizardProps {
  clientId?: string // If provided, we're resuming an existing onboarding
  initialOnboardingData?: any // If provided, pre-populate onboarding data (only used when no clientId)
  onComplete?: (clientId: string) => void
  onCancel?: () => void
  asPage?: boolean // If true, render as page instead of modal
}

// `required: true` means the step must be complete to activate the client.
// Everything else can be filled in after activation — staff can start working
// the client before the long tail is done. Order places required steps first.
const STEPS = [
  { id: 'plan',         name: 'Plan & Services',  component: OnboardingStepPlan,           required: true  },
  { id: 'overview',     name: 'Company Details',  component: OnboardingStepOverview,       required: true  },
  { id: 'headquarters', name: 'Headquarters',     component: OnboardingStepHeadquarters,   required: true  },
  { id: 'contacts',     name: 'Contacts',         component: OnboardingStepContacts,       required: true  },
  { id: 'branding',     name: 'Branding & DBAs',  component: OnboardingStepBranding,       required: false },
  { id: 'people',       name: 'People',           component: OnboardingStepPeople,         required: false },
  { id: 'branches',         name: 'Branches & Teams', component: OnboardingStepBranchesTeams,  required: false },
  { id: 'control_persons',  name: 'Control Persons',  component: OnboardingStepControlPersons, required: false },
  { id: 'licensing',        name: 'Licensing',        component: OnboardingStepLicensing,      required: false },
  { id: 'documents',    name: 'Documents',        component: OnboardingStepDocuments,      required: false },
  { id: 'review',       name: 'Review & Finish',  component: OnboardingStepReview,         required: false },
]

export default function NewClientOnboardingWizard({
  clientId: initialClientId,
  initialOnboardingData,
  onComplete,
  onCancel,
  asPage = false,
}: OnboardingWizardProps) {
  const router = useRouter()
  const { refreshClients } = useClients()
  const [currentStep, setCurrentStep] = useState(0)
  const [clientId, setClientId] = useState<string | null>(initialClientId || null)

  // localStorage key for the in-progress wizard. Scoped to "no existing
  // client" mode — once a client_id exists, server-side onboarding state is
  // the source of truth and we don't need the local copy.
  const DRAFT_KEY = 'ease.onboardingWizard.draft.v1'

  // Initialize onboardingData with initialOnboardingData if provided. Draft
  // restoration happens in the post-mount effect below to keep SSR and
  // client-hydration output identical (reading localStorage during render
  // would diverge them and trigger React #418).
  const [onboardingData, setOnboardingData] = useState<any>(
    !initialClientId && initialOnboardingData ? initialOnboardingData : {}
  )
  const [completionPercent, setCompletionPercent] = useState(0)
  // Restore prior in-flight wizard state after mount when starting fresh
  // (no clientId, no explicit initialOnboardingData). Without this, a
  // browser reload mid-wizard wiped everything (F-017).
  useEffect(() => {
    if (initialClientId) return
    if (initialOnboardingData) return
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object' || !parsed.data) return
      setOnboardingData(parsed.data)
      if (typeof parsed.step === 'number') {
        setCurrentStep(Math.min(Math.max(parsed.step, 0), STEPS.length - 1))
      }
      toastSuccess('Resumed your previous onboarding draft.')
    } catch {
      /* ignore malformed draft */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Persist onboardingData + currentStep on every change so a reload picks
  // up where the user left off. We only persist when there's no clientId
  // (server-side state owns it after the client is created).
  useEffect(() => {
    if (initialClientId || clientId) return
    if (typeof window === 'undefined') return
    try {
      // Skip when the draft is empty (initial mount with no user input).
      if (Object.keys(onboardingData || {}).length === 0) {
        window.localStorage.removeItem(DRAFT_KEY)
        return
      }
      window.localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ data: onboardingData, step: currentStep, savedAt: Date.now() }),
      )
    } catch {
      // localStorage may be full or disabled — fail silently rather than
      // breaking the wizard.
    }
  }, [onboardingData, currentStep, clientId, initialClientId])

  // Once the server-side client is created, the localStorage draft is
  // obsolete — drop it so the user doesn't see a stale "resume" prompt
  // next time they open the wizard fresh.
  useEffect(() => {
    if (clientId && typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(DRAFT_KEY)
      } catch {
        /* ignore */
      }
    }
  }, [clientId])
  // Optimistic-lock token. Updated from every GET and successful PUT response;
  // sent back on PUTs so concurrent edits surface as 409 + auto-refresh.
  const [version, setVersion] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Load existing onboarding data if clientId is provided
  useEffect(() => {
    if (initialClientId) {
      loadOnboardingData(initialClientId)
    }
  }, [initialClientId])

  const loadOnboardingData = async (id: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/clients/${id}/onboarding`)
      if (response.ok) {
        const { client } = await response.json()
        
        // Transform API response to match component expectations
        const transformedData: any = {
          // Plan & Services: reconstruct the SOS shape the Plan step expects
          plan: {
            engagementType: client.engagement_type || '',
            tier: (client.tier || '').toLowerCase(),
            alacarteBand: client.alacarte_band || '',
            addOns: (client.client_service_levels || [])
              .filter((s: any) => s.is_contracted)
              .map((s: any) => ({
                serviceName: s.service_name,
                qty: s.quantity || 1,
              })),
            loBand: client.lo_band || 0,
            pipelineMgmt: {
              model: client.pipeline_mgmt_model || '',
              level: client.pipeline_mgmt_level || 0,
            },
            preferredPartnerCredit:
              Number(client.preferred_partner_credit) > 0,
          },
          // Overview: map name to legalName, and include other fields.
          // county/fiscal_year_end_day are real columns now (migration 113),
          // so no notes-JSON fallback.
          overview: {
            legalName: client.name || '',
            entityType: client.entity_type || '',
            stateOfFormation: client.state_of_formation || '',
            dateOfFormation: client.established_date
              ? new Date(client.established_date).toISOString().split('T')[0]
              : '',
            fiscalYearEndMonth: client.fiscal_year_end_month?.toString() || '',
            fiscalYearEndDay: client.fiscal_year_end_day?.toString() || '',
            ein: client.ein || '',
            dbaName: client.dba_name || '',
            category: client.category || '',
            nmlsStatus: client.nmls_status || 'active',
            nmlsId: client.nmls_id || '',
            streetAddress: client.address || '',
            city: client.city || '',
            state: client.state || '',
            zipCode: client.zip_code || '',
            county: client.county || '',
          },
          // Headquarters: main office row split out of branches.
          headquarters: {
            headquarters: client.headquarters || [],
          },
          // Licensing: pass through as-is
          licensing: {
            licenses: client.company_licenses || []
          },
          // Documents: pass through as-is, including notAvailable status
          documents: {
            documents: client.documents || [],
            notAvailable: client.documentsNotAvailable || {}
          },
          // Contacts: pass through as-is
          contacts: {
            contacts: client.contacts || []
          },
          // Branding: transform branding and dbas
          branding: {
            brandingData: client.branding ? {
              legalName: client.branding.legal_name || '',
              primaryDba: client.branding.primary_dba || '',
              primaryWebsite: client.branding.primary_website || '',
              primaryLogoUrl: client.branding.primary_logo_url || '',
              dbas: (client.branding.dbas || []).map((dba: any) => ({
                dbaName: dba.dba_name || '',
                nmlsId: dba.nmls_id || '',
                stateJurisdictions: dba.state_jurisdictions || [],
                isPrimary: dba.is_primary || false,
                isActive: dba.is_active !== undefined ? dba.is_active : true,
                notes: dba.notes || '',
              })),
            } : null,
            branding: client.branding || null,
            dbas: client.branding?.dbas || []
          },
          // People: pass through as-is
          people: {
            people: client.people || []
          },
          // Branches: non-HQ only (HQ has its own step now).
          branches: {
            branches: client.branches || [],
            teams: client.teams || [],
            noBranch: client.noBranch || false,
            noDBATeam: client.noDBATeam || false,
            noCorporateTeam: client.noCorporateTeam || false,
          },
          // Control Persons (MU2) — backend returns snake_case rows; the
          // step component normalizes both shapes.
          control_persons: {
            controlPersons: client.control_persons || [],
          },
        }
        
        console.log('✅ Loaded onboarding data:', {
          plan: transformedData.plan?.engagementType,
          overview: transformedData.overview,
          completionPercent: client.onboarding_completion_percent
        })
        
        setOnboardingData(transformedData)
        setCompletionPercent(client.onboarding_completion_percent || 0)
        if (typeof client.version === 'number') {
          setVersion(client.version)
        }
        
        // Determine which step to resume at
        const resumeStep = determineResumeStep(client)
        console.log(`Resuming at step ${resumeStep + 1}: ${STEPS[resumeStep]?.name ?? 'Unknown'}`)
        setCurrentStep(resumeStep)
      }
    } catch (error) {
      console.error('Error loading onboarding data:', error)
    } finally {
      setLoading(false)
    }
  }

  const determineResumeStep = (client: any): number => {
    // Completion predicates, keyed by step id — order-independent so the STEPS
    // array can be reordered without breaking resume.
    const requiredDocTypes = [
      'OPERATING_AGREEMENT_OR_BYLAWS',
      'EIN_LETTER_CP575',
      'POLICIES_AND_PROCEDURES',
      'COMPENSATION_PLAN',
      'EMPLOYMENT_AGREEMENT_SAMPLE',
      'INDEPENDENT_CONTRACTOR_AGREEMENT_SAMPLE',
      'PAST_EXAM_REPORT',
    ]
    const checksById: Record<string, () => boolean> = {
      plan: () =>
        !!(client.engagement_type && (client.tier || client.alacarte_band)),
      overview: () =>
        !!(client.name && client.entity_type && client.state_of_formation),
      headquarters: () =>
        !!(client.headquarters && client.headquarters.length > 0),
      contacts: () => {
        const hasPrimary = client.contacts?.some((c: any) => {
          const roles = c.roles || (typeof c.roles === 'string' ? [c.roles] : [])
          return Array.isArray(roles) && roles.includes('Primary Compliance Contact')
        })
        return client.contacts && client.contacts.length > 0 && hasPrimary
      },
      licensing: () =>
        !!(client.company_licenses && client.company_licenses.length > 0),
      documents: () => {
        const uploaded = new Set(client.documents?.map((d: any) => d.category) || [])
        const notAvail = client.documentsNotAvailable || {}
        return requiredDocTypes.every(
          (t) => uploaded.has(t) || notAvail[t] === true,
        )
      },
      branding: () =>
        !!(
          client.branding &&
          (client.branding.legal_name ||
            (client.branding.dbas && client.branding.dbas.length > 0))
        ),
      people: () => !!(client.people && client.people.length > 0),
      branches: () => !!(client.branches && client.branches.length > 0),
      control_persons: () =>
        !!(client.control_persons && client.control_persons.length > 0),
      review: () => false,
    }

    for (let i = 0; i < STEPS.length; i++) {
      const id = STEPS[i]?.id ?? ''
      if (!checksById[id]?.()) {
        console.log(`Resuming at step ${i} (${STEPS[i]?.name ?? 'Unknown'})`)
        return i
      }
    }
    return STEPS.length - 1
  }

  // Check if a step is actually completed based on onboarding data
  const isStepCompleted = (stepIndex: number): boolean => {
    const stepId = STEPS[stepIndex]?.id ?? ''
    const data = onboardingData[stepId]

    switch (stepId) {
      case 'plan':
        // Plan is complete when an engagement type is chosen with the
        // follow-on required selection filled in: full-service → tier,
        // à la carte → pricing band, legacy → no further gating.
        if (!data?.engagementType) return false
        if (data.engagementType === 'full_service') return !!data.tier
        if (data.engagementType === 'alacarte_only') return !!data.alacarteBand
        if (data.engagementType === 'legacy') return true
        return false

      case 'overview':
        // NMLS ID is optional for brand-new companies (pre-application).
        return !!(data?.legalName && data?.entityType && data?.stateOfFormation)
      
      case 'licensing':
        // Check if at least one license has been added
        return data?.licenses && Array.isArray(data.licenses) && data.licenses.length > 0
      
      case 'documents':
        // Check if all required documents are uploaded or marked as not available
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
        if (data?.documents) {
          if (Array.isArray(data.documents)) {
            // If it's an array, extract categories
            uploadedDocTypes = new Set(data.documents.map((d: any) => d.category))
          } else {
            // If it's an object, use the keys (which are document types)
            uploadedDocTypes = new Set(Object.keys(data.documents))
          }
        } else {
          uploadedDocTypes = new Set()
        }
        const documentsNotAvailable = data?.documentsNotAvailable || data?.notAvailable || {}
        return requiredDocTypes.every((type) => 
          uploadedDocTypes.has(type) || documentsNotAvailable[type] === true
        )
      
      case 'contacts':
        // Check if contacts exist and at least one has Primary Compliance Contact role
        const contacts = data?.contacts || []
        const hasPrimary = contacts.some((c: any) => {
          const roles = c.roles || (typeof c.roles === 'string' ? [c.roles] : [])
          return Array.isArray(roles) && roles.includes('Primary Compliance Contact')
        })
        return contacts.length > 0 && hasPrimary
      
      case 'branding':
        // Check if branding has legal name or at least one DBA
        // Handle both structures: 
        // - { brandingData: { legalName, dbas: [...] } } from component
        // - { branding: { legal_name, ... }, dbas: [...] } from API
        const brandingData = data?.brandingData || data?.branding
        const hasLegalName = !!(brandingData?.legalName || brandingData?.legal_name)
        const dbasFromBrandingData = data?.brandingData?.dbas || []
        const dbasFromData = data?.dbas || []
        const dbas = dbasFromBrandingData.length > 0 ? dbasFromBrandingData : dbasFromData
        const hasDbas = Array.isArray(dbas) && dbas.length > 0
        return !!(hasLegalName || hasDbas)
      
      case 'people':
        // Check if at least one person has been added
        return data?.people && Array.isArray(data.people) && data.people.length > 0
      
      case 'headquarters':
        // HQ step is complete once the main office row has the required
        // address fields (name/address/city/state/zip).
        const hqs = data?.headquarters || []
        if (!Array.isArray(hqs) || hqs.length === 0) return false
        const hq = hqs[0]
        return !!(
          hq?.name &&
          (hq?.address || hq?.streetAddress) &&
          hq?.city &&
          hq?.state &&
          (hq?.zipCode || hq?.zip_code)
        )

      case 'branches':
        // Non-HQ branches + team toggles. HQ is now its own step.
        const branches = data?.branches || []
        const teams = data?.teams || []
        const noBranch = data?.noBranch || false
        const noDBATeam = data?.noDBATeam || false
        const noCorporateTeam = data?.noCorporateTeam || false
        const dbaTeams = teams.filter(
          (t: any) => t.teamType === 'DBA Team' || t.team_type === 'DBA Team',
        )
        const corporateTeams = teams.filter(
          (t: any) =>
            t.teamType === 'Corporate Team' || t.team_type === 'Corporate Team',
        )
        const branchesComplete =
          noBranch || (Array.isArray(branches) && branches.length > 0)
        const dbaTeamsComplete =
          noDBATeam || (Array.isArray(dbaTeams) && dbaTeams.length > 0)
        const corporateTeamsComplete =
          noCorporateTeam ||
          (Array.isArray(corporateTeams) && corporateTeams.length > 0)
        return branchesComplete && dbaTeamsComplete && corporateTeamsComplete
      
      case 'control_persons':
        // Optional: any non-empty roster counts as complete.
        return Array.isArray(data?.controlPersons) && data.controlPersons.length > 0

      case 'review':
        // Review step is always available (not based on completion)
        return false

      default:
        return false
    }
  }

  // Activation is gated on required steps only, not overall completion %.
  // Optional steps can be filled in after the client is Active.
  const requiredStepsComplete = (): boolean => {
    return STEPS.every((s, i) => !s.required || isStepCompleted(i))
  }

  // Auto-save debounce timer
  const [saveTimer, setSaveTimer] = useState<NodeJS.Timeout | null>(null)

  const handleStepDataChange = (stepId: string, data: any) => {
    // Update local state immediately
    setOnboardingData((prev: any) => ({
      ...prev,
      [stepId]: data,
    }))
    
    // Auto-save after 1 second of no changes (debounce)
    if (saveTimer) {
      clearTimeout(saveTimer)
    }
    
    const timer = setTimeout(() => {
      // Only auto-save if client exists
      if (clientId) {
        saveStepData(stepId)
      } else if (stepId === 'overview' && data.legalName?.trim()) {
        // For new clients, create client when legal name is entered
        saveStepData(stepId)
      }
    }, 1000) // 1 second debounce
    
    setSaveTimer(timer)
  }

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (saveTimer) {
        clearTimeout(saveTimer)
      }
    }
  }, [saveTimer])

  const handleNext = async () => {
    if (currentStep < STEPS.length - 1) {
      // Save current step data before moving to next step
      try {
        await saveStepData(STEPS[currentStep]?.id ?? '')
        console.log(`Saved ${STEPS[currentStep]?.name ?? ''} step data before moving to next step`)
      } catch (error) {
        console.error('Error saving step data:', error)
        // Still allow navigation even if save fails
      }
      setCurrentStep(currentStep + 1)
    }
  }

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleStepClick = async (stepIndex: number) => {
    // Don't do anything if clicking the current step
    if (stepIndex === currentStep) {
      return
    }
    
    // Save current step data before jumping
    if (clientId) {
      await saveStepData(STEPS[currentStep]?.id ?? '')
    }

    // Jump to the selected step
    setCurrentStep(stepIndex)
  }

  const handleSaveAndExit = async () => {
    // Check if at least legal name is provided (Overview step)
    const overviewData = onboardingData.overview
    if (!overviewData || !overviewData.legalName || !overviewData.legalName.trim()) {
      alert('Please complete at least the Legal Name field in the Overview step before saving.')
      return
    }

    setSaving(true)
    try {
      // If client doesn't exist yet, create it first
      if (!clientId && overviewData) {
        const { legalName, entityType, stateOfFormation, nmlsId } = overviewData
        
        // Create client with at least legal name (other fields can be empty for now)
        const response = await fetch('/api/clients/onboarding', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: legalName,
            legalName,
            entityType: entityType || 'Other',
            stateOfFormation: stateOfFormation || 'AL',
            nmlsId: nmlsId || '',
          }),
        })
        
        if (response.ok) {
          const { client } = await response.json()
          console.log('✅ Client created successfully:', client.id, client.name)
          toastSuccess(`Client "${client.name}" created successfully!`)
          setClientId(client.id)
          
          // Now save the overview step data to update the client with all fields
          if (overviewData && (entityType || stateOfFormation || nmlsId)) {
            try {
              const updateResponse = await fetch(`/api/clients/${client.id}/onboarding`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  step: 'overview',
                  data: overviewData,
                }),
              })
              if (updateResponse.ok) {
                console.log('✅ Overview data saved')
              }
            } catch (updateError) {
              console.error('Error updating overview data:', updateError)
              // Don't fail - client is created, data can be updated later
            }
          }
          
          // Save current step data if not overview
          if (STEPS[currentStep]?.id !== 'overview') {
            await saveStepData(STEPS[currentStep]?.id ?? '')
          }
          
          // Refresh clients list - wait a bit for database to be ready
          await new Promise(resolve => setTimeout(resolve, 500))
          console.log('🔄 Refreshing clients list...')
          await refreshClients()
          console.log('✅ Clients list refreshed')
          
          // Give it a moment then navigate
          await new Promise(resolve => setTimeout(resolve, 300))
        } else {
          const error = await response.json().catch(() => ({}))
          console.error('❌ Failed to create client:', error)
          toastError(error?.error || 'Failed to create client. Please try again.')
          setSaving(false)
          return
        }
      } else if (clientId) {
        // Client exists, save current step data
        await saveStepData(STEPS[currentStep]?.id ?? '')
        // Refresh clients list
        await refreshClients()
        // Small delay to ensure refresh completes
        await new Promise(resolve => setTimeout(resolve, 500))
      }
      
      if (onCancel) {
        onCancel()
      } else {
        router.push('/clients')
        // Refresh will happen via the router navigation
      }
    } catch (error) {
      console.error('Error saving:', error)
      alert('Failed to save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const saveStepData = async (stepId: string) => {
    if (!clientId) {
      // Create new client if it doesn't exist (only for overview step)
      if (stepId === 'overview' && onboardingData.overview) {
        const { legalName, entityType, stateOfFormation, nmlsId } = onboardingData.overview
        if (!legalName || !legalName.trim()) {
          console.warn('Cannot create client: legal name is required')
          return
        }
        
        try {
          const response = await fetch('/api/clients/onboarding', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: legalName,
              legalName,
              entityType: entityType || null,
              stateOfFormation: stateOfFormation || null,
              nmlsId: nmlsId || null,
            }),
          })
          
          if (response.ok) {
            const { client } = await response.json()
            console.log('✅ Created client:', client.id)
            toastSuccess(`Client "${client.name}" created successfully!`)
            setClientId(client.id)
            
            // Now save the overview data
            const updateResponse = await fetch(`/api/clients/${client.id}/onboarding`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                step: 'overview',
                data: onboardingData.overview,
              }),
            })
            if (updateResponse.ok) {
              const { completionPercent: newPercent } = await updateResponse.json()
              setCompletionPercent(newPercent)
            }
          } else {
            const error = await response.json().catch(() => ({}))
            console.error('Failed to create client:', error)
            toastError(
              error?.error || 'Could not save client. Check the highlighted fields and try again.'
            )
          }
        } catch (error) {
          console.error('Error creating client:', error)
          toastError('Network error while saving client. Check your connection and try again.')
        }
      }
      return
    }

    // Update step data for existing client
    const stepData = onboardingData[stepId]
    if (stepData) {
      try {
        const response = await fetch(`/api/clients/${clientId}/onboarding`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            step: stepId,
            data: stepData,
            // Optimistic-lock token; backend returns 409 if it doesn't match.
            ...(version != null ? { version } : {}),
          }),
        })
        if (response.ok) {
          const body = await response.json()
          setCompletionPercent(body.completionPercent ?? body.completion_percent ?? 0)
          if (typeof body.version === 'number') setVersion(body.version)
        } else if (response.status === 409) {
          // Concurrent-edit conflict. Refresh from server (which gives us the
          // current version), then re-apply this step's local state on top
          // and retry once. If it conflicts again, surface to the user.
          console.warn('Onboarding 409 — another writer beat us; reloading')
          await loadOnboardingData(clientId)
          const retry = await fetch(`/api/clients/${clientId}/onboarding`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ step: stepId, data: stepData }),
          })
          if (retry.ok) {
            const body = await retry.json()
            setCompletionPercent(body.completionPercent ?? body.completion_percent ?? 0)
            if (typeof body.version === 'number') setVersion(body.version)
          } else {
            console.error(
              'Save failed after 409 retry:',
              await retry.text(),
            )
          }
        } else {
          const error = await response.json().catch(() => ({}))
          console.error('Failed to save step data:', error)
        }
      } catch (error) {
        console.error('Error saving step data:', error)
      }
    }
  }

  const handleComplete = async () => {
    if (!clientId) {
      // Most often this happens when the very first /api/clients/onboarding
      // POST silently failed during the wizard. Without telling the user, the
      // Activate button looks dead. Surface the situation explicitly.
      toastError(
        'No client record exists yet. Go back to Step 2 (Company Details), confirm the legal name, and try again.'
      )
      return
    }

    setSaving(true)
    try {
      const response = await fetch(`/api/clients/${clientId}/onboarding/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      if (response.ok) {
        // Get client name for success message
        const clientResponse = await fetch(`/api/clients/${clientId}`)
        const clientData = clientResponse.ok ? await clientResponse.json() : null
        const clientName = clientData?.name || 'Client'

        toastSuccess(`Client "${clientName}" onboarding completed successfully!`)

        // Refresh clients list to ensure the updated client is in context
        await refreshClients()

        if (onComplete) {
          onComplete(clientId)
        } else {
          // Small delay to ensure context is updated before navigation
          setTimeout(() => {
            router.push(`/clients/${clientId}`)
          }, 100)
        }
      } else {
        const error = await response.json().catch(() => ({}))
        toastError(error?.error || 'Cannot complete onboarding. Please check all required fields.')
      }
    } catch (error) {
      console.error('Error completing onboarding:', error)
      toastError('Failed to complete onboarding. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    if (asPage) {
      return (
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500 mx-auto mb-3" />
            <p className="text-gray-600 dark:text-gray-400">Loading onboarding data...</p>
          </div>
        </div>
      )
    }
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-8">
          <div className="text-center">Loading onboarding data...</div>
        </div>
      </div>
    )
  }

  const currentStepData = STEPS[currentStep]!
  const CurrentStepComponent = currentStepData.component
  const isLastStep = currentStep === STEPS.length - 1
  const isFirstStep = currentStep === 0

  // Progress bar value: prefer the server-reported completion percent (which
  // reflects ACTUAL field-level completeness across the client record), but
  // fall back to a step-position estimate so the bar starts moving from
  // step 1 instead of staying frozen at 0% until a save round-trips
  // (F-006 in the walkthrough).
  const stepBasedPercent = Math.round((currentStep / Math.max(STEPS.length - 1, 1)) * 100)
  const displayedProgressPercent = Math.max(completionPercent, stepBasedPercent)

  if (asPage) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full overflow-hidden flex flex-col" style={{ minHeight: '600px' }}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              New Client Onboarding
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Step {currentStep + 1} of {STEPS.length}: {currentStepData.name}
            </p>
          </div>
          {!asPage && (
            <button
              type="button"
              onClick={() => {
                if (onCancel) {
                  onCancel()
                } else {
                  router.push('/clients')
                }
              }}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-6 h-6 text-gray-600 dark:text-gray-400" />
            </button>
          )}
        </div>

        {/* Progress Bar */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Progress
            </span>
            <span className="text-sm font-medium text-[#035F9E]">
              {displayedProgressPercent}%
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-[#035F9E] h-2 rounded-full transition-all duration-300"
              style={{ width: `${displayedProgressPercent}%` }}
            />
          </div>
        </div>

        {/* Step Indicators */}
        <div className="px-6 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 overflow-x-auto overflow-y-hidden flex-shrink-0" style={{ height: '56px', minHeight: '56px' }}>
          <div className="flex items-center h-full gap-1" style={{ minWidth: 'max-content', width: 'max-content' }}>
            {STEPS.map((step, index) => {
              const isCompleted = isStepCompleted(index)
              const isCurrent = index === currentStep
              // Required-but-incomplete: AlertCircle (orange).
              // Optional-incomplete: Circle (neutral) — it's not blocking.
              const Icon = isCompleted
                ? CheckCircle2
                : step.required
                ? AlertCircle
                : Circle

              return (
                <button
                  key={step.id}
                  onClick={() => handleStepClick(index)}
                  className={`relative flex items-center justify-center gap-2 px-4 h-full border-b-2 transition-all whitespace-nowrap group flex-shrink-0 ${
                    isCurrent
                      ? 'border-[#035F9E] text-[#035F9E] dark:text-blue-400 font-semibold bg-blue-50 dark:bg-blue-900/10'
                      : isCompleted
                      ? 'border-transparent text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer'
                      : step.required
                      ? 'border-transparent text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 hover:border-orange-300 dark:hover:border-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/10 cursor-pointer'
                      : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer'
                  }`}
                  style={{ minWidth: 'auto' }}
                  title={
                    isCurrent
                      ? `Current step: ${step.name}`
                      : isCompleted
                      ? `Completed: ${step.name}`
                      : step.required
                      ? `Required: ${step.name} must be complete to activate the client`
                      : `Optional: ${step.name} can be completed after activation`
                  }
                >
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 transition-colors ${
                      isCurrent
                        ? 'text-[#035F9E] dark:text-blue-400'
                        : isCompleted
                        ? 'text-green-600 dark:text-green-400'
                        : step.required
                        ? 'text-orange-500 dark:text-orange-400'
                        : 'text-gray-400 dark:text-gray-500'
                    }`}
                  />
                  <span className="text-sm font-medium flex-shrink-0">
                    {step.name}
                    {step.required && !isCompleted && (
                      <span
                        className="ml-1 text-red-500"
                        aria-label="required"
                        title="Required to activate client"
                      >
                        *
                      </span>
                    )}
                  </span>
                  {index < STEPS.length - 1 && (
                    <ChevronRight className="w-3 h-3 text-gray-300 dark:text-gray-600 ml-2 flex-shrink-0" />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Step Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <CurrentStepComponent
            clientId={clientId}
            data={(() => {
              if (currentStepData.id === 'review') return onboardingData
              const stepData = onboardingData[currentStepData.id] || {}
              // Pre-fill the Branding step's Legal Name from Step 2 (Overview)
              // if Branding doesn't already have its own value. Saves the user
              // from typing the same legal name twice (F-007).
              if (currentStepData.id === 'branding' && !stepData.legalName) {
                return { ...stepData, legalName: onboardingData.overview?.legalName || '' }
              }
              // Pass the company address through to the Headquarters step so it
              // can offer a "Same as company address" toggle (F-004) without
              // needing to fetch overview data itself.
              if (currentStepData.id === 'headquarters') {
                return { ...stepData, overview: onboardingData.overview || {} }
              }
              return stepData
            })()}
            onChange={(data) => handleStepDataChange(currentStepData.id, data)}
            onNext={handleNext}
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <button
            onClick={handleSaveAndExit}
            disabled={saving || !onboardingData.overview?.legalName?.trim()}
            className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title={!onboardingData.overview?.legalName?.trim() ? 'Please complete at least the Legal Name field in Overview step' : ''}
          >
            {saving ? 'Saving...' : 'Save & Exit'}
          </button>

          <div className="flex items-center gap-4">
            <button
              onClick={handleBack}
              disabled={isFirstStep}
              className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
            {isLastStep ? (
              <button
                onClick={handleComplete}
                disabled={saving || !requiredStepsComplete()}
                className="px-6 py-2 bg-[#035F9E] hover:bg-[#024a7a] disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors font-medium"
                title={
                  !requiredStepsComplete()
                    ? 'Plan & Services, Company Details, Headquarters, and a Primary Compliance Contact are required to activate.'
                    : ''
                }
              >
                {saving ? 'Completing...' : 'Activate Client'}
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="px-6 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors font-medium flex items-center gap-2"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Modal mode
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col" style={{ minHeight: '600px' }}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              New Client Onboarding
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Step {currentStep + 1} of {STEPS.length}: {currentStepData.name}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (onCancel) {
                onCancel()
              } else {
                router.push('/clients')
              }
            }}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-6 h-6 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Progress
            </span>
            <span className="text-sm font-medium text-[#035F9E]">
              {displayedProgressPercent}%
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-[#035F9E] h-2 rounded-full transition-all duration-300"
              style={{ width: `${displayedProgressPercent}%` }}
            />
          </div>
        </div>

        {/* Step Indicators */}
        <div className="px-6 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 overflow-x-auto overflow-y-hidden flex-shrink-0" style={{ height: '56px', minHeight: '56px' }}>
          <div className="flex items-center h-full gap-1" style={{ minWidth: 'max-content', width: 'max-content' }}>
            {STEPS.map((step, index) => {
              const isCompleted = isStepCompleted(index)
              const isCurrent = index === currentStep
              const Icon = isCompleted 
                ? CheckCircle2 
                : (step.id === 'review' ? Circle : AlertCircle)

              return (
                <button
                  key={step.id}
                  onClick={() => handleStepClick(index)}
                  className={`relative flex items-center justify-center gap-2 px-4 h-full border-b-2 transition-all whitespace-nowrap group flex-shrink-0 ${
                    isCurrent
                      ? 'border-[#035F9E] text-[#035F9E] dark:text-blue-400 font-semibold bg-blue-50 dark:bg-blue-900/10'
                      : isCompleted
                      ? 'border-transparent text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer'
                      : step.required
                      ? 'border-transparent text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 hover:border-orange-300 dark:hover:border-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/10 cursor-pointer'
                      : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer'
                  }`}
                  style={{ minWidth: 'auto' }}
                  title={
                    isCurrent
                      ? `Current step: ${step.name}`
                      : isCompleted
                      ? `Completed: ${step.name}`
                      : step.required
                      ? `Required: ${step.name} must be complete to activate the client`
                      : `Optional: ${step.name} can be completed after activation`
                  }
                >
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 transition-colors ${
                      isCurrent
                        ? 'text-[#035F9E] dark:text-blue-400'
                        : isCompleted
                        ? 'text-green-600 dark:text-green-400'
                        : step.required
                        ? 'text-orange-500 dark:text-orange-400'
                        : 'text-gray-400 dark:text-gray-500'
                    }`}
                  />
                  <span className="text-sm font-medium flex-shrink-0">
                    {step.name}
                    {step.required && !isCompleted && (
                      <span
                        className="ml-1 text-red-500"
                        aria-label="required"
                        title="Required to activate client"
                      >
                        *
                      </span>
                    )}
                  </span>
                  {index < STEPS.length - 1 && (
                    <ChevronRight className="w-3 h-3 text-gray-300 dark:text-gray-600 ml-2 flex-shrink-0" />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Step Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <CurrentStepComponent
            clientId={clientId}
            data={(() => {
              if (currentStepData.id === 'review') return onboardingData
              const stepData = onboardingData[currentStepData.id] || {}
              // Pre-fill the Branding step's Legal Name from Step 2 (Overview)
              // if Branding doesn't already have its own value. Saves the user
              // from typing the same legal name twice (F-007).
              if (currentStepData.id === 'branding' && !stepData.legalName) {
                return { ...stepData, legalName: onboardingData.overview?.legalName || '' }
              }
              // Pass the company address through to the Headquarters step so it
              // can offer a "Same as company address" toggle (F-004) without
              // needing to fetch overview data itself.
              if (currentStepData.id === 'headquarters') {
                return { ...stepData, overview: onboardingData.overview || {} }
              }
              return stepData
            })()}
            onChange={(data) => handleStepDataChange(currentStepData.id, data)}
            onNext={handleNext}
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <button
            onClick={handleSaveAndExit}
            disabled={saving || !onboardingData.overview?.legalName?.trim()}
            className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title={!onboardingData.overview?.legalName?.trim() ? 'Please complete at least the Legal Name field in Overview step' : ''}
          >
            {saving ? 'Saving...' : 'Save & Exit'}
          </button>

          <div className="flex items-center gap-4">
            <button
              onClick={handleBack}
              disabled={isFirstStep}
              className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
            {isLastStep ? (
              <button
                onClick={handleComplete}
                disabled={saving || !requiredStepsComplete()}
                className="px-6 py-2 bg-[#035F9E] hover:bg-[#024a7a] disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors font-medium"
                title={
                  !requiredStepsComplete()
                    ? 'Plan & Services, Company Details, Headquarters, and a Primary Compliance Contact are required to activate.'
                    : ''
                }
              >
                {saving ? 'Completing...' : 'Activate Client'}
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="px-6 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors font-medium flex items-center gap-2"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

