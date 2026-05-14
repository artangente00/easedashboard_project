'use client'

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import { api } from '@/lib/api-client'

export interface Client {
  id: string
  name: string
  nmlsId: string
  logo?: string
  isActive?: boolean
  status?: 'Onboarding' | 'Active' | 'Inactive'
  auditStatus: 'Complete' | 'In Progress' | 'Pending' | 'Overdue'
  riskScore: number
  companyType?: string
  entityType?: string
  stateOfFormation?: string
  address?: string
  city?: string
  state?: string
  zipCode?: string
  phone?: string
  email?: string
  website?: string
  los?: string
  accessProvidedToLos?: string
  nmlsAccessProvided?: string
  establishedDate?: string
  engagementStart?: string
  tier?: 'LAUNCH' | 'GROW' | 'SCALE' | 'THRIVE' | 'ENTERPRISE' | 'ENTERPRISE_PLUS'
  workload?: 'LOW' | 'MEDIUM' | 'HIGH'
  primaryEaseOwnerId?: string
  feeStructureType?: 'SUBSCRIPTION_ONLY' | 'SUBSCRIPTION_PLUS_ADDONS' | 'ADDONS_ONLY'
  feeStructureNotes?: string
  alaCarteSelections?: Array<{
    serviceKey: string
    category: string
    notes?: string
  }>
  numberOfEmployees?: string
  primaryContact?: string
  primaryContactEmail?: string
  primaryContactPhone?: string
  licenseNumbers?: string
  statesLicensed?: string
  services?: string
  notes?: string
  onboardingCompletionPercent?: number
  updatedAt?: string
}

interface ClientContextType {
  clients: Client[]
  loading: boolean
  error: string | null
  healthScores: Record<string, number>
  updateClient: (id: string, updates: Partial<Client>) => Promise<void>
  deleteClient: (id: string) => Promise<void>
  getClient: (id: string) => Client | undefined
  refreshClients: () => Promise<void>
  refreshHealthScores: () => Promise<void>
}

const ClientContext = createContext<ClientContextType | undefined>(undefined)

// Fallback mock clients
const FALLBACK_CLIENTS: Client[] = [
  {
    id: 'fallback-1',
    name: 'Elite Mortgage Solutions',
    nmlsId: '22222',
    auditStatus: 'Overdue',
    riskScore: 4.2,
  },
  {
    id: 'fallback-2',
    name: 'Premier Lending Group',
    nmlsId: '11111',
    auditStatus: 'Pending',
    riskScore: 6.5,
  },
]

function mapDbRowToClient(row: any): Client {
  // Ensure status is properly set - prioritize status field, then is_active
  let clientStatus: 'Onboarding' | 'Active' | 'Inactive' | undefined = undefined
  if (row.status) {
    // Status field exists - use it directly (could be 'Onboarding', 'Active', or 'Inactive')
    clientStatus = row.status as 'Onboarding' | 'Active' | 'Inactive'
  } else if (row.is_active !== undefined) {
    // Fallback to is_active if status is not set
    clientStatus = row.is_active ? 'Active' : 'Inactive'
  } else {
    // Default to Active if neither is set
    clientStatus = 'Active'
  }

  return {
    id: row.id,
    name: row.company_name || row.name || 'Unknown Client',
    nmlsId: row.nmls_id || row.nmlsId || '', // Handle both snake_case and camelCase
    logo: row.logo || undefined,
    isActive: row.is_active !== undefined ? row.is_active : (row.isActive !== undefined ? row.isActive : true), // Default to active
    status: clientStatus,
    auditStatus: row.audit_status || row.auditStatus || 'Pending',
    riskScore: Number(row.risk_score || row.riskScore || 0),
    companyType: row.company_type || row.companyType || undefined,
    entityType: row.entity_type || row.entityType || undefined,
    stateOfFormation: row.state_of_formation || row.stateOfFormation || undefined,
    address: row.address || undefined,
    city: row.city || undefined,
    state: row.state || undefined,
    zipCode: row.zip_code || row.zipCode || undefined,
    phone: row.phone || undefined,
    email: row.email || undefined,
    website: row.website || undefined,
    los: row.los || undefined,
    accessProvidedToLos: row.access_provided_to_los || row.accessProvidedToLos || undefined,
    nmlsAccessProvided: row.nmls_access_provided || row.nmlsAccessProvided || undefined,
    establishedDate: row.established_date || row.establishedDate || undefined,
    engagementStart: row.engagement_start || row.engagementStart || undefined,
    tier: row.tier || undefined,
    workload: row.workload || undefined,
    primaryEaseOwnerId: row.primary_ease_owner_id || row.primaryEaseOwnerId || undefined,
    feeStructureType: row.fee_structure_type || row.feeStructureType || undefined,
    feeStructureNotes: row.fee_structure_notes || row.feeStructureNotes || undefined,
    alaCarteSelections: row.ala_carte_services
      ? row.ala_carte_services.map((s: any) => ({
          serviceKey: s.service_key,
          category: s.category,
          notes: s.notes || undefined,
        }))
      : row.client_ala_carte_services
      ? row.client_ala_carte_services.map((s: any) => ({
          serviceKey: s.service_key,
          category: s.category,
          notes: s.notes || undefined,
        }))
      : undefined,
    numberOfEmployees: row.number_of_employees || row.numberOfEmployees || undefined,
    primaryContact: row.primary_contact || row.primaryContact || undefined,
    primaryContactEmail: row.primary_contact_email || row.primaryContactEmail || undefined,
    primaryContactPhone: row.primary_contact_phone || row.primaryContactPhone || undefined,
    licenseNumbers: row.license_numbers || row.licenseNumbers || undefined,
    statesLicensed: row.states_licensed || row.statesLicensed || undefined,
    services: row.services || undefined,
    notes: row.notes || undefined,
    onboardingCompletionPercent: row.onboarding_completion_percent !== undefined
      ? Number(row.onboarding_completion_percent)
      : undefined,
    updatedAt: row.updatedAt || row.updated_at || row.last_activity_at || undefined,
  }
}

