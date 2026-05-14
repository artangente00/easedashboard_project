'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Plus, Search, Filter, Calendar, AlertCircle, CheckCircle, X, FileText, MapPin } from 'lucide-react'
import type {
  RegisteredAgentService,
  RAServiceStatus,
  DomesticOrForeign,
} from '@/lib/types/elite-registered-agent'
import { FilingType, FILING_TYPE_LABELS } from '@/lib/types/elite-registered-agent'
import AddRAServiceModal from './AddRAServiceModal'
import RAAnnualServiceOverviewTab from './RAAnnualServiceOverviewTab'
import { useAuth } from '@/context/AuthContext'

type TabType = 'service-orders' | 'annual-overview'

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

interface RegisteredAgentServicesViewProps {
  clientId: string
}

const STATUS_LABELS: Record<RAServiceStatus, string> = {
  ACTIVE: 'Active',
  PENDING: 'Pending',
  CANCELLED: 'Cancelled',
  SUSPENDED: 'Suspended',
}

const STATUS_COLORS: Record<RAServiceStatus, string> = {
  ACTIVE: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  PENDING: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  CANCELLED: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  SUSPENDED: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
}

export default function RegisteredAgentServicesView({
  clientId,
}: RegisteredAgentServicesViewProps) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  
  const [activeTab, setActiveTab] = useState<TabType>('service-orders')
  const [raServices, setRAServices] = useState<RegisteredAgentService[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [jurisdictionFilter, setJurisdictionFilter] = useState<string>('all')

  const tabs = [
    {
      id: 'service-orders' as TabType,
      label: 'Service Orders',
      icon: FileText,
    },
    {
      id: 'annual-overview' as TabType,
      label: 'Annual Overview',
      icon: MapPin,
    },
  ]

  useEffect(() => {
    loadRAServices()
  }, [clientId, statusFilter])

  const loadRAServices = async () => {
    try {
      setLoading(true)
      setError(null)
      const params = new URLSearchParams()
      params.append('client_id', clientId)
      if (statusFilter !== 'all') {
        params.append('status', statusFilter)
      }

      const response = await fetch(
        `/api/elite-registered-agent/ra-services?${params.toString()}`
      )
      if (!response.ok) {
        throw new Error('Failed to fetch RA services')
      }

      const data = await response.json()
      // Convert Prisma Decimal types to numbers and ensure dates are Date objects
      const processedData = data.map((service: any) => ({
        ...service,
        client_annual_fee: Number(service.client_annual_fee || 0),
        provider_cost: Number(service.provider_cost || 0),
        elite_margin: Number(service.elite_margin || 0),
        next_billing_date: service.next_billing_date ? new Date(service.next_billing_date) : new Date(),
        started_ra_on: service.started_ra_on ? new Date(service.started_ra_on) : new Date(),
        created_at: service.created_at ? new Date(service.created_at) : new Date(),
        updated_at: service.updated_at ? new Date(service.updated_at) : new Date(),
      }))
      setRAServices(processedData)
    } catch (error) {
      console.error('Error fetching RA services:', error)
      setError(error instanceof Error ? error.message : 'Failed to load RA services')
    } finally {
      setLoading(false)
    }
  }

  const handleServiceCreated = () => {
    setShowAddModal(false)
    loadRAServices()
  }

  // Get unique values for filters
  const allJurisdictions = useMemo(() => {
    const jurisdictions = new Set(raServices.map(s => s.jurisdiction))
    return Array.from(jurisdictions).sort()
  }, [raServices])

  // Filter services
  const filteredServices = useMemo(() => {
    return raServices.filter((service) => {
      const matchesSearch =
        searchQuery === '' ||
        service.entity_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        service.jurisdiction.toLowerCase().includes(searchQuery.toLowerCase()) ||
        service.entity_type.toLowerCase().includes(searchQuery.toLowerCase())
      
      const matchesStatus = statusFilter === 'all' || service.status === statusFilter
      const matchesJurisdiction = jurisdictionFilter === 'all' || service.jurisdiction === jurisdictionFilter

      return matchesSearch && matchesStatus && matchesJurisdiction
    })
  }, [raServices, searchQuery, statusFilter, jurisdictionFilter])

  const getJurisdictionName = (code: string) => {
    return US_STATES.find(s => s.code === code)?.name || code
  }

  const isOverdue = (nextBillingDate: Date | string) => {
    const date = nextBillingDate instanceof Date ? nextBillingDate : new Date(nextBillingDate)
    return date < new Date()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500">Loading RA services...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-red-500">Error: {error}</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Registered Agent Services
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Manage registered agent services for this client
          </p>
        </div>
        {activeTab === 'service-orders' && !isClientViewer && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            New RA Service
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-8" aria-label="Tabs">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors
                  ${
                    isActive
                      ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'service-orders' && (
        <>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by entity name, jurisdiction, or entity type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
        >
          <option value="all">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="PENDING">Pending</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
        <select
          value={jurisdictionFilter}
          onChange={(e) => setJurisdictionFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
        >
          <option value="all">All Jurisdictions</option>
          {allJurisdictions.map((jurisdiction) => (
            <option key={jurisdiction} value={jurisdiction}>
              {getJurisdictionName(jurisdiction)}
            </option>
          ))}
        </select>
      </div>

      {/* Services Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                  Entity Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                  Filing Service Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                  Jurisdiction
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                  Entity Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                  Domestic/Foreign
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap min-w-[80px]">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                  Next Billing Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                  Annual Fee
                </th>
              </tr>
            </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {filteredServices.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                  {raServices.length === 0
                    ? 'No RA services found. Click "New RA Service" to add one.'
                    : 'No services match your filters.'}
                </td>
              </tr>
            ) : (
              filteredServices.map((service) => {
                const nextBillingDate = new Date(service.next_billing_date)
                const overdue = isOverdue(nextBillingDate)

                return (
                  <tr
                    key={service.ra_service_id}
                    className={`hover:bg-gray-50 dark:hover:bg-gray-700 ${
                      overdue ? 'bg-red-50 dark:bg-red-900/10' : ''
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      <div>
                        {service.entity_name}
                        {service.dba_name && (
                          <span className="ml-2 text-xs text-gray-400 dark:text-gray-500">
                            (DBA: {service.dba_name})
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {service.filing_type ? FILING_TYPE_LABELS[service.filing_type] : 'Periodic Report'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {getJurisdictionName(service.jurisdiction)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {service.entity_type}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {service.domestic_or_foreign}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap min-w-[80px]">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${STATUS_COLORS[service.status]}`}
                      >
                        {STATUS_LABELS[service.status]}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex items-center gap-2">
                        <Calendar
                          className={`w-4 h-4 ${
                            overdue ? 'text-red-500' : 'text-gray-400'
                          }`}
                        />
                        <span
                          className={
                            overdue
                              ? 'text-red-600 dark:text-red-400 font-medium'
                              : 'text-gray-500 dark:text-gray-400'
                          }
                        >
                          {nextBillingDate.toLocaleDateString()}
                        </span>
                        {overdue && (
                          <AlertCircle className="w-4 h-4 text-red-500" />
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      ${Number(service.client_annual_fee).toFixed(2)}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="text-sm text-gray-500 dark:text-gray-400">Total Services</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {raServices.length}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="text-sm text-gray-500 dark:text-gray-400">Active</div>
          <div className="text-2xl font-bold text-green-600 dark:text-green-400">
            {raServices.filter((s) => s.status === 'ACTIVE').length}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="text-sm text-gray-500 dark:text-gray-400">Overdue</div>
          <div className="text-2xl font-bold text-red-600 dark:text-red-400">
            {raServices.filter((s) => isOverdue(new Date(s.next_billing_date))).length}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="text-sm text-gray-500 dark:text-gray-400">Total Annual Revenue</div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            $
            {raServices
              .filter((s) => s.status === 'ACTIVE')
              .reduce((sum, s) => sum + Number(s.client_annual_fee), 0)
              .toFixed(2)}
          </div>
        </div>
      </div>

          {/* Add RA Service Modal */}
          {showAddModal && (
            <AddRAServiceModal
              clientId={clientId}
              onClose={() => setShowAddModal(false)}
              onSuccess={handleServiceCreated}
            />
          )}
        </>
      )}

      {activeTab === 'annual-overview' && (
        <RAAnnualServiceOverviewTab clientId={clientId} />
      )}
    </div>
  )
}

