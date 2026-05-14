'use client'

import React, { useState, useEffect } from 'react'
import { ChevronDown, ChevronRight, Search, FileText, Calendar, AlertCircle, Upload } from 'lucide-react'
import type { RAAnnualOverviewData, RAAnnualOverviewState } from '@/lib/types/elite-registered-agent'
import { FILING_TYPE_LABELS } from '@/lib/types/elite-registered-agent'
import RAServiceDocumentList from './RAServiceDocumentList'
import UploadRAServiceDocumentModal from './UploadRAServiceDocumentModal'

interface RAAnnualServiceOverviewTabProps {
  clientId: string
}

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

export default function RAAnnualServiceOverviewTab({
  clientId,
}: RAAnnualServiceOverviewTabProps) {
  const [overviewData, setOverviewData] = useState<RAAnnualOverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expandedStates, setExpandedStates] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [uploadModalState, setUploadModalState] = useState<{
    open: boolean
    raServiceId: string
  }>({ open: false, raServiceId: '' })

  useEffect(() => {
    loadOverviewData()
  }, [clientId])

  const loadOverviewData = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch(
        `/api/elite-registered-agent/ra-services/overview?client_id=${clientId}`
      )

      if (!response.ok) {
        throw new Error('Failed to fetch overview data')
      }

      const data = await response.json()
      // Convert date strings to Date objects
      const processedData = {
        ...data,
        states: data.states.map((state: any) => ({
          ...state,
          filings: state.filings.map((f: any) => ({
            ...f,
            submitted_date: f.submitted_date ? new Date(f.submitted_date) : null,
            accepted_date: f.accepted_date ? new Date(f.accepted_date) : null,
          })),
          queue_items: state.queue_items.map((q: any) => ({
            ...q,
            due_date: new Date(q.due_date),
            earliest_filing_date: new Date(q.earliest_filing_date),
          })),
        })),
      }
      setOverviewData(processedData)
    } catch (error) {
      console.error('Error fetching overview data:', error)
      setError(error instanceof Error ? error.message : 'Failed to load overview data')
    } finally {
      setLoading(false)
    }
  }

  const toggleState = (jurisdiction: string) => {
    setExpandedStates((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(jurisdiction)) {
        newSet.delete(jurisdiction)
      } else {
        newSet.add(jurisdiction)
      }
      return newSet
    })
  }

  const getJurisdictionName = (code: string) => {
    return US_STATES.find((s) => s.code === code)?.name || code
  }

  const filteredStates = overviewData?.states.filter((state) => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      getJurisdictionName(state.jurisdiction).toLowerCase().includes(query) ||
      state.ra_services.some((s) =>
        s.entity_name.toLowerCase().includes(query)
      )
    )
  }) || []

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500">Loading annual overview...</div>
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

  if (!overviewData || overviewData.states.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p>No registered agent states found for this client.</p>
        <p className="text-sm mt-2">Add states to the Registered Agent Summary in the Licensing tab to see them here.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="text-sm text-gray-500 dark:text-gray-400">Active States</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {overviewData.states.length}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="text-sm text-gray-500 dark:text-gray-400">Total Services</div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            {overviewData.total_services}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="text-sm text-gray-500 dark:text-gray-400">Total Filings</div>
          <div className="text-2xl font-bold text-green-600 dark:text-green-400">
            {overviewData.total_filings}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="text-sm text-gray-500 dark:text-gray-400">Upcoming Queue Items</div>
          <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
            {overviewData.total_queue_items}
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Search by state or entity name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
        />
      </div>

      {/* States List */}
      <div className="space-y-2">
        {filteredStates.map((state: RAAnnualOverviewState) => {
          const isExpanded = expandedStates.has(state.jurisdiction)
          const jurisdictionName = getJurisdictionName(state.jurisdiction)

          return (
            <div
              key={state.jurisdiction}
              className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700"
            >
              {/* State Header */}
              <button
                onClick={() => toggleState(state.jurisdiction)}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {isExpanded ? (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronRight className="w-5 h-5 text-gray-400" />
                  )}
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {jurisdictionName}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {state.ra_services.length} service{state.ra_services.length !== 1 ? 's' : ''} •{' '}
                      {state.filings.length} filing{state.filings.length !== 1 ? 's' : ''} •{' '}
                      {state.queue_items.length} queue item{state.queue_items.length !== 1 ? 's' : ''} •{' '}
                      {state.document_count} document{state.document_count !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              </button>

              {/* Expanded Content */}
              {isExpanded && (
                <div className="px-6 pb-6 space-y-6 border-t border-gray-200 dark:border-gray-700">
                  {/* RA Services */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                      Registered Agent Services
                    </h4>
                    {state.ra_services.length === 0 ? (
                      <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 text-center text-sm text-gray-500 dark:text-gray-400">
                        No RA services found for this state. Add a service from the "Service Orders" tab.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {state.ra_services.map((service) => (
                          <div
                            key={service.ra_service_id}
                            className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700"
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium text-gray-900 dark:text-white">
                                  {service.entity_name}
                                  {service.dba_name && (
                                    <span className="ml-2 text-sm text-gray-500">
                                      (DBA: {service.dba_name})
                                    </span>
                                  )}
                                </p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                  {service.entity_type} • {service.status}
                                  {service.filing_type && (
                                    <> • {FILING_TYPE_LABELS[service.filing_type]}</>
                                  )}
                                </p>
                              </div>
                            </div>
                            <div className="mt-3">
                              <RAServiceDocumentList
                                raServiceId={service.ra_service_id}
                                onUploadClick={() =>
                                  setUploadModalState({
                                    open: true,
                                    raServiceId: service.ra_service_id,
                                  })
                                }
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Filings */}
                  {state.filings.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                        Filings
                      </h4>
                      <div className="space-y-2">
                        {state.filings.map((filing) => (
                          <div
                            key={filing.filing_request_id}
                            className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-between"
                          >
                            <div className="flex items-center gap-3">
                              <FileText className="w-5 h-5 text-gray-400" />
                              <div>
                                <p className="font-medium text-gray-900 dark:text-white">
                                  {FILING_TYPE_LABELS[filing.filing_type]}
                                </p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                  {filing.entity_name || 'N/A'} • Status: {filing.status}
                                  {filing.submitted_date && (
                                    <> • Submitted: {filing.submitted_date.toLocaleDateString()}</>
                                  )}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Queue Items */}
                  {state.queue_items.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                        Upcoming Filings
                      </h4>
                      <div className="space-y-2">
                        {state.queue_items.map((item) => {
                          const isOverdue = new Date(item.due_date) < new Date()
                          return (
                            <div
                              key={item.queue_item_id}
                              className={`p-3 rounded-lg border ${
                                isOverdue
                                  ? 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800'
                                  : 'bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-700'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <Calendar
                                  className={`w-5 h-5 ${
                                    isOverdue ? 'text-red-500' : 'text-gray-400'
                                  }`}
                                />
                                <div className="flex-1">
                                  <p className="font-medium text-gray-900 dark:text-white">
                                    {FILING_TYPE_LABELS[item.filing_type]}
                                  </p>
                                  <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Due: {item.due_date.toLocaleDateString()} • Earliest:{' '}
                                    {item.earliest_filing_date.toLocaleDateString()} • Status:{' '}
                                    {item.status}
                                  </p>
                                </div>
                                {isOverdue && (
                                  <AlertCircle className="w-5 h-5 text-red-500" />
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Upload Modal */}
      {uploadModalState.open && (
        <UploadRAServiceDocumentModal
          raServiceId={uploadModalState.raServiceId}
          onClose={() => setUploadModalState({ open: false, raServiceId: '' })}
          onSuccess={() => {
            loadOverviewData()
            setUploadModalState({ open: false, raServiceId: '' })
          }}
        />
      )}
    </div>
  )
}

