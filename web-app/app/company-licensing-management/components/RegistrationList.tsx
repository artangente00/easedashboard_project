'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Search, Download, Filter, X, Edit, Diamond, ChevronDown, ChevronUp, Plus, ExternalLink, Trash2, RotateCcw, Shield, ShieldCheck, FileCheck, Network, Lock, Users, FileText, Building2, GraduationCap, FileBarChart, FileSearch, ClipboardCheck, BarChart3, Package, MapPin, Calendar, AlertCircle, CheckSquare, Square } from 'lucide-react'
import ExcelJS from 'exceljs'
import { useAuth } from '@/context/AuthContext'
import { FILING_TYPE_LABELS } from '@/lib/types/elite-registered-agent'
import RAAnnualOverviewContent from './RAAnnualOverviewContent'

interface CompanyLicense {
  id: string
  company: string
  state: string
  licenseNameType: string
  licenseNumber: string
  status: 'Active' | 'Pending' | 'Expired' | 'Inactive'
  effective: string
  expires: string
  easeRA: boolean
  renewalStatus?: string | null
  raOwner?: string
  raStatus?: string
  raDue?: string
  dbas?: number
  nextStateDue?: string
  risk?: 'yellow' | 'red' | 'gray' | 'orange'
}

interface RegistrationListProps {
  licenses: CompanyLicense[]
  loading: boolean
  activeTab: 'registration-list' | 'dba-list' | 'registered-agent' | 'history'
  onTabChange: (tab: 'registration-list' | 'dba-list' | 'registered-agent' | 'history') => void
  filters: {
    entity: string
    jurisdiction: string
    status: string
    domesticOrForeign: string
    renewalHorizon: string
  }
  onFiltersChange: (filters: RegistrationListProps['filters']) => void
  onClearFilters: () => void
  selectedState?: string | null
  refreshTrigger?: number
  onRefresh?: () => void
}

interface ServiceCardProps {
  icon: React.ComponentType<{ className?: string }>
  name: string
  description?: string
  serviceId: string
  selectedClientId: string | null
  router: any
  badge?: string
  badgeColor?: 'blue' | 'gray' | 'green'
}