function mapClientToDbRow(client: Partial<Client>): any {
  const row: any = {}
  if (client.name !== undefined) row.name = client.name
  if (client.nmlsId !== undefined) row.nmls_id = client.nmlsId
  if (client.logo !== undefined) row.logo = client.logo
  if (client.isActive !== undefined) row.is_active = client.isActive
  if (client.auditStatus !== undefined) row.audit_status = client.auditStatus
  if (client.riskScore !== undefined) row.risk_score = client.riskScore
  if (client.companyType !== undefined) row.company_type = client.companyType
  if (client.address !== undefined) row.address = client.address
  if (client.city !== undefined) row.city = client.city
  if (client.state !== undefined) row.state = client.state
  if (client.zipCode !== undefined) row.zip_code = client.zipCode
  if (client.phone !== undefined) row.phone = client.phone
  if (client.email !== undefined) row.email = client.email
  if (client.website !== undefined) row.website = client.website
  if (client.los !== undefined) row.los = client.los
  if (client.accessProvidedToLos !== undefined) row.access_provided_to_los = client.accessProvidedToLos
  if (client.nmlsAccessProvided !== undefined) row.nmls_access_provided = client.nmlsAccessProvided
  if (client.establishedDate !== undefined) row.established_date = client.establishedDate
  if (client.engagementStart !== undefined) row.engagement_start = client.engagementStart
  if (client.tier !== undefined) row.tier = client.tier || null
  if (client.workload !== undefined) row.workload = client.workload || null
  if (client.primaryEaseOwnerId !== undefined) row.primary_ease_owner_id = client.primaryEaseOwnerId || null
  if (client.feeStructureType !== undefined) row.fee_structure_type = client.feeStructureType || null
  if (client.feeStructureNotes !== undefined) row.fee_structure_notes = client.feeStructureNotes || null
  if (client.numberOfEmployees !== undefined) row.number_of_employees = client.numberOfEmployees
  if (client.primaryContact !== undefined) row.primary_contact = client.primaryContact
  if (client.primaryContactEmail !== undefined) row.primary_contact_email = client.primaryContactEmail
  if (client.primaryContactPhone !== undefined) row.primary_contact_phone = client.primaryContactPhone
  if (client.licenseNumbers !== undefined) row.license_numbers = client.licenseNumbers
  if (client.statesLicensed !== undefined) row.states_licensed = client.statesLicensed
  if (client.services !== undefined) row.services = client.services
  if (client.notes !== undefined) row.notes = client.notes
  return row
}

export function ClientProvider({ children }: { children: ReactNode }) {
  // Initialize with empty array - always load from database
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true) // Start loading immediately
  const [error, setError] = useState<string | null>(null)
  const [healthScores, setHealthScores] = useState<Record<string, number>>({})

  const fetchHealthScores = async () => {
    try {
      const res = await fetch('/api/health-score')
      if (!res.ok) return
      const data = await res.json()
      if (data && typeof data === 'object') {
        const map: Record<string, number> = {}
        for (const [clientId, scoreData] of Object.entries(data)) {
          if (scoreData && typeof scoreData === 'object' && 'score' in (scoreData as any)) {
            map[clientId] = (scoreData as any).score
          }
        }
        setHealthScores(map)
      }
    } catch {
      // Silently fail — health scores are non-critical
    }
  }

  const loadClients = async () => {
    try {
      // Check if we're on a public route BEFORE making any API calls
      if (typeof window !== 'undefined') {
        const pathname = window.location.pathname
        const isPublicRoute = pathname === '/login' || 
                             pathname.startsWith('/login/') ||
                             pathname === '/sign-up' ||
                             pathname.startsWith('/sign-up/')
        
        if (isPublicRoute) {
          console.log('🚀 ClientContext: Skipping client load on public route:', pathname)
          setClients([])
          setLoading(false)
          setError(null)
          return
        }
      }

      console.log('🔄 ClientContext: Starting load...')
      setLoading(true)
      setError(null)

      // Use AbortController for proper timeout handling
      const controller = new AbortController()
      const timeoutId = setTimeout(() => {
        controller.abort()
      }, 8000) // 8 second timeout

      try {
        // Use Next.js route — server-side reads cognitoIdToken cookie as Bearer JWT
        let allItems: any[] = []
        let page = 1
        const pageSize = 100
        while (true) {
          const res = await fetch(`/api/clients?sort_by=name&sort_order=asc&per_page=${pageSize}&page=${page}`, {
            signal: controller.signal,
          })
          clearTimeout(timeoutId)
          if (!res.ok) {
            if (res.status === 401 || res.status === 403) {
              setClients([]); setLoading(false); setError(null); return
            }
            throw new Error(`HTTP ${res.status}`)
          }
          const raw = await res.json()
          const pageItems: any[] = Array.isArray(raw) ? raw : (raw?.items ?? [])
          allItems = allItems.concat(pageItems)
          if (pageItems.length < pageSize) break
          page++
          if (page > 50) break
        }
        const data = allItems
        console.log('✅ ClientContext: Got', data?.length || 0, 'clients from API')
        
        // Note: The API endpoint now automatically ensures all default clients exist
        // So we don't need to do it here anymore
        
        if (Array.isArray(data) && data.length > 0) {
          console.log('✅ ClientContext: Raw client data received:', data.map((c: any) => ({
            id: c.id,
            name: c.company_name || c.name,
            nmls_id: c.nmls_id,
            is_active: c.is_active,
            status: c.status
          })))
          
          const mapped = data.map(mapDbRowToClient)
          console.log('✅ ClientContext: After mapping, have', mapped.length, 'clients')
          
          // Filter out invalid clients but log them
          const validClients = mapped.filter(c => {
            if (!c) {
              console.warn('⚠️ ClientContext: Filtered out null/undefined client')
              return false
            }
            if (!c.id) {
              console.warn('⚠️ ClientContext: Filtered out client without ID:', c)
              return false
            }
            if (!(c as any).company_name && !c.name) {
              console.warn('⚠️ ClientContext: Filtered out client without name:', c.id)
              return false
            }
            return true
          })
          
          console.log('✅ ClientContext: Valid clients after filtering:', validClients.length)
          console.log('✅ ClientContext: All client names:', validClients.map(c => c.name))
          console.log('✅ ClientContext: All client IDs:', validClients.map(c => c.id))
          console.log('✅ ClientContext: Client statuses:', validClients.map(c => ({ name: (c as any).company_name || c.name, status: (c as any).status, isActive: c.isActive })))
          
          if (validClients.length > 0) {
            // Replace fallback clients with real data
            console.log(`✅ ClientContext: Setting ${validClients.length} clients in state`)
            setClients(validClients)
            setLoading(false)
            setError(null)
            // Fetch health scores in parallel (non-blocking)
            fetchHealthScores()
            return
          } else {
            console.warn('⚠️ ClientContext: All clients were filtered out during mapping')
          }
        } else {
          console.warn('⚠️ ClientContext: API returned empty array or non-array data:', data)
        }
        
        // If no clients in database, set empty array (don't use fallback)
        console.log('⚠️ ClientContext: No valid clients found in database')
        setClients([])
        setError(null) // Don't show error for empty database
        setLoading(false)
      } catch (fetchErr: any) {
        clearTimeout(timeoutId)
        if (fetchErr.name === 'AbortError') {
          // Timeout occurred - keep existing clients
          console.warn('⚠️ ClientContext: Request timeout, keeping existing clients')
          setError(null)
          setLoading(false)
          return
        }
        throw fetchErr
      }
    } catch (err: any) {
      // Always silently fail on public routes (login/sign-up pages)
      if (typeof window !== 'undefined') {
        const pathname = window.location.pathname
        const isPublicRoute = pathname === '/login' || 
                             pathname.startsWith('/login/') ||
                             pathname === '/sign-up' ||
                             pathname.startsWith('/sign-up/')
        
        if (isPublicRoute) {
          // Silently fail on public routes - don't show errors or log them
          setClients([])
          setLoading(false)
          setError(null)
          return
        }
      }
      
      // For non-public routes, only log non-SyntaxError errors
      // SyntaxError usually means we got HTML instead of JSON (redirect/error page)
      if (!(err instanceof SyntaxError)) {
        console.error('❌ ClientContext: Error loading clients:', err)
      } else {
        // SyntaxError means we tried to parse HTML as JSON - this is expected on unauthenticated requests
        console.log('🔒 ClientContext: Received non-JSON response (likely authentication required)')
      }
      
      // Don't set error state - just clear clients and stop loading
      setClients([])
      setLoading(false)
      setError(null) // Don't show error to user
    }
  }

  useEffect(() => {
    // Only load clients if user is authenticated
    // Check if we're on a public route (login, sign-up) - Safari-safe check
    if (typeof window === 'undefined') {
      setLoading(false)
      return
    }

    // Use a more robust check that works in Safari
    const checkAndLoad = () => {
      try {
        const pathname = window.location.pathname
        const isPublicRoute = pathname === '/login' || 
                             pathname.startsWith('/login/') ||
                             pathname === '/sign-up' ||
                             pathname.startsWith('/sign-up/')
        
        if (isPublicRoute) {
          console.log('🚀 ClientProvider: Skipping client load on public route:', pathname)
          setLoading(false)
          return
        }
        
        console.log('🚀 ClientProvider mounted - loading clients from database')
        loadClients()
      } catch (err: any) {
        console.error('❌ ClientContext: Error in useEffect:', err)
        setLoading(false)
        setError(null) // Don't show error on public routes
      }
    }

    // Safari: Use requestAnimationFrame to ensure window.location is available
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      checkAndLoad()
    } else {
      // Wait for DOM to be ready
      const timeout = setTimeout(checkAndLoad, 100)
      return () => clearTimeout(timeout)
    }
    
    // Safety net: Force loading to false after 10 seconds no matter what
    const safetyTimeout = setTimeout(() => {
      console.warn('⚠️ ClientContext: Safety timeout - forcing loading to false')
      setLoading(false)
    }, 10000)
    
    return () => clearTimeout(safetyTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const updateClient = async (id: string, updates: Partial<Client>) => {
    try {
      setError(null)
      const { alaCarteSelections, ...clientUpdates } = updates
      const dbRow = mapClientToDbRow(clientUpdates)
      
      // Include alaCarteSelections separately in the request body
      const requestBody: any = { ...dbRow }
      if (alaCarteSelections !== undefined) {
        requestBody.alaCarteSelections = alaCarteSelections
      }

      const response = await fetch(`/api/clients/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to update client' }))
        throw new Error(errorData.error || 'Failed to update client')
      }

      const data = await response.json()
      const updatedClient = mapDbRowToClient(data)
      setClients(prev => prev.map(client => client.id === id ? updatedClient : client))
    } catch (err: any) {
      console.error('Error updating client:', err)
      setError(err.message || 'Failed to update client')
      throw err
    }
  }

  const deleteClient = async (id: string) => {
    try {
      setError(null)
      const response = await fetch(`/api/clients/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to delete client' }))
        throw new Error(errorData.error || 'Failed to delete client')
      }

      setClients(prev => prev.filter(client => client.id !== id))
    } catch (err: any) {
      console.error('Error deleting client:', err)
      setError(err.message || 'Failed to delete client')
      throw err
    }
  }

  const getClient = (id: string) => {
    return clients.find(client => client.id === id)
  }

  // Memoize refreshClients to prevent infinite loops in useEffect dependencies
  const refreshClients = useCallback(async () => {
    await loadClients()
  }, []) // loadClients is stable, so this is safe

  const refreshHealthScores = useCallback(async () => {
    await fetchHealthScores()
  }, [])

  return (
    <ClientContext.Provider
      value={{
        clients,
        loading,
        error,
        healthScores,
        updateClient,
        deleteClient,
        getClient,
        refreshClients,
        refreshHealthScores,
      }}
    >
      {children}
    </ClientContext.Provider>
  )
}

export function useClients() {
  const context = useContext(ClientContext)
  if (context === undefined) {
    throw new Error('useClients must be used within a ClientProvider')
  }
  return context
}