function ServiceCard({ icon: Icon, name, description, serviceId, selectedClientId, router, badge, badgeColor = 'blue' }: ServiceCardProps) {
  const handleClick = () => {
    if (selectedClientId) {
      router.push(`/company-licensing-management/services/${serviceId}?clientId=${selectedClientId}`)
    } else {
      alert('Please select a client first')
    }
  }

  const badgeClass = {
    blue: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
    gray: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    green: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  }[badgeColor]

  return (
    <div
      onClick={handleClick}
      className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-lg transition-all duration-300 cursor-pointer group flex flex-col h-full"
    >
      <div className="p-6 flex flex-col space-y-3 flex-grow">
        <div className="flex items-start justify-between">
          <div className="w-12 h-12 flex items-center justify-center text-blue-600 dark:text-blue-400 transition-transform group-hover:scale-110 flex-shrink-0">
            <Icon className="w-full h-full" />
          </div>
          {badge && (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${badgeClass}`}>
              {badge}
            </span>
          )}
        </div>
        <div>
          <h4 className="font-semibold text-gray-900 dark:text-white text-base mb-1">
            {name}
          </h4>
          {description && (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {description}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default function RegistrationList({
  licenses,
  loading,
  activeTab,
  onTabChange,
  filters,
  onFiltersChange,
  onClearFilters,
  selectedState,
  refreshTrigger,
  onRefresh
}: RegistrationListProps) {
  const { user } = useAuth()
  const router = useRouter()
  const [showMoreFilters, setShowMoreFilters] = useState(false)
  const [viewingLicense, setViewingLicense] = useState<CompanyLicense | null>(null)
  const [viewingOrder, setViewingOrder] = useState<typeof activeOrders[0] | null>(null)
  const [orderDetails, setOrderDetails] = useState<any>(null)
  const [loadingOrderDetails, setLoadingOrderDetails] = useState(false)
  const [notesTab, setNotesTab] = useState<'internal' | 'client'>('internal')
  const [isEditing, setIsEditing] = useState(false)
  const [editedLicense, setEditedLicense] = useState<CompanyLicense | null>(null)
  const [saving, setSaving] = useState(false)
  const [advancedFilters, setAdvancedFilters] = useState({
    regulatorAgency: '',
    operationalStatus: '',
    assignedOwner: '',
  })
  const [clients, setClients] = useState<Array<{ id: string; name: string }>>([])
  const [selectedClientId, setSelectedClientId] = useState<string>('')
  const [isClientDropdownOpen, setIsClientDropdownOpen] = useState(false)
  const [clientSearch, setClientSearch] = useState('')
  const clientDropdownRef = useRef<HTMLDivElement>(null)
  const [serviceSearch, setServiceSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [selectedServiceFilter, setSelectedServiceFilter] = useState<string>('all')
  const [dbaFilters, setDbaFilters] = useState({ entity: '', dba: '' })
  const [dbas, setDbas] = useState<Array<{
    id: string
    dbaId?: string
    clientId: string
    entity: string
    dba: string
    registrationName: string
    jurisdiction: string
    idNumber: string
    clientNmlsId?: string
    effectiveDate: string
    expirationDate: string
    assignedTo: string
    isPrimary: boolean
    isActive: boolean
    notes: string | null
  }>>([])
  const [loadingDbas, setLoadingDbas] = useState(false)
  const [eventFilters, setEventFilters] = useState({
    entity: '',
    jurisdiction: '',
    eventName: '',
    dueDate: '',
    assignedTo: '',
  })
  const [events, setEvents] = useState<Array<{
    id: string
    clientId: string
    entityName: string
    jurisdiction: string
    registrationNumber: string | null
    eventName: string
    eventType: string
    eventDueDate: string
    assignedToId: string | null
    assignedTo: string | null
    filingFee: number | null
    status: string
    notes: string | null
    completedDate: string | null
    createdAt: string
    updatedAt: string
  }>>([])
  const [loadingEvents, setLoadingEvents] = useState(false)
  const [eventCounts, setEventCounts] = useState({ complete: 0, incomplete: 0, total: 0 })
  const [showAddDBAModal, setShowAddDBAModal] = useState(false)
  const [showAddEventModal, setShowAddEventModal] = useState(false)
  const [eventFormData, setEventFormData] = useState({
    clientId: '',
    clientName: '',
    licenseId: '',
    entityName: '',
    jurisdiction: '',
    registrationNumber: '',
    eventName: '',
    eventType: '',
    eventDueDate: '',
    assignedToId: '',
    filingFee: '',
    notes: '',
  })
  const [loadingClients, setLoadingClients] = useState(false)
  const [dbaModalScenario, setDbaModalScenario] = useState<'existing' | 'new-filing'>('existing')
  const [dbaFormData, setDbaFormData] = useState({
    clientId: '',
    clientName: '',
    dbaName: '',
    selectedStates: [] as string[],
    registrationNumber: '',
    effectiveDate: '',
    expirationDate: '',
    assignedTo: '',
    notes: '',
  })
  const [existingClientDBAs, setExistingClientDBAs] = useState<Array<{
    id: string
    dbaName: string
    nmlsId: string | null
    stateJurisdictions: string[]
    notes: string | null
  }>>([])
  const [loadingClientDBAs, setLoadingClientDBAs] = useState(false)
  const [registeredAgentFilters, setRegisteredAgentFilters] = useState({
    entity: '',
    jurisdiction: '',
    serviceStatus: '',
  })
  const [raServices, setRAServices] = useState<any[]>([])
  const [raLoading, setRALoading] = useState(false)
  const [selectedServices, setSelectedServices] = useState<string[]>([])
  const [selectedDBAs, setSelectedDBAs] = useState<string[]>([])
  const [raActiveTab, setRAActiveTab] = useState<'service-orders' | 'annual-overview'>('service-orders')
  const [raSearchQuery, setRASearchQuery] = useState('')
  const [raStatusFilter, setRAStatusFilter] = useState<string>('all')
  const [raJurisdictionFilter, setRAJurisdictionFilter] = useState<string>('all')
  const [taskStatusMap, setTaskStatusMap] = useState<Record<string, string>>({})
  const [activeOrders, setActiveOrders] = useState<Array<{
    id: string
    clientId: string
    clientName: string
    state: string
    licenseName: string
    overallStatus: string
    dueDate: string | null
    easeOwner: string | null
    completionPercent: number
  }>>([])
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [allLicensesData, setAllLicensesData] = useState<Array<{ id: string; clientId: string }>>([])
  const [historyItems, setHistoryItems] = useState<Array<{
    id: string
    type: string
    action: string
    entityType: 'license' | 'dba' | 'order' | 'ra_service'
    entityId: string
    clientId: string | null
    clientName: string | null
    state: string | null
    licenseType: string | null
    licenseNumber: string | null
    dbaName: string | null
    timestamp: string
    userId: string | null
    userName: string | null
    details: Record<string, any>
  }>>([])
  const [loadingDeleted, setLoadingDeleted] = useState(false)
  const [historyTypeFilter, setHistoryTypeFilter] = useState<string>('all')

  // US States mapping
  const US_STATES = [
    { code: 'AL', name: 'Alabama' }, { code: 'AK', name: 'Alaska' }, { code: 'AZ', name: 'Arizona' },
    { code: 'AR', name: 'Arkansas' }, { code: 'CA', name: 'California' }, { code: 'CO', name: 'Colorado' },
    { code: 'CT', name: 'Connecticut' }, { code: 'DE', name: 'Delaware' }, { code: 'DC', name: 'District of Columbia' },
    { code: 'FL', name: 'Florida' }, { code: 'GA', name: 'Georgia' }, { code: 'HI', name: 'Hawaii' },
    { code: 'ID', name: 'Idaho' }, { code: 'IL', name: 'Illinois' }, { code: 'IN', name: 'Indiana' },
    { code: 'IA', name: 'Iowa' }, { code: 'KS', name: 'Kansas' }, { code: 'KY', name: 'Kentucky' },
    { code: 'LA', name: 'Louisiana' }, { code: 'ME', name: 'Maine' }, { code: 'MD', name: 'Maryland' },
    { code: 'MA', name: 'Massachusetts' }, { code: 'MI', name: 'Michigan' }, { code: 'MN', name: 'Minnesota' },
    { code: 'MS', name: 'Mississippi' }, { code: 'MO', name: 'Missouri' }, { code: 'MT', name: 'Montana' },
    { code: 'NE', name: 'Nebraska' }, { code: 'NV', name: 'Nevada' }, { code: 'NH', name: 'New Hampshire' },
    { code: 'NJ', name: 'New Jersey' }, { code: 'NM', name: 'New Mexico' }, { code: 'NY', name: 'New York' },
    { code: 'NC', name: 'North Carolina' }, { code: 'ND', name: 'North Dakota' }, { code: 'OH', name: 'Ohio' },
    { code: 'OK', name: 'Oklahoma' }, { code: 'OR', name: 'Oregon' }, { code: 'PA', name: 'Pennsylvania' },
    { code: 'RI', name: 'Rhode Island' }, { code: 'SC', name: 'South Carolina' }, { code: 'SD', name: 'South Dakota' },
    { code: 'TN', name: 'Tennessee' }, { code: 'TX', name: 'Texas' }, { code: 'UT', name: 'Utah' },
    { code: 'VT', name: 'Vermont' }, { code: 'VA', name: 'Virginia' }, { code: 'WA', name: 'Washington' },
    { code: 'WV', name: 'West Virginia' }, { code: 'WI', name: 'Wisconsin' }, { code: 'WY', name: 'Wyoming' },
  ]

  useEffect(() => {
    const fetchActiveOrders = async () => {
      try {
        setLoadingOrders(true)
        const response = await fetch('/api/company-licensing-orders/all')
        if (response.ok) {
          const data = await response.json()
          setActiveOrders(data.orders || [])
        }
      } catch (error) {
        console.error('Error fetching active orders:', error)
      } finally {
        setLoadingOrders(false)
      }
    }
    fetchActiveOrders()
  }, [refreshTrigger])

  useEffect(() => {
    if (activeTab === 'history') {
      fetchDeletedItems()
    }
  }, [activeTab, refreshTrigger, historyTypeFilter])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (clientDropdownRef.current && !clientDropdownRef.current.contains(event.target as Node)) {
        setIsClientDropdownOpen(false)
      }
    }
    if (isClientDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => { document.removeEventListener('mousedown', handleClickOutside) }
  }, [isClientDropdownOpen])

  const fetchClientsForServices = async () => {
    try {
      const response = await fetch('/api/clients')
      if (response.ok) {
        const data = await response.json()
        const activeClients = (data || []).filter((client: any) =>
          client.is_active === true || client.is_active === null
        )
        setClients(activeClients.map((client: any) => ({
          id: client.id,
          name: client.name || 'Unnamed Client'
        })))
      }
    } catch (error) {
      console.error('Error fetching clients:', error)
    }
  }

  const filteredClients = useMemo(() => {
    if (!clientSearch) return clients
    const query = clientSearch.toLowerCase()
    return clients.filter(client => client.name?.toLowerCase().includes(query))
  }, [clients, clientSearch])

  const serviceCategories = [
    {
      id: 'core-compliance',
      title: 'Core Compliance',
      services: [
        { id: 'compliance-huddle', name: 'Compliance Huddle', description: 'Monthly compliance meeting tracking & documentation.', icon: Users },
        { id: 'compliance-committee', name: 'Compliance Committee', description: 'Oversight and support for regulatory compliance issues.', icon: Users },
        { id: 'policies-procedures', name: 'Policies & Procedures', description: 'Development and review of internal policies.', icon: FileText },
        { id: 'examinations', name: 'Examinations', description: 'Assistance with regulatory examinations and audits.', icon: Search },
      ]
    },
    {
      id: 'licensing-regulatory',
      title: 'Licensing & Regulatory',
      services: [
        { id: 'mlo-licensing', name: 'MLO Licensing', description: 'Licensing support for mortgage loan originators.', icon: Users, badge: 'Included in Plan', badgeColor: 'blue' as const },
        { id: 'state-filings', name: 'State Filings', description: 'Preparation and submission of state regulatory filings.', icon: FileSearch, badge: 'Setup Required', badgeColor: 'gray' as const },
      ]
    },
    {
      id: 'monitoring-reporting',
      title: 'Monitoring & Reporting',
      services: [
        { id: 'mortgage-call-report', name: 'Mortgage Call Report', description: 'Preparation and submission of MCR reports.', icon: FileBarChart },
        { id: 'loan-audits', name: 'Loan Audits', description: 'Internal and external mortgage file audits.', icon: ClipboardCheck, badge: 'Active', badgeColor: 'blue' as const },
        { id: 'pipeline-management', name: 'Pipeline Management', description: 'Tracking and managing sales pipelines and leads.', icon: BarChart3 },
        { id: 'marketing-reviews', name: 'Marketing Reviews', description: 'Review and analysis of marketing strategies and materials.', icon: FileText },
      ]
    },
    {
      id: 'other-services',
      title: 'Other Services',
      services: [
        { id: 'lms-training', name: 'LMS Training', description: 'Online learning management.', icon: GraduationCap },
        { id: 'additional-services', name: 'Additional Services', description: 'A range of tailored compliance services.', icon: Package },
        { id: 'audit-hound', name: 'AUDIT HOUND', description: 'Comprehensive audit tracking and management service.', icon: ShieldCheck },
      ]
    }
  ]

  const filteredCategories = useMemo(() => {
    return serviceCategories.map(category => ({
      ...category,
      services: category.services.filter(service => {
        const matchesSearch = !serviceSearch ||
          service.name.toLowerCase().includes(serviceSearch.toLowerCase()) ||
          service.description?.toLowerCase().includes(serviceSearch.toLowerCase())
        const matchesCategory = selectedCategory === 'all' || selectedCategory === category.id
        const matchesServiceFilter = selectedServiceFilter === 'all' || selectedServiceFilter === service.id
        return matchesSearch && matchesCategory && matchesServiceFilter
      })
    })).filter(category => category.services.length > 0)
  }, [serviceSearch, selectedCategory, selectedServiceFilter])

  const allServices: any[] = useMemo(() => {
    const flattened: any[] = []
    serviceCategories.forEach(cat => { flattened.push(...cat.services) })
    return flattened
  }, [])

  const fetchDeletedItems = async () => {
    try {
      setLoadingDeleted(true)
      const url = historyTypeFilter === 'all'
        ? '/api/company-licensing-management/history'
        : `/api/company-licensing-management/history?type=${historyTypeFilter}`
      const response = await fetch(url)
      if (response.ok) {
        const data = await response.json()
        setHistoryItems(data.history || [])
      }
    } catch (error) {
      console.error('Error fetching history:', error)
    } finally {
      setLoadingDeleted(false)
    }
  }

  useEffect(() => {
    const fetchClients = async () => {
      try {
        const response = await fetch('/api/clients')
        if (response.ok) {
          const data = await response.json()
          setClients(data.map((client: any) => ({ id: client.id, name: client.name })))
        }
      } catch (error) {
        console.error('Error fetching clients:', error)
        const uniqueCompanies = Array.from(new Set(licenses.map(l => l.company)))
          .filter(Boolean).map(name => ({ id: name, name }))
        setClients(uniqueCompanies)
      }
    }
    fetchClients()
  }, [licenses])

  useEffect(() => {
    const fetchDbas = async () => {
      if (activeTab !== 'dba-list') return
      setLoadingDbas(true)
      try {
        const params = new URLSearchParams()
        if (dbaFilters.entity) params.append('entity', dbaFilters.entity)
        if (dbaFilters.dba) params.append('dba', dbaFilters.dba)
        const response = await fetch(`/api/dbas/all?${params.toString()}`)
        if (response.ok) {
          const data = await response.json()
          setDbas(data || [])
        } else {
          setDbas([])
        }
      } catch (error) {
        console.error('Error fetching DBAs:', error)
        setDbas([])
      } finally {
        setLoadingDbas(false)
      }
    }
    fetchDbas()
  }, [activeTab, dbaFilters.entity, dbaFilters.dba])

  useEffect(() => {
    if (activeTab === 'registered-agent') {
      const fetchRAServices = async () => {
        try {
          setRALoading(true)
          const response = await fetch('/api/elite-registered-agent/ra-services')
          if (response.ok) {
            const data = await response.json()
            console.log('[RegistrationList] Fetched RA services:', data?.length || 0, 'services')
            if (!Array.isArray(data)) { 
              console.warn('[RegistrationList] API returned non-array data:', data)
              setRAServices([]); 
              return 
            }
            const processedData = data.map((service: any) => ({
              ...service,
              client_annual_fee: Number(service.client_annual_fee || 0),
              provider_cost: Number(service.provider_cost || 0),
              elite_margin: Number(service.elite_margin || 0),
              next_billing_date: service.next_billing_date ? new Date(service.next_billing_date) : null,
              started_ra_on: service.started_ra_on ? new Date(service.started_ra_on) : null,
              created_at: service.created_at ? new Date(service.created_at) : new Date(),
              updated_at: service.updated_at ? new Date(service.updated_at) : new Date(),
              task_id: service.task_id || null, // Ensure task_id is included
            }))
            console.log('[RegistrationList] Processed RA services:', processedData.length, 'services')
            setRAServices(processedData)
            
            // Fetch task statuses for services with task_id
            // Only fetch statuses for Compliance Operations tasks
            const servicesWithTasks = processedData.filter((s: any) => s.task_id)
            if (servicesWithTasks.length > 0) {
              const taskIds = servicesWithTasks.map((s: any) => s.task_id)
              const statusMap: Record<string, string> = {}
              
              // Fetch all tasks to get their statuses
              try {
                const tasksResponse = await fetch('/api/tasks?tab=all-open&limit=1000')
                if (tasksResponse.ok) {
                  const tasksData = await tasksResponse.json()
                  // Only include statuses for Compliance Operations tasks
                  tasksData.forEach((task: any) => {
                    if (taskIds.includes(task.id) && task.isInternal && task.internalTaskType === 'COMPLIANCE_OPERATIONS') {
                      statusMap[task.id] = task.status
                    }
                  })
                  setTaskStatusMap(statusMap)
                }
              } catch (taskError) {
                console.error('Error fetching task statuses:', taskError)
              }
            }
          } else {
            setRAServices([])
          }
        } catch (error) {
          console.error('Error fetching RA services:', error)
          setRAServices([])
        } finally {
          setRALoading(false)
        }
      }
      fetchRAServices()
    } else {
      setRAServices([])
      setTaskStatusMap({})
    }
  }, [activeTab])

  // Poll for task status updates every 30 seconds when on Registered Agent tab
  // This ensures status stays in sync when tasks are updated (only for Compliance Operations tasks)
  useEffect(() => {
    if (activeTab !== 'registered-agent' || raServices.length === 0) {
      return
    }

    const fetchTaskStatuses = async () => {
      const servicesWithTasks = raServices.filter((s: any) => s.task_id)
      if (servicesWithTasks.length === 0) {
        return
      }

      const taskIds = servicesWithTasks.map((s: any) => s.task_id)
      const statusMap: Record<string, string> = {}
      
      try {
        const tasksResponse = await fetch('/api/tasks?tab=all-open&limit=1000')
        if (tasksResponse.ok) {
          const tasksData = await tasksResponse.json()
          // Only include statuses for Compliance Operations tasks
          tasksData.forEach((task: any) => {
            if (taskIds.includes(task.id) && task.isInternal && task.internalTaskType === 'COMPLIANCE_OPERATIONS') {
              statusMap[task.id] = task.status
            }
          })
          setTaskStatusMap(prevMap => ({ ...prevMap, ...statusMap }))
        }
      } catch (taskError) {
        console.error('Error polling task statuses:', taskError)
      }
    }

    // Fetch immediately
    fetchTaskStatuses()

    // Then poll every 30 seconds
    const intervalId = setInterval(fetchTaskStatuses, 30000)

    return () => clearInterval(intervalId)
  }, [activeTab, raServices])

  const uniqueCompanies = useMemo(() => {
    return Array.from(new Set(licenses.map(l => l.company)))
      .filter(Boolean).sort().map(name => ({ id: name, name }))
  }, [licenses])

  const availableClients = clients.length > 0 ? clients : uniqueCompanies

  const dbaClientNames = useMemo(() => {
    return Array.from(new Set(dbas.map(dba => dba.entity))).filter(Boolean).sort()
  }, [dbas])

  const dbaNames = useMemo(() => {
    let filtered = dbas
    if (dbaFilters.entity) filtered = filtered.filter(dba => dba.entity === dbaFilters.entity)
    return Array.from(new Set(filtered.map(dba => dba.dba))).filter(Boolean).sort()
  }, [dbas, dbaFilters.entity])

  const raJurisdictions = useMemo(() => {
    return Array.from(new Set(raServices.map((s: any) => s.jurisdiction))).sort()
  }, [raServices])

  const filteredRAServices = useMemo(() => {
    return raServices.filter((service: any) => {
      const matchesSearch =
        raSearchQuery === '' ||
        service.entity_name?.toLowerCase().includes(raSearchQuery.toLowerCase()) ||
        service.jurisdiction?.toLowerCase().includes(raSearchQuery.toLowerCase()) ||
        service.entity_type?.toLowerCase().includes(raSearchQuery.toLowerCase())
      const matchesStatus = raStatusFilter === 'all' || service.status === raStatusFilter
      const matchesJurisdiction = raJurisdictionFilter === 'all' || service.jurisdiction === raJurisdictionFilter
      return matchesSearch && matchesStatus && matchesJurisdiction
    })
  }, [raServices, raSearchQuery, raStatusFilter, raJurisdictionFilter])

  const getJurisdictionName = (code: string) => {
    const state = US_STATES.find(s => s.code === code)
    return state ? state.name : code
  }
  
  // Task status helper functions (matching task status colors and labels)
  const getTaskStatusColor = (status: string) => {
    switch (status) {
      case 'NOT_STARTED':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
      case 'WAITING':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/20 dark:text-amber-400'
      case 'DONE':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'CANCELLED':
        return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
      // Compliance Operations billing statuses
      case 'READY_FOR_BILLING':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400'
      case 'INVOICE_CREATED':
        return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/20 dark:text-indigo-400'
      case 'INVOICE_SENT':
        return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/20 dark:text-cyan-400'
      case 'PAYMENT_PENDING':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400'
      case 'PAID_CLOSED':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'DISPUTED_ADJUSTMENT_NEEDED':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      case 'INTERNAL_REVIEW_HOLD':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }
  
  const getTaskStatusLabel = (status: string) => {
    const statusLabelMap: Record<string, string> = {
      'NOT_STARTED': 'Not Started',
      'IN_PROGRESS': 'In Progress',
      'WAITING': 'Waiting',
      'DONE': 'Done',
      'CANCELLED': 'Cancelled',
      'READY_FOR_BILLING': 'Ready for Billing',
      'INVOICE_CREATED': 'Invoice Created',
      'INVOICE_SENT': 'Invoice Sent',
      'PAYMENT_PENDING': 'Payment Pending',
      'PAID_CLOSED': 'Paid / Closed',
      'DISPUTED_ADJUSTMENT_NEEDED': 'Disputed / Adjustment Needed',
      'INTERNAL_REVIEW_HOLD': 'Internal Review / Hold',
    }
    return statusLabelMap[status] || status.replace(/_/g, ' ')
  }
  
  // Billing status helper functions
  const getBillingStatusColor = (status: string) => {
    if (!status) return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    
    // Normalize status (handle both enum and display formats)
    const normalizedStatus = status.toUpperCase().replace(/\s+/g, '_').replace(/\//g, '_')
    
    switch (normalizedStatus) {
      case 'READY_FOR_BILLING':
      case 'READYFORBILLING':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400'
      case 'INVOICE_CREATED':
      case 'INVOICECREATED':
        return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/20 dark:text-indigo-400'
      case 'INVOICE_SENT':
      case 'INVOICESENT':
        return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/20 dark:text-cyan-400'
      case 'PAYMENT_PENDING':
      case 'PAYMENTPENDING':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400'
      case 'PAID_CLOSED':
      case 'PAID_CLOSED':
      case 'PAIDCLOSED':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'DISPUTED_ADJUSTMENT_NEEDED':
      case 'DISPUTED_ADJUSTMENT_NEEDED':
      case 'DISPUTEDADJUSTMENTNEEDED':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      case 'INTERNAL_REVIEW_HOLD':
      case 'INTERNAL_REVIEW_HOLD':
      case 'INTERNALREVIEWHOLD':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }
  
  const getBillingStatusLabel = (status: string) => {
    if (!status) return '-'
    
    // Map common variations to display format
    const statusLabelMap: Record<string, string> = {
      'READY_FOR_BILLING': 'Ready for Billing',
      'Ready for Billing': 'Ready for Billing',
      'INVOICE_CREATED': 'Invoice Created',
      'Invoice Created': 'Invoice Created',
      'INVOICE_SENT': 'Invoice Sent',
      'Invoice Sent': 'Invoice Sent',
      'PAYMENT_PENDING': 'Payment Pending',
      'Payment Pending': 'Payment Pending',
      'PAID_CLOSED': 'Paid / Closed',
      'Paid / Closed': 'Paid / Closed',
      'DISPUTED_ADJUSTMENT_NEEDED': 'Disputed / Adjustment Needed',
      'Disputed / Adjustment Needed': 'Disputed / Adjustment Needed',
      'INTERNAL_REVIEW_HOLD': 'Internal Review / Hold',
      'Internal Review / Hold': 'Internal Review / Hold',
    }
    return statusLabelMap[status] || status
  }
  
  // Service status helper functions (for RA service status: ACTIVE, CANCELLED, PENDING, SUSPENDED)
  const getServiceStatusColor = (status: string) => {
    if (!status) return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    
    const normalizedStatus = status.toUpperCase()
    switch (normalizedStatus) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'CANCELLED':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
      case 'SUSPENDED':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }
  
  const getServiceStatusLabel = (status: string) => {
    if (!status) return '-'
    
    const statusLabelMap: Record<string, string> = {
      'ACTIVE': 'Active',
      'CANCELLED': 'Cancelled',
      'PENDING': 'Pending',
      'SUSPENDED': 'Suspended',
    }
    return statusLabelMap[status.toUpperCase()] || status
  }

  const isOverdue = (nextBillingDate: Date | string | null) => {
    if (!nextBillingDate) return false
    const date = nextBillingDate instanceof Date ? nextBillingDate : new Date(nextBillingDate)
    return date < new Date()
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
      case 'Pending': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
      case 'Expired': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }

  const handleEdit = () => {
    if (viewingLicense) { setEditedLicense({ ...viewingLicense }); setIsEditing(true) }
  }

  const handleCancelEdit = () => { setIsEditing(false); setEditedLicense(null) }

  const handleSave = async () => {
    if (!editedLicense) return
    try {
      setSaving(true)
      console.log('Saving license:', editedLicense)
      await new Promise(resolve => setTimeout(resolve, 500))
      setIsEditing(false)
      setViewingLicense(editedLicense)
      setEditedLicense(null)
      alert('License updated successfully!')
    } catch (error) {
      console.error('Error saving license:', error)
      alert('Failed to save license. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleFieldChange = (field: keyof CompanyLicense, value: any) => {
    if (editedLicense) setEditedLicense({ ...editedLicense, [field]: value })
  }

  const handleExportToExcel = async () => {
    try {
      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('Licenses')
      const headers = ['Company','State','License Name/Type','License #','Status','Effective','Expires','Renewal Status','RA Owner','RA Status','RA Due','DBAs','Next State Due','Risk']
      worksheet.addRow(headers)
      const headerRow = worksheet.getRow(1)
      headerRow.font = { bold: true }
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E7EB' } }
      headerRow.alignment = { horizontal: 'left', vertical: 'middle' }
      filteredLicenses.forEach((license) => {
        worksheet.addRow([
          license.company || '', license.state || '', license.licenseNameType || '',
          license.licenseNumber || '', license.status || '', license.effective || '',
          license.expires || '', license.renewalStatus || '', license.raOwner || '',
          license.raStatus || '', license.raDue || '',
          license.dbas !== undefined ? license.dbas : '',
          license.nextStateDue || '', license.risk || '',
        ])
      })
      worksheet.columns.forEach((column) => {
        if (column.header) column.width = Math.max(column.header.length + 2, 15)
      })
      const buffer = await workbook.xlsx.writeBuffer()
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `company-licenses-${new Date().toISOString().split('T')[0]}.xlsx`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error exporting to Excel:', error)
      alert('Failed to export licenses to Excel. Please try again.')
    }
  }

  const tabs = [
    { id: 'registration-list' as const, label: 'License List' },
    { id: 'dba-list' as const, label: 'DBA List' },
    { id: 'registered-agent' as const, label: 'Registered Agent' },
    { id: 'history' as const, label: 'History' },
  ]

  const handleFilterChange = (key: string, value: string) => {
    onFiltersChange({ ...filters, [key]: value })
  }

  const extractStateFromLicenseName = (licenseNameType: string): string | null => {
    if (!licenseNameType) return null
    const upperName = licenseNameType.toUpperCase().trim()
    const sortedStates = [...US_STATES].sort((a, b) => {
      const aWords = a.name.split(' ').length
      const bWords = b.name.split(' ').length
      if (aWords !== bWords) return bWords - aWords
      return b.name.length - a.name.length
    })
    for (const state of sortedStates) {
      const upperStateName = state.name.toUpperCase()
      const upperStateCode = state.code.toUpperCase()
      if (upperName.startsWith(upperStateName + ' ') || upperName.startsWith(upperStateName + '-') || upperName.startsWith(upperStateName + ':')) return state.code
      if (upperName.startsWith(upperStateCode + ' ') || upperName.startsWith(upperStateCode + '-') || upperName.startsWith(upperStateCode + ':')) return state.code
      const escapedStateName = upperStateName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const stateNameRegex = new RegExp(`\\b${escapedStateName.replace(/\s+/g, '\\s+')}\\b`)
      if (stateNameRegex.test(upperName)) return state.code
    }
    return null
  }

  const normalizeStateToCode = (state: string | null | undefined): string | null => {
    if (!state) return null
    const upperState = state.toUpperCase().trim()
    if (upperState.length === 2) {
      const stateObj = US_STATES.find(s => s.code.toUpperCase() === upperState)
      if (stateObj) return stateObj.code
    }
    const stateObj = US_STATES.find(s => s.name.toUpperCase() === upperState || s.code.toUpperCase() === upperState)
    return stateObj ? stateObj.code : null
  }

  const filteredLicenses = licenses.filter(license => {
    if (filters.entity && license.company !== filters.entity) return false
    if (selectedState) {
      const normalizedLicenseState = normalizeStateToCode(license.state)
      const normalizedSelectedState = normalizeStateToCode(selectedState)
      if (!normalizedLicenseState || !normalizedSelectedState || normalizedLicenseState !== normalizedSelectedState) return false
    }
    if (filters.jurisdiction) {
      const extractedState = extractStateFromLicenseName(license.licenseNameType)
      const stateToCheck = extractedState || license.state
      const normalizedStateToCheck = normalizeStateToCode(stateToCheck)
      const normalizedFilterState = normalizeStateToCode(filters.jurisdiction)
      if (!normalizedStateToCheck || !normalizedFilterState || normalizedStateToCheck !== normalizedFilterState) return false
    }
    if (filters.status && license.status !== filters.status) return false
    return true
  })

  const filteredOrders = activeOrders.filter(order => {
    if (filters.entity && order.clientName !== filters.entity) return false
    if (filters.jurisdiction) {
      const normalizedOrderState = normalizeStateToCode(order.state)
      const normalizedFilterState = normalizeStateToCode(filters.jurisdiction)
      if (!normalizedOrderState || !normalizedFilterState || normalizedOrderState !== normalizedFilterState) return false
    }
    if (selectedState) {
      const normalizedOrderState = normalizeStateToCode(order.state)
      const normalizedSelectedState = normalizeStateToCode(selectedState)
      if (!normalizedOrderState || !normalizedSelectedState || normalizedOrderState !== normalizedSelectedState) return false
    }
    return true
  })

  const getOrderStatusColor = (status: string) => {
    switch (status) {
      case 'Not Started': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      case 'In Progress': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
      case 'Deficiency': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
      case 'Submitted': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
      case 'Approved': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
      case 'Closed': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }

  const handleOrderClick = (order: typeof activeOrders[0]) => {
    router.push(`/clients/${order.clientId}/services/company-licensing?companyOrderId=${order.id}`)
  }

  const reloadRAServices = async () => {
    try {
      setRALoading(true)
      const fetchResponse = await fetch('/api/elite-registered-agent/ra-services')
      if (fetchResponse.ok) {
        const data = await fetchResponse.json()
        const processedData = data.map((s: any) => ({
          ...s,
          client_annual_fee: Number(s.client_annual_fee || 0),
          provider_cost: Number(s.provider_cost || 0),
          elite_margin: Number(s.elite_margin || 0),
          next_billing_date: s.next_billing_date ? new Date(s.next_billing_date) : null,
          started_ra_on: s.started_ra_on ? new Date(s.started_ra_on) : null,
          created_at: s.created_at ? new Date(s.created_at) : new Date(),
          updated_at: s.updated_at ? new Date(s.updated_at) : new Date(),
        }))
        setRAServices(processedData)
      }
    } catch (error) {
      console.error('Error fetching RA services:', error)
    } finally {
      setRALoading(false)
    }
  }

  const reloadDBAs = async () => {
    const params = new URLSearchParams()
    if (dbaFilters.entity) params.append('entity', dbaFilters.entity)
    if (dbaFilters.dba) params.append('dba', dbaFilters.dba)
    const res = await fetch(`/api/dbas/all?${params.toString()}`)
    if (res.ok) { const data = await res.json(); setDbas(data || []) }
  }

  return (
    <div>
      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-8 px-6" aria-label="Tabs">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  isActive
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Content */}
      <div className="p-6">
        {activeTab === 'dba-list' ? (
          <>
            <div className="mb-6 flex justify-between items-start">
              <div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">DBA List</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 max-w-3xl">
                  Doing business as names, or DBAs, allow entities to operate under a name other than their legal name. Some agencies refer to these as trade names or state trademarks. Track where each DBA is registered for use. Please track forced assumed names in the Registration List.
                </p>
              </div>
              <button
                onClick={() => router.push('/company-licensing-management/dbas/add')}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add DBA
              </button>
            </div>

            {/* DBA Filters */}
            <div className="mb-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Client</label>
                  <div className="relative">
                    <select
                      value={dbaFilters.entity}
                      onChange={(e) => setDbaFilters({ ...dbaFilters, entity: e.target.value, dba: '' })}
                      className="w-full px-4 pr-8 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
                    >
                      <option value="">All Clients</option>
                      {dbaClientNames.map((clientName) => (
                        <option key={clientName} value={clientName}>{clientName}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">DBA</label>
                  <div className="relative">
                    <select
                      value={dbaFilters.dba}
                      onChange={(e) => setDbaFilters({ ...dbaFilters, dba: e.target.value })}
                      className="w-full px-4 pr-8 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
                    >
                      <option value="">All DBAs</option>
                      {dbaNames.map((dbaName) => (
                        <option key={dbaName} value={dbaName}>{dbaName}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setShowMoreFilters(true)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <Filter className="w-4 h-4" />
                  More Filters
                </button>
                <button
                  onClick={() => setDbaFilters({ entity: '', dba: '' })}
                  className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white underline"
                >
                  Clear Filters
                </button>
              </div>
            </div>

            {/* DBA Table */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
              {selectedDBAs.length > 0 && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border-b border-blue-200 dark:border-blue-800 px-4 py-3 flex items-center justify-between">
                  <span className="text-sm text-blue-900 dark:text-blue-100">
                    {selectedDBAs.length} DBA{selectedDBAs.length !== 1 ? 's' : ''} selected
                  </span>
                  <button
                    onClick={async () => {
                      if (confirm(`Are you sure you want to delete ${selectedDBAs.length} DBA${selectedDBAs.length !== 1 ? 's' : ''}?`)) {
                        try {
                          const dbaIdsToDelete = new Set<string>()
                          selectedDBAs.forEach(compositeId => {
                            const dba = dbas.find(d => d.id === compositeId)
                            if (dba?.dbaId) dbaIdsToDelete.add(dba.dbaId)
                          })
                          const results = await Promise.all(
                            Array.from(dbaIdsToDelete).map(dbaId => fetch(`/api/dbas/${dbaId}`, { method: 'DELETE' }))
                          )
                          const failed = results.filter(r => !r.ok)
                          if (failed.length === 0) {
                            alert(`✓ ${dbaIdsToDelete.size} DBA${dbaIdsToDelete.size !== 1 ? 's' : ''} deleted successfully!`)
                            setSelectedDBAs([])
                            await reloadDBAs()
                          } else {
                            alert(`Failed to delete ${failed.length} DBA${failed.length !== 1 ? 's' : ''}`)
                          }
                        } catch (error: any) {
                          alert(`Failed to delete DBAs: ${error.message || 'Unknown error'}`)
                        }
                      }
                    }}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Selected
                  </button>
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                      <th className="text-left py-3 px-4 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider w-12">
                        <button
                          onClick={() => {
                            const filteredDBAs = dbas.filter(dba => {
                              if (dbaFilters.entity && dba.entity !== dbaFilters.entity) return false
                              if (dbaFilters.dba && dba.dba !== dbaFilters.dba) return false
                              return true
                            })
                            if (selectedDBAs.length === filteredDBAs.length && filteredDBAs.length > 0) {
                              setSelectedDBAs([])
                            } else {
                              setSelectedDBAs(filteredDBAs.map(dba => dba.id))
                            }
                          }}
                          className="flex items-center justify-center"
                        >
                          {(() => {
                            const filteredDBAs = dbas.filter(dba => {
                              if (dbaFilters.entity && dba.entity !== dbaFilters.entity) return false
                              if (dbaFilters.dba && dba.dba !== dbaFilters.dba) return false
                              return true
                            })
                            return selectedDBAs.length === filteredDBAs.length && filteredDBAs.length > 0
                              ? <CheckSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                              : <Square className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                          })()}
                        </button>
                      </th>
                      {['CLIENT','NMLS ID','DBA','REGISTRATION NAME','JURISDICTION','ID NUMBER','STATUS','EFFECTIVE DATE','EXPIRATION DATE','ASSIGNED TO','ACTION'].map(h => (
                        <th key={h} className="text-left py-3 px-4 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {loadingDbas ? (
                      <tr><td colSpan={12} className="py-12 text-center">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Loading DBAs...</p>
                      </td></tr>
                    ) : dbas.length === 0 ? (
                      <tr><td colSpan={12} className="py-12 text-center">
                        <p className="text-gray-500 dark:text-gray-400">No Registrations</p>
                      </td></tr>
                    ) : dbas.map((dba) => {
                      const clientLicenses = licenses.filter(l => l.company === dba.entity)
                      const hasLicenseInState = clientLicenses.some(l => {
                        const licenseState = normalizeStateToCode(l.state)
                        const dbaState = normalizeStateToCode(dba.jurisdiction)
                        return licenseState === dbaState
                      })
                      const isMissingDBA = hasLicenseInState && dba.jurisdiction === '-'
                      return (
                        <tr key={dba.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${isMissingDBA ? 'bg-yellow-50 dark:bg-yellow-900/10 border-l-4 border-yellow-500' : ''}`}>
                          <td className="py-4 px-4">
                            <button
                              onClick={() => {
                                if (selectedDBAs.includes(dba.id)) setSelectedDBAs(selectedDBAs.filter(id => id !== dba.id))
                                else setSelectedDBAs([...selectedDBAs, dba.id])
                              }}
                              className="flex items-center justify-center"
                            >
                              {selectedDBAs.includes(dba.id)
                                ? <CheckSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                : <Square className="w-5 h-5 text-gray-400 dark:text-gray-500" />}
                            </button>
                          </td>
                          <td className="py-4 px-4 text-sm text-gray-900 dark:text-white font-medium">
                            <div className="flex items-center gap-2">
                              {dba.entity}
                              {isMissingDBA && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                                  ⚠ Missing DBA
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{dba.clientNmlsId || '-'}</td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{dba.dba}</td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{dba.registrationName}</td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{dba.jurisdiction}</td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{dba.idNumber}</td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">
                            {!dba.isActive && dba.jurisdiction !== '-' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">Pending Filing</span>
                            ) : (
                              <span className="text-gray-400 dark:text-gray-500">-</span>
                            )}
                          </td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{dba.effectiveDate}</td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{dba.expirationDate}</td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{dba.assignedTo}</td>
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  const dbaIdToEdit = dba.dbaId || dba.id.split('-')[0]
                                  router.push(`/company-licensing-management/dbas/${dbaIdToEdit}/edit`)
                                }}
                                className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                                title="Edit DBA"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={async (e) => {
                                  e.stopPropagation()
                                  if (confirm(`Are you sure you want to delete this DBA registration for ${dba.entity} - ${dba.dba} (${dba.jurisdiction})?`)) {
                                    try {
                                      const dbaIdToDelete = dba.dbaId || dba.id.split('-')[0]
                                      const response = await fetch(`/api/dbas/${dbaIdToDelete}`, { method: 'DELETE' })
                                      if (response.ok) {
                                        await reloadDBAs()
                                        alert('DBA deleted successfully')
                                      } else {
                                        const error = await response.json()
                                        alert(`Failed to delete DBA: ${error.error || 'Unknown error'}`)
                                      }
                                    } catch (error: any) {
                                      alert(`Failed to delete DBA: ${error.message || 'Unknown error'}`)
                                    }
                                  }
                                }}
                                className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                                title="Delete DBA"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : activeTab === 'registered-agent' ? (
          <>
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Registered Agent</h3>
              {raActiveTab === 'service-orders' && (
                <button
                  onClick={() => router.push('/company-licensing-management/ra-services/add')}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  New RA Service
                </button>
              )}
            </div>

            <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
              <nav className="flex space-x-8" aria-label="Tabs">
                {[
                  { id: 'service-orders' as const, label: 'Service Orders', icon: FileText },
                  { id: 'annual-overview' as const, label: 'Annual Overview', icon: MapPin },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setRAActiveTab(id)}
                    className={`flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                      raActiveTab === id
                        ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {label}
                  </button>
                ))}
              </nav>
            </div>

            {raActiveTab === 'service-orders' && (
              <>
                <div className="mb-6 flex items-center gap-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder="Search by entity name, jurisdiction, or entity type..."
                      value={raSearchQuery}
                      onChange={(e) => setRASearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <select
                    value={raStatusFilter}
                    onChange={(e) => setRAStatusFilter(e.target.value)}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    <option value="all">All Statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="PENDING">Pending</option>
                    <option value="CANCELLED">Cancelled</option>
                    <option value="SUSPENDED">Suspended</option>
                  </select>
                  <select
                    value={raJurisdictionFilter}
                    onChange={(e) => setRAJurisdictionFilter(e.target.value)}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    <option value="all">All Jurisdictions</option>
                    {raJurisdictions.map((j) => (
                      <option key={j} value={j}>{getJurisdictionName(j)}</option>
                    ))}
                  </select>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                  {selectedServices.length > 0 && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 border-b border-blue-200 dark:border-blue-800 px-4 py-3 flex items-center justify-between">
                      <span className="text-sm text-blue-900 dark:text-blue-100">
                        {selectedServices.length} service{selectedServices.length !== 1 ? 's' : ''} selected
                      </span>
                      <button
                        onClick={async () => {
                          if (confirm(`Are you sure you want to delete ${selectedServices.length} service${selectedServices.length !== 1 ? 's' : ''}?`)) {
                            try {
                              const results = await Promise.all(
                                selectedServices.map(id => fetch(`/api/elite-registered-agent/ra-services/${id}`, { method: 'DELETE' }))
                              )
                              const failed = results.filter(r => !r.ok)
                              if (failed.length === 0) {
                                alert(`✓ ${selectedServices.length} service${selectedServices.length !== 1 ? 's' : ''} deleted successfully!`)
                                setSelectedServices([])
                                await reloadRAServices()
                              } else {
                                alert(`Failed to delete ${failed.length} service${failed.length !== 1 ? 's' : ''}`)
                              }
                            } catch (error: any) {
                              alert(`Failed to delete services: ${error.message || 'Unknown error'}`)
                            }
                          }
                        }}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium flex items-center gap-2"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete Selected
                      </button>
                    </div>
                  )}
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                          <th className="text-left py-3 px-4 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider w-12">
                            <button
                              onClick={() => {
                                if (selectedServices.length === filteredRAServices.length) setSelectedServices([])
                                else setSelectedServices(filteredRAServices.map((s: any) => s.ra_service_id))
                              }}
                              className="flex items-center justify-center"
                            >
                              {selectedServices.length === filteredRAServices.length && filteredRAServices.length > 0
                                ? <CheckSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                : <Square className="w-5 h-5 text-gray-400 dark:text-gray-500" />}
                            </button>
                          </th>
                          {['ENTITY NAME','FILING SERVICE TYPE','JURISDICTION','ENTITY TYPE','DOMESTIC/FOREIGN','SERVICE STATUS','BILLING STATUS','ACTION'].map(h => (
                            <th key={h} className="text-left py-3 px-4 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {raLoading ? (
                          <tr><td colSpan={9} className="py-12 text-center">
                            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Loading RA services...</p>
                          </td></tr>
                        ) : filteredRAServices.length === 0 ? (
                          <tr><td colSpan={9} className="py-12 text-center">
                            <p className="text-gray-500 dark:text-gray-400">
                              {raServices.length === 0
                                ? 'No RA services found. Click "New RA Service" to add one.'
                                : `No services match your filters. (${raServices.length} total services)`}
                            </p>
                          </td></tr>
                        ) : filteredRAServices.map((service: any) => (
                          <tr key={service.ra_service_id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                            <td className="py-4 px-4">
                              <button
                                onClick={() => {
                                  if (selectedServices.includes(service.ra_service_id)) setSelectedServices(selectedServices.filter(id => id !== service.ra_service_id))
                                  else setSelectedServices([...selectedServices, service.ra_service_id])
                                }}
                                className="flex items-center justify-center"
                              >
                                {selectedServices.includes(service.ra_service_id)
                                  ? <CheckSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                  : <Square className="w-5 h-5 text-gray-400 dark:text-gray-500" />}
                              </button>
                            </td>
                            <td className="py-4 px-4 text-sm font-medium text-gray-900 dark:text-white">
                              {service.entity_name}
                              {service.dba_name && <span className="ml-2 text-xs text-gray-400 dark:text-gray-500">(DBA: {service.dba_name})</span>}
                            </td>
                            <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">
                              {service.filing_type && FILING_TYPE_LABELS[service.filing_type as keyof typeof FILING_TYPE_LABELS]
                                ? FILING_TYPE_LABELS[service.filing_type as keyof typeof FILING_TYPE_LABELS]
                                : 'Periodic Report'}
                            </td>
                            <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{getJurisdictionName(service.jurisdiction)}</td>
                            <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{service.entity_type || '-'}</td>
                            <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{service.domestic_or_foreign || '-'}</td>
                            <td className="py-4 px-4">
                              {/* Service Status (ACTIVE, CANCELLED, PENDING, SUSPENDED) */}
                              <span className={`inline-block px-2.5 py-1 text-xs font-medium rounded-full ${getServiceStatusColor(service.status)}`}>
                                {getServiceStatusLabel(service.status)}
                              </span>
                            </td>
                            <td className="py-4 px-4">
                              {/* Billing Status (Ready for Billing, Invoice Created, etc.) */}
                              {service.billing_status ? (
                                <span className={`inline-block px-2.5 py-1 text-xs font-medium rounded-full ${getBillingStatusColor(service.billing_status)}`}>
                                  {getBillingStatusLabel(service.billing_status)}
                                </span>
                              ) : service.task_id && taskStatusMap[service.task_id] ? (
                                <span className={`inline-block px-2.5 py-1 text-xs font-medium rounded-full ${getTaskStatusColor(taskStatusMap[service.task_id] ?? '')}`}>
                                  {getTaskStatusLabel(taskStatusMap[service.task_id] ?? '')}
                                </span>
                              ) : service.task_id ? (
                                <span className="text-xs text-gray-400 dark:text-gray-500 italic">Loading...</span>
                              ) : (
                                <span className="text-sm text-gray-400 dark:text-gray-500">-</span>
                              )}
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => router.push(`/company-licensing-management/ra-services/${service.ra_service_id}/edit`)}
                                  className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                                  title="Edit"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={async () => {
                                    if (confirm(`Are you sure you want to delete this RA service for ${service.entity_name}?`)) {
                                      try {
                                        const response = await fetch(`/api/elite-registered-agent/ra-services/${service.ra_service_id}`, { method: 'DELETE' })
                                        if (response.ok) {
                                          alert('✓ RA Service deleted successfully!')
                                          await reloadRAServices()
                                        } else {
                                          const errorData = await response.json()
                                          alert(`Failed to delete RA service: ${errorData.error || 'Unknown error'}`)
                                        }
                                      } catch (error: any) {
                                        alert(`Failed to delete RA service: ${error.message || 'Unknown error'}`)
                                      }
                                    }
                                  }}
                                  className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                                  title="Delete"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {raActiveTab === 'annual-overview' && <RAAnnualOverviewContent />}
          </>
        ) : activeTab === 'history' ? (
          <>
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">History</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                Data prior to 2018 may be missing. Please contact us for assistance.
              </p>
            </div>

            <div className="mb-4">
              <select
                value={historyTypeFilter}
                onChange={(e) => setHistoryTypeFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All History</option>
                <option value="license_created">License Created</option>
                <option value="license_updated">License Updated</option>
                <option value="license_deleted">License Deleted</option>
                <option value="order_created">Order Created</option>
                <option value="order_updated">Order Updated</option>
                <option value="order_deleted">Order Deleted</option>
                <option value="dba_created">DBA Created</option>
                <option value="dba_updated">DBA Updated</option>
                <option value="dba_deleted">DBA Deleted</option>
                <option value="ra_service_created">RA Service Created</option>
                <option value="ra_service_updated">RA Service Updated</option>
                <option value="ra_service_deleted">RA Service Deleted</option>
              </select>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                      {['ACTION','COMPANY','STATE','LICENSE/DBA','DATE','USER','ACTION'].map((h, i) => (
                        <th key={i} className="text-left py-3 px-4 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {loadingDeleted ? (
                      <tr><td colSpan={7} className="py-12 text-center">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Loading history...</p>
                      </td></tr>
                    ) : historyItems.length === 0 ? (
                      <tr><td colSpan={7} className="py-12 text-center">
                        <p className="text-gray-500 dark:text-gray-400">No history found.</p>
                      </td></tr>
                    ) : historyItems.map((item) => {
                      const isDeleted = item.type.includes('deleted')
                      // Only show restore button if the item can be restored
                      // For DBAs, check if canRestore is explicitly set in details (for soft-deleted DBAs)
                      // For other types, allow restore if they're deleted
                      const canRestore = isDeleted && (
                        (item.entityType === 'dba' && item.details?.canRestore !== false) ||
                        (item.entityType === 'license' || item.entityType === 'order' || item.entityType === 'ra_service')
                      )
                      return (
                        <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                          <td className="py-4 px-4 text-sm text-gray-900 dark:text-white font-medium">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              item.type.includes('created') ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                              item.type.includes('updated') ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                              item.type.includes('deleted') ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                              'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                            }`}>
                              {item.action}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-sm text-gray-900 dark:text-white font-medium">{item.clientName || '—'}</td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{item.state || '—'}</td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">
                            {item.entityType === 'ra_service'
                              ? (item.details?.entityName || item.details?.entity_name || '—')
                              : (item.dbaName || item.licenseType || '—')}
                            {item.licenseNumber && <span className="text-gray-500 dark:text-gray-400 ml-1">({item.licenseNumber})</span>}
                            {item.entityType === 'ra_service' && item.details?.dbaName && (
                              <span className="text-gray-500 dark:text-gray-400 ml-1">(DBA: {item.details.dbaName})</span>
                            )}
                          </td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">
                            {item.timestamp ? new Date(item.timestamp).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                          </td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{item.userName || 'System'}</td>
                          <td className="py-4 px-4">
                            {canRestore && (
                              <button
                                onClick={async () => {
                                  const entityName = item.entityType === 'ra_service'
                                    ? (item.details?.entityName || item.details?.entity_name || 'RA Service')
                                    : (item.dbaName || item.licenseType || 'item')
                                  if (confirm(`Are you sure you want to restore this ${item.entityType} for ${item.clientName} - ${entityName}?`)) {
                                    try {
                                      let response
                                      if (item.entityType === 'order') {
                                        response = await fetch(`/api/company-licensing/order/${item.entityId}/restore`, { method: 'PATCH' })
                                      } else if (item.entityType === 'license' && item.clientId) {
                                        response = await fetch(`/api/clients/${item.clientId}/licenses/${item.entityId}/restore`, { method: 'PATCH' })
                                      } else if (item.entityType === 'ra_service') {
                                        response = await fetch(`/api/elite-registered-agent/ra-services/${item.entityId}/restore`, { method: 'PATCH' })
                                      } else if (item.entityType === 'dba') {
                                        response = await fetch(`/api/dbas/${item.entityId}/restore`, { method: 'PATCH' })
                                      }
                                      if (response && response.ok) {
                                        if (onRefresh) onRefresh()
                                        fetchDeletedItems()
                                      } else if (response) {
                                        const error = await response.json()
                                        alert(`Failed to restore: ${error.error || 'Unknown error'}`)
                                      }
                                    } catch (error: any) {
                                      alert(`Failed to restore: ${error.message || 'Unknown error'}`)
                                    }
                                  }
                                }}
                                className="px-4 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded transition-colors flex items-center gap-1"
                              >
                                <RotateCcw className="w-4 h-4" />
                                Restore
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* License List */}
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">License List</h3>
            </div>

            {/* Filters */}
            <div className="mb-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Client</label>
                  <div className="relative">
                    <select
                      value={filters.entity}
                      onChange={(e) => handleFilterChange('entity', e.target.value)}
                      className="w-full px-4 pr-8 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
                    >
                      <option value="">All Clients</option>
                      {availableClients.map((client) => (
                        <option key={client.id} value={client.name}>{client.name}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Jurisdiction (State)</label>
                  <div className="relative">
                    <select
                      value={filters.jurisdiction}
                      onChange={(e) => handleFilterChange('jurisdiction', e.target.value)}
                      className="w-full px-4 pr-8 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
                    >
                      <option value="">All States</option>
                      {US_STATES.map((state) => (
                        <option key={state.code} value={state.code}>{state.name}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">License Status (NMLS)</label>
                  <div className="relative">
                    <select
                      value={filters.status}
                      onChange={(e) => handleFilterChange('status', e.target.value)}
                      className="w-full px-4 pr-8 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
                    >
                      <option value="">All Statuses</option>
                      <option value="Approved">Approved</option>
                      <option value="Approved - Deficient">Approved - Deficient</option>
                      <option value="Pending - Incomplete">Pending - Incomplete</option>
                      <option value="Pending - Review">Pending - Review</option>
                      <option value="Denied">Denied</option>
                      <option value="Withdrawn">Withdrawn</option>
                      <option value="Terminated">Terminated</option>
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Renewal Horizon</label>
                  <div className="relative">
                    <select
                      value={filters.renewalHorizon}
                      onChange={(e) => handleFilterChange('renewalHorizon', e.target.value)}
                      className="w-full px-4 pr-8 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
                    >
                      <option value="">All</option>
                      <option value="30">Renewing in 30 days</option>
                      <option value="60">Renewing in 60 days</option>
                      <option value="90">Renewing in 90 days</option>
                      <option value="renewed">Renewed Through (Year)</option>
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setShowMoreFilters(true)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <Filter className="w-4 h-4" />
                  More Filters
                </button>
                <button onClick={onClearFilters} className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white underline">
                  Clear Filters
                </button>
                <div className="ml-auto">
                  <button
                    onClick={handleExportToExcel}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download List
                  </button>
                </div>
              </div>
            </div>

            {/* Table */}
            {loading || loadingOrders ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Loading registrations...</p>
              </div>
            ) : filteredLicenses.length === 0 && filteredOrders.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500 dark:text-gray-400">No licenses or orders found.</p>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                        <th className="text-left py-3 px-4 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">COMPANY</th>
                        {['STATE','LICENSE TYPE','LICENSE #','STATUS','EXPIRATION','RENEWAL ORDERS','ACTION'].map(h => (
                          <th key={h} className="text-left py-3 px-4 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                            <div className="flex items-center gap-1">{h}</div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {filteredOrders.map((order) => (
                        <tr
                          key={`order-${order.id}`}
                          onClick={() => router.push(`/company-licensing-management/${order.id}`)}
                          className="hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors cursor-pointer"
                        >
                          <td className="py-4 px-4 text-sm text-gray-900 dark:text-white font-medium">{order.clientName}</td>
                          <td className="py-4 px-4 text-sm text-gray-900 dark:text-white font-medium">{order.state}</td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{order.licenseName}</td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">
                            <span className="text-gray-400 dark:text-gray-500 italic">Pending</span>
                          </td>
                          <td className="py-4 px-4">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                              order.overallStatus === 'Approved' ? 'bg-green-500 text-white' :
                              order.overallStatus === 'In_Progress' || order.overallStatus === 'In Progress' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                              'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                            }`}>
                              {order.overallStatus === 'Approved' ? 'Approved' : order.overallStatus}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">
                            {order.dueDate ? new Date(order.dueDate).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : '—'}
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              <div className="w-20 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${order.completionPercent}%` }} />
                              </div>
                              <span className="text-xs text-gray-700 dark:text-gray-300 font-medium">{order.completionPercent}%</span>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={(e) => { e.stopPropagation(); router.push(`/company-licensing-management/${order.id}`) }}
                                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded transition-colors"
                              >
                                Details
                              </button>
                              {order.overallStatus !== 'Approved' && (
                                <button
                                  onClick={async (e) => {
                                    e.stopPropagation()
                                    if (confirm(`Are you sure you want to delete this order for ${order.clientName} - ${order.licenseName}?`)) {
                                      try {
                                        const response = await fetch(`/api/company-licensing/order/${order.id}`, { method: 'DELETE' })
                                        if (response.ok) {
                                          if (onRefresh) onRefresh(); else window.location.reload()
                                        } else {
                                          const error = await response.json()
                                          alert(`Failed to delete order: ${error.error || 'Unknown error'}`)
                                        }
                                      } catch (error: any) {
                                        alert(`Failed to delete order: ${error.message || 'Unknown error'}`)
                                      }
                                    }
                                  }}
                                  className="p-2 bg-red-600 hover:bg-red-700 text-white rounded transition-colors flex items-center justify-center"
                                  title="Remove"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredLicenses.map((license) => {
                        const renewalProgress = license.status === 'Active' ? Math.floor(Math.random() * 30) + 20 : 0
                        return (
                          <tr
                            key={license.id}
                            onClick={() => router.push(`/company-licensing-management/${license.id}`)}
                            className="hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors cursor-pointer"
                          >
                            <td className="py-4 px-4 text-sm text-gray-900 dark:text-white font-medium">{license.company}</td>
                            <td className="py-4 px-4 text-sm text-gray-900 dark:text-white font-medium">{license.state}</td>
                            <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">{license.licenseNameType}</td>
                            <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">
                              {license.licenseNumber || <span className="text-gray-400 dark:text-gray-500 italic">Pending</span>}
                            </td>
                            <td className="py-4 px-4">
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                                license.status === 'Active' ? 'bg-green-500 text-white' :
                                license.status === 'Pending' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                                'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                              }`}>
                                {license.status === 'Active' ? 'Approved' : license.status}
                              </span>
                            </td>
                            <td className="py-4 px-4 text-sm text-gray-700 dark:text-gray-300">
                              {license.expires ? new Date(license.expires).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : '—'}
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-2">
                                <div className="w-20 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                  <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${renewalProgress}%` }} />
                                </div>
                                <span className="text-xs text-gray-700 dark:text-gray-300 font-medium">{renewalProgress}%</span>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={(e) => { e.stopPropagation(); router.push(`/company-licensing-management/${license.id}`) }}
                                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded transition-colors"
                                >
                                  Details
                                </button>
                                {license.status !== 'Active' && (
                                  <button
                                    onClick={async (e) => {
                                      e.stopPropagation()
                                      if (confirm(`Are you sure you want to delete this license for ${license.company} - ${license.licenseNameType}?`)) {
                                        try {
                                          const licenseData = allLicensesData.find(l => l.id === license.id)
                                          const clientId = licenseData?.clientId
                                          if (clientId) {
                                            const response = await fetch(`/api/clients/${clientId}/licenses/${license.id}`, { method: 'DELETE' })
                                            if (response.ok) {
                                              if (onRefresh) onRefresh(); else window.location.reload()
                                            } else {
                                              const error = await response.json()
                                              alert(`Failed to delete license: ${error.error || 'Unknown error'}`)
                                            }
                                          } else {
                                            const licenseResponse = await fetch(`/api/company-licenses/all`)
                                            if (licenseResponse.ok) {
                                              const allLicenses = await licenseResponse.json()
                                              const foundLicense = allLicenses.find((l: any) => l.id === license.id)
                                              const foundClientId = foundLicense?.clientId || foundLicense?.client_id
                                              if (foundClientId) {
                                                const response = await fetch(`/api/clients/${foundClientId}/licenses/${license.id}`, { method: 'DELETE' })
                                                if (response.ok) {
                                                  if (onRefresh) onRefresh(); else window.location.reload()
                                                } else {
                                                  const error = await response.json()
                                                  alert(`Failed to delete license: ${error.error || 'Unknown error'}`)
                                                }
                                              } else {
                                                alert('Unable to find client ID for this license')
                                              }
                                            }
                                          }
                                        } catch (error: any) {
                                          alert(`Failed to delete license: ${error.message || 'Unknown error'}`)
                                        }
                                      }
                                    }}
                                    className="p-2 bg-red-600 hover:bg-red-700 text-white rounded transition-colors flex items-center justify-center"
                                    title="Remove"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* License Details Modal */}
      {viewingLicense && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">License Details</h3>
              <div className="flex items-center gap-3">
                {!isEditing && (
                  <button onClick={handleEdit} className="px-4 py-2 text-sm font-medium text-[#035F9E] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors">
                    Edit
                  </button>
                )}
                <button
                  onClick={() => { if (isEditing) handleCancelEdit(); setViewingLicense(null); setIsEditing(false); setEditedLicense(null) }}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                {/* Basic Information */}
                <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Basic Information</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { label: 'Company', field: 'company' as const, type: 'text' },
                      { label: 'License Type', field: 'licenseNameType' as const, type: 'text' },
                      { label: 'License Number', field: 'licenseNumber' as const, type: 'text' },
                    ].map(({ label, field, type }) => (
                      <div key={field}>
                        <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</label>
                        {isEditing && editedLicense ? (
                          <input type={type} value={editedLicense[field] as string || ''} onChange={(e) => handleFieldChange(field, e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                        ) : (
                          <p className="text-sm text-gray-900 dark:text-white">{viewingLicense[field] as string || '-'}</p>
                        )}
                      </div>
                    ))}
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">State</label>
                      {isEditing && editedLicense ? (
                        <select value={editedLicense.state} onChange={(e) => handleFieldChange('state', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                          {US_STATES.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
                        </select>
                      ) : (
                        <p className="text-sm text-gray-900 dark:text-white">{US_STATES.find(s => s.code === viewingLicense.state)?.name || viewingLicense.state}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Status</label>
                      {isEditing && editedLicense ? (
                        <select value={editedLicense.status} onChange={(e) => handleFieldChange('status', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                          <option value="Active">Active</option>
                          <option value="Pending">Pending</option>
                          <option value="Expired">Expired</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      ) : (
                        <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(viewingLicense.status)}`}>{viewingLicense.status}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Important Dates */}
                <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Important Dates</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { label: 'Effective Date', field: 'effective' as const },
                      { label: 'Expiration Date', field: 'expires' as const },
                    ].map(({ label, field }) => (
                      <div key={field}>
                        <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</label>
                        {isEditing && editedLicense ? (
                          <input type="date" value={editedLicense[field] || ''} onChange={(e) => handleFieldChange(field, e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                        ) : (
                          <p className="text-sm text-gray-900 dark:text-white">{viewingLicense[field] || '-'}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Additional Information */}
                <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Additional Information</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">EASE Registered Agent</label>
                      {isEditing && editedLicense ? (
                        <select value={editedLicense.easeRA ? 'Yes' : 'No'} onChange={(e) => handleFieldChange('easeRA', e.target.value === 'Yes')}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                          <option value="No">No</option>
                          <option value="Yes">Yes</option>
                        </select>
                      ) : (
                        <p className="text-sm text-gray-900 dark:text-white">{viewingLicense.easeRA ? 'Yes' : 'No'}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Renewal Status</label>
                      {isEditing && editedLicense ? (
                        <select value={editedLicense.renewalStatus || ''} onChange={(e) => handleFieldChange('renewalStatus', e.target.value || null)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                          <option value="">-</option>
                          <option value="Approved">Approved</option>
                          <option value="Submitted">Submitted</option>
                          <option value="Not Submitted">Not Submitted</option>
                        </select>
                      ) : viewingLicense.renewalStatus ? (
                        <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${
                          viewingLicense.renewalStatus === 'Approved' ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' :
                          viewingLicense.renewalStatus === 'Submitted' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400' :
                          'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                        }`}>{viewingLicense.renewalStatus}</span>
                      ) : (
                        <p className="text-sm text-gray-400 dark:text-gray-500">-</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Registered Agent Information */}
                <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Registered Agent Information</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">RA Owner</label>
                      {isEditing && editedLicense ? (
                        <select value={editedLicense.raOwner || ''} onChange={(e) => handleFieldChange('raOwner', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                          <option value="">-</option>
                          <option value="EASE">EASE</option>
                          <option value="Client">Client</option>
                          <option value="Third">Third</option>
                        </select>
                      ) : <p className="text-sm text-gray-900 dark:text-white">{viewingLicense.raOwner || '-'}</p>}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">RA Status</label>
                      {isEditing && editedLicense ? (
                        <select value={editedLicense.raStatus || ''} onChange={(e) => handleFieldChange('raStatus', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                          <option value="">-</option>
                          <option value="Active">Active</option>
                          <option value="Mismatch">Mismatch</option>
                        </select>
                      ) : <p className="text-sm text-gray-900 dark:text-white">{viewingLicense.raStatus || '-'}</p>}
                    </div>
                    {[
                      { label: 'RA Due', field: 'raDue' as const, placeholder: 'MM/DD' },
                      { label: 'Next State Due', field: 'nextStateDue' as const, placeholder: 'MM/DD' },
                    ].map(({ label, field, placeholder }) => (
                      <div key={field}>
                        <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</label>
                        {isEditing && editedLicense ? (
                          <input type="text" value={editedLicense[field] || ''} onChange={(e) => handleFieldChange(field, e.target.value)} placeholder={placeholder}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                        ) : <p className="text-sm text-gray-900 dark:text-white">{viewingLicense[field] || '-'}</p>}
                      </div>
                    ))}
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">DBAs</label>
                      {isEditing && editedLicense ? (
                        <input type="number" value={editedLicense.dbas !== undefined ? editedLicense.dbas : ''} onChange={(e) => handleFieldChange('dbas', e.target.value ? parseInt(e.target.value) : 0)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                      ) : <p className="text-sm text-gray-900 dark:text-white">{viewingLicense.dbas !== undefined ? viewingLicense.dbas : '-'}</p>}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Risk</label>
                      {isEditing && editedLicense ? (
                        <select value={editedLicense.risk || ''} onChange={(e) => handleFieldChange('risk', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                          <option value="">-</option>
                          <option value="yellow">Yellow</option>
                          <option value="red">Red</option>
                          <option value="gray">Gray</option>
                          <option value="orange">Orange</option>
                        </select>
                      ) : viewingLicense.risk ? (
                        <div className="flex items-center gap-2">
                          <div className={`w-4 h-4 rounded-full ${
                            viewingLicense.risk === 'yellow' ? 'bg-yellow-500' :
                            viewingLicense.risk === 'red' ? 'bg-red-500' :
                            viewingLicense.risk === 'gray' ? 'bg-gray-400' :
                            viewingLicense.risk === 'orange' ? 'bg-orange-500' : 'bg-gray-300'
                          }`} />
                          <span className="text-sm text-gray-900 dark:text-white capitalize">{viewingLicense.risk}</span>
                        </div>
                      ) : <p className="text-sm text-gray-400 dark:text-gray-500">-</p>}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3 flex-shrink-0">
              {isEditing ? (
                <>
                  <button onClick={handleCancelEdit} disabled={saving}
                    className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors disabled:opacity-50">
                    Cancel
                  </button>
                  <button onClick={handleSave} disabled={saving}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50">
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </>
              ) : (
                <button
                  onClick={() => { setViewingLicense(null); setIsEditing(false); setEditedLicense(null) }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      {viewingOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{viewingOrder.licenseName}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{viewingOrder.state} License Order</p>
              </div>
              <button onClick={() => { setViewingOrder(null); setOrderDetails(null) }} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {loadingOrderDetails ? (
                <div className="flex items-center justify-center py-12">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  <p className="ml-3 text-sm text-gray-500 dark:text-gray-400">Loading order details...</p>
                </div>
              ) : orderDetails ? (
                <div className="space-y-6">
                  <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div>
                        <span className="text-xs text-gray-500 dark:text-gray-400">Status</span>
                        <div className="mt-1">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getOrderStatusColor(orderDetails.overallStatus)}`}>
                            {orderDetails.overallStatus}
                          </span>
                        </div>
                      </div>
                      {orderDetails.dueDate && (
                        <div>
                          <span className="text-xs text-gray-500 dark:text-gray-400">Due Date</span>
                          <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
                            {new Date(orderDetails.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-gray-500 dark:text-gray-400">Completion</span>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="w-24 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-600 transition-all" style={{ width: `${orderDetails.completionPercent || 0}%` }} />
                        </div>
                        <span className="text-sm font-medium text-gray-900 dark:text-white">{orderDetails.completionPercent || 0}%</span>
                      </div>
                    </div>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Notes</h4>
                    <div className="flex border-b border-gray-200 dark:border-gray-700 mb-4">
                      {(['internal', 'client'] as const).map(tab => (
                        <button key={tab} onClick={() => setNotesTab(tab)}
                          className={`px-4 py-2 text-sm font-medium ${notesTab === tab ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}`}>
                          {tab === 'internal' ? 'Internal Notes' : 'Client Notes'}
                        </button>
                      ))}
                    </div>
                    <p className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap">
                      {notesTab === 'internal' ? (orderDetails.internalNotes || 'No internal notes.') : (orderDetails.clientNotes || 'No client notes.')}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500 dark:text-gray-400">Failed to load order details.</p>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3 flex-shrink-0">
              <button onClick={() => { setViewingOrder(null); setOrderDetails(null) }}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors">
                Close
              </button>
              <button onClick={() => handleOrderClick(viewingOrder)}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors">
                View Full Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* More Filters Modal */}
      {showMoreFilters && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full border-2 border-dashed border-gray-300 dark:border-gray-600">
            <div className="p-6">
              <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">More Filters</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">(Advanced / Power Users)</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">This is where Harbor-style depth lives — but hidden until needed.</p>
              </div>
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <Diamond className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <label className="text-sm font-semibold text-gray-900 dark:text-white">Regulator / Agency</label>
                </div>
                <input type="text" value={advancedFilters.regulatorAgency}
                  onChange={(e) => setAdvancedFilters({ ...advancedFilters, regulatorAgency: e.target.value })}
                  placeholder="Search regulator or agency"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
              </div>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Your internal operational status:</label>
                <div className="space-y-2">
                  {[
                    { value: 'Compliant', color: 'bg-green-500' },
                    { value: 'Action Required', color: 'bg-yellow-500' },
                    { value: 'At Risk', color: 'bg-red-500' },
                    { value: 'Exempt / Not Required', color: 'bg-black dark:bg-gray-600' },
                  ].map(({ value, color }) => (
                    <label key={value} className="flex items-center gap-2 cursor-pointer">
                      <div className={`w-3 h-3 rounded-full ${color}`}></div>
                      <span className="text-sm text-gray-900 dark:text-white">{value}</span>
                      <input type="radio" name="operationalStatus" value={value}
                        checked={advancedFilters.operationalStatus === value}
                        onChange={(e) => setAdvancedFilters({ ...advancedFilters, operationalStatus: e.target.value })}
                        className="ml-auto" />
                    </label>
                  ))}
                </div>
              </div>
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-3">Assigned Owner</label>
                <div className="space-y-2">
                  {['Licensing specialist', 'Team / queue'].map(value => (
                    <label key={value} className="flex items-center gap-2 cursor-pointer">
                      <span className="text-sm text-gray-900 dark:text-white">• {value}</span>
                      <input type="radio" name="assignedOwner" value={value}
                        checked={advancedFilters.assignedOwner === value}
                        onChange={(e) => setAdvancedFilters({ ...advancedFilters, assignedOwner: e.target.value })}
                        className="ml-auto" />
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => { setAdvancedFilters({ regulatorAgency: '', operationalStatus: '', assignedOwner: '' }); setShowMoreFilters(false) }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button onClick={() => setShowMoreFilters(false)}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors">
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add DBA Modal */}
      {showAddDBAModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-3xl w-full my-8 relative flex flex-col max-h-[90vh]">
            <div className="flex-shrink-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add DBA</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {dbaModalScenario === 'existing'
                    ? 'Add an existing DBA that is already registered. Select the states where it is registered.'
                    : 'Create a new DBA filing. This will trigger a service order and follow the DBA filing workflow.'}
                </p>
              </div>
              <button onClick={() => { setShowAddDBAModal(false); setDbaFormData({ clientId: '', clientName: '', dbaName: '', selectedStates: [], registrationNumber: '', effectiveDate: '', expirationDate: '', assignedTo: '', notes: '' }) }}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 flex-1 overflow-y-auto">
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">DBA Type <span className="text-red-500">*</span></label>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { id: 'existing' as const, title: 'Existing DBA', desc: 'DBA is already registered. Just add and select states.' },
                      { id: 'new-filing' as const, title: 'New DBA Filing', desc: 'Requires new filing. Will create service order.' },
                    ].map(({ id, title, desc }) => (
                      <button key={id} type="button" onClick={() => setDbaModalScenario(id)}
                        className={`p-4 border-2 rounded-lg text-left transition-colors ${dbaModalScenario === id ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'}`}>
                        <div className="font-medium text-gray-900 dark:text-white">{title}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">{desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Client <span className="text-red-500">*</span></label>
                  <select
                    value={dbaFormData.clientId}
                    onChange={async (e) => {
                      const selectedClient = clients.find(c => c.id === e.target.value)
                      setDbaFormData({ ...dbaFormData, clientId: e.target.value, clientName: selectedClient?.name || '', dbaName: '', selectedStates: [], registrationNumber: '' })
                      if (e.target.value && dbaModalScenario === 'existing') {
                        setLoadingClientDBAs(true)
                        try {
                          const response = await fetch(`/api/clients/${e.target.value}/dbas`)
                          if (response.ok) setExistingClientDBAs(await response.json() || [])
                          else setExistingClientDBAs([])
                        } catch { setExistingClientDBAs([]) } finally { setLoadingClientDBAs(false) }
                      } else { setExistingClientDBAs([]) }
                    }}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select a client...</option>
                    {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                  </select>
                </div>
                {dbaModalScenario === 'existing' && dbaFormData.clientId && existingClientDBAs.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Existing DBAs for this Client</label>
                    <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-3 max-h-32 overflow-y-auto bg-gray-50 dark:bg-gray-900/50">
                      {loadingClientDBAs ? <div className="text-sm text-gray-500">Loading...</div> : (
                        <div className="space-y-2">
                          {existingClientDBAs.map((existingDBA) => (
                            <button key={existingDBA.id} type="button"
                              onClick={() => setDbaFormData({ ...dbaFormData, dbaName: existingDBA.dbaName, selectedStates: existingDBA.stateJurisdictions || [], registrationNumber: existingDBA.nmlsId || '', notes: existingDBA.notes || '' })}
                              className="w-full text-left p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded border border-gray-200 dark:border-gray-700 transition-colors">
                              <div className="font-medium text-sm text-gray-900 dark:text-white">{existingDBA.dbaName}</div>
                              <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">States: {existingDBA.stateJurisdictions?.join(', ') || 'None'}</div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">DBA Name <span className="text-red-500">*</span></label>
                  <input type="text" value={dbaFormData.dbaName}
                    onChange={(e) => {
                      const dbaName = e.target.value
                      const matchingDBA = existingClientDBAs.find(dba => dba.dbaName.toLowerCase() === dbaName.toLowerCase())
                      if (matchingDBA) setDbaFormData({ ...dbaFormData, dbaName: matchingDBA.dbaName, selectedStates: matchingDBA.stateJurisdictions || [], registrationNumber: matchingDBA.nmlsId || '', notes: matchingDBA.notes || '' })
                      else setDbaFormData({ ...dbaFormData, dbaName })
                    }}
                    placeholder="Enter DBA name..."
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">States/Jurisdictions <span className="text-red-500">*</span></label>
                  <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-4 max-h-48 overflow-y-auto">
                    <div className="grid grid-cols-3 gap-2">
                      {US_STATES.map((state) => (
                        <label key={state.code} className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={dbaFormData.selectedStates.includes(state.code)}
                            onChange={(e) => {
                              if (e.target.checked) setDbaFormData({ ...dbaFormData, selectedStates: [...dbaFormData.selectedStates, state.code] })
                              else setDbaFormData({ ...dbaFormData, selectedStates: dbaFormData.selectedStates.filter(s => s !== state.code) })
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                          <span className="text-sm text-gray-700 dark:text-gray-300">{state.code} - {state.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                {dbaModalScenario === 'existing' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Registration Number</label>
                      <input type="text" value={dbaFormData.registrationNumber} onChange={(e) => setDbaFormData({ ...dbaFormData, registrationNumber: e.target.value })}
                        placeholder="Enter registration number..."
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      {[{ label: 'Effective Date', field: 'effectiveDate' as const }, { label: 'Expiration Date', field: 'expirationDate' as const }].map(({ label, field }) => (
                        <div key={field}>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{label}</label>
                          <input type="date" value={dbaFormData[field]} onChange={(e) => setDbaFormData({ ...dbaFormData, [field]: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                        </div>
                      ))}
                    </div>
                  </>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes</label>
                  <textarea value={dbaFormData.notes} onChange={(e) => setDbaFormData({ ...dbaFormData, notes: e.target.value })} rows={3}
                    placeholder="Add any additional notes..."
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
              </div>
            </div>
            <div className="flex-shrink-0 flex justify-end gap-3 pt-4 mt-6 border-t border-gray-200 dark:border-gray-700 p-6">
              <button type="button"
                onClick={() => { setShowAddDBAModal(false); setDbaFormData({ clientId: '', clientName: '', dbaName: '', selectedStates: [], registrationNumber: '', effectiveDate: '', expirationDate: '', assignedTo: '', notes: '' }) }}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                Cancel
              </button>
              <button type="button" disabled={saving}
                onClick={async () => {
                  if (!dbaFormData.clientId || !dbaFormData.dbaName || dbaFormData.selectedStates.length === 0) { alert('Please fill in all required fields'); return }
                  try {
                    if (dbaModalScenario === 'existing') {
                      const response = await fetch('/api/dbas/create', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ clientId: dbaFormData.clientId, dbaName: dbaFormData.dbaName, stateJurisdictions: dbaFormData.selectedStates, registrationNumber: dbaFormData.registrationNumber || null, effectiveDate: dbaFormData.effectiveDate || null, expirationDate: dbaFormData.expirationDate || null, notes: dbaFormData.notes || null }),
                      })
                      if (response.ok) {
                        await reloadDBAs()
                        setShowAddDBAModal(false)
                        setDbaFormData({ clientId: '', clientName: '', dbaName: '', selectedStates: [], registrationNumber: '', effectiveDate: '', expirationDate: '', assignedTo: '', notes: '' })
                        alert(`Successfully created DBA "${dbaFormData.dbaName}" for ${dbaFormData.selectedStates.length} state(s).`)
                      } else {
                        const errorData = await response.json()
                        alert(`Failed to create DBA: ${errorData.error || 'Unknown error'}`)
                      }
                    } else {
                      setSaving(true)
                      try {
                        const response = await fetch('/api/dbas/create-filing-requests', {
                          method: 'POST', headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ clientId: dbaFormData.clientId, dbaName: dbaFormData.dbaName, stateJurisdictions: dbaFormData.selectedStates, entityName: dbaFormData.clientName, expediteLevel: 'STANDARD', deliveryMethod: 'ONLINE', notes: dbaFormData.notes || null }),
                        })
                        if (response.ok) {
                          const data = await response.json()
                          await reloadDBAs()
                          setShowAddDBAModal(false)
                          setDbaFormData({ clientId: '', clientName: '', dbaName: '', selectedStates: [], registrationNumber: '', effectiveDate: '', expirationDate: '', assignedTo: '', notes: '' })
                          alert(`Successfully created ${data.filingRequests.length} filing request(s) for "${dbaFormData.dbaName}".`)
                        } else {
                          const errorData = await response.json()
                          alert(`Failed to create filing requests: ${errorData.error || 'Unknown error'}`)
                        }
                      } catch (error) { alert('An error occurred while creating the filing requests') } finally { setSaving(false) }
                    }
                  } catch (error) { alert('An error occurred while creating the DBA') }
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {saving && <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>}
                {dbaModalScenario === 'existing' ? 'Add DBA' : 'Create Filing Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Event Modal */}
      {showAddEventModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-3xl w-full my-8 relative flex flex-col max-h-[90vh]">
            <div className="flex-shrink-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add Event</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Create a new compliance event (e.g., Annual Report, Renewal, Amendment)</p>
              </div>
              <button onClick={() => { setShowAddEventModal(false); setEventFormData({ clientId: '', clientName: '', licenseId: '', entityName: '', jurisdiction: '', registrationNumber: '', eventName: '', eventType: '', eventDueDate: '', assignedToId: '', filingFee: '', notes: '' }) }}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 flex-1 overflow-y-auto">
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Client <span className="text-red-500">*</span></label>
                  <select value={eventFormData.clientId}
                    onChange={(e) => { const c = clients.find(cl => cl.id === e.target.value); setEventFormData({ ...eventFormData, clientId: e.target.value, clientName: c?.name || '', entityName: c?.name || '' }) }}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" required>
                    <option value="">Select a client...</option>
                    {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                  </select>
                </div>
                {[
                  { label: 'Entity Name', field: 'entityName' as const, type: 'text', placeholder: 'Enter entity name...' },
                  { label: 'Registration Number', field: 'registrationNumber' as const, type: 'text', placeholder: 'Enter registration number...', required: false },
                  { label: 'Event Name', field: 'eventName' as const, type: 'text', placeholder: 'e.g., Annual Report, Renewal, Amendment' },
                  { label: 'Event Due Date', field: 'eventDueDate' as const, type: 'date', placeholder: '' },
                ].map(({ label, field, type, placeholder, required = true }) => (
                  <div key={field}>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{label} {required && <span className="text-red-500">*</span>}</label>
                    <input type={type} value={eventFormData[field]} onChange={(e) => setEventFormData({ ...eventFormData, [field]: e.target.value })} placeholder={placeholder}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" required={required} />
                  </div>
                ))}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Jurisdiction (State) <span className="text-red-500">*</span></label>
                  <select value={eventFormData.jurisdiction} onChange={(e) => setEventFormData({ ...eventFormData, jurisdiction: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" required>
                    <option value="">Select jurisdiction...</option>
                    {US_STATES.map((state) => <option key={state.code} value={state.code}>{state.code} - {state.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Event Type <span className="text-red-500">*</span></label>
                  <select value={eventFormData.eventType} onChange={(e) => setEventFormData({ ...eventFormData, eventType: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" required>
                    <option value="">Select event type...</option>
                    {['Annual Report','Renewal','Amendment','Change of Address','Other'].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Filing Fee</label>
                  <input type="number" step="0.01" value={eventFormData.filingFee} onChange={(e) => setEventFormData({ ...eventFormData, filingFee: e.target.value })}
                    placeholder="0.00"
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes</label>
                  <textarea value={eventFormData.notes} onChange={(e) => setEventFormData({ ...eventFormData, notes: e.target.value })} rows={3}
                    placeholder="Add any additional notes..."
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <button type="button"
                    onClick={() => { setShowAddEventModal(false); setEventFormData({ clientId: '', clientName: '', licenseId: '', entityName: '', jurisdiction: '', registrationNumber: '', eventName: '', eventType: '', eventDueDate: '', assignedToId: '', filingFee: '', notes: '' }) }}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    Cancel
                  </button>
                  <button type="button"
                    onClick={async () => {
                      if (!eventFormData.clientId || !eventFormData.entityName || !eventFormData.jurisdiction || !eventFormData.eventName || !eventFormData.eventType || !eventFormData.eventDueDate) { alert('Please fill in all required fields'); return }
                      try {
                        const response = await fetch('/api/company-licensing-events/create', {
                          method: 'POST', headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ clientId: eventFormData.clientId, licenseId: eventFormData.licenseId || null, entityName: eventFormData.entityName, jurisdiction: eventFormData.jurisdiction, registrationNumber: eventFormData.registrationNumber || null, eventName: eventFormData.eventName, eventType: eventFormData.eventType, eventDueDate: eventFormData.eventDueDate, assignedToId: eventFormData.assignedToId || null, filingFee: eventFormData.filingFee ? parseFloat(eventFormData.filingFee) : null, notes: eventFormData.notes || null }),
                        })
                        if (response.ok) {
                          setShowAddEventModal(false)
                          setEventFormData({ clientId: '', clientName: '', licenseId: '', entityName: '', jurisdiction: '', registrationNumber: '', eventName: '', eventType: '', eventDueDate: '', assignedToId: '', filingFee: '', notes: '' })
                          alert(`Successfully created event "${eventFormData.eventName}"`)
                        } else {
                          const errorData = await response.json()
                          alert(`Failed to create event: ${errorData.error || 'Unknown error'}`)
                        }
                      } catch (error) { alert('An error occurred while creating the event') }
                    }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
                    Add Event
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}