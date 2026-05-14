'use client'

import React, { useState, useMemo, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Search, ChevronDown, ChevronRight, ExternalLink, FileBarChart, AlertCircle, CheckCircle, Clock, TrendingUp } from 'lucide-react'
import { ClientMCRStatus, MCRCommandCenterData, FilingStatus } from './types'
import { MCR_FILING_STATUSES } from '@/components/tools/MortgageCallReportView'
import ClientLogo from '@/components/client/ClientLogo'

type StatusFilter = 'all' | 'late' | 'incomplete' | 'complete' | 'not_started'

export default function MCRCommandCenter() {
  const router = useRouter()
  const [data, setData] = useState<MCRCommandCenterData | null>(null)
  const [loading, setLoading] = useState(true)
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set())
  
  // Filters
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [year, setYear] = useState<number | null>(null)
  const [quarter, setQuarter] = useState<string | null>(null)

  // Load data
  useEffect(() => {
    loadData()
  }, [year, quarter])

  const loadData = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (year) params.append('year', year.toString())
      if (quarter) params.append('quarter', quarter)

      const response = await fetch(`/api/mcr/command-center?${params.toString()}`)
      if (response.ok) {
        const result = await response.json()
        setData(result)
      } else {
        console.error('Error loading MCR command center data:', await response.text())
      }
    } catch (error) {
      console.error('Error loading MCR command center data:', error)
    } finally {
      setLoading(false)
    }
  }

  // Set default to current period
  useEffect(() => {
    if (!year && !quarter && data) {
      setYear(data.currentPeriod.year)
      setQuarter(data.currentPeriod.quarter)
    }
  }, [data, year, quarter])

  // Filter clients
  const filteredClients = useMemo(() => {
    if (!data) return []

    let filtered = data.clients

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(client => {
        switch (statusFilter) {
          case 'late':
            return client.overallStatus === 'late'
          case 'incomplete':
            return client.overallStatus !== 'complete' && client.summary.totalStates > 0
          case 'complete':
            return client.overallStatus === 'complete'
          case 'not_started':
            return client.overallStatus === 'not_started'
          default:
            return true
        }
      })
    }

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(client =>
        client.clientName.toLowerCase().includes(query)
      )
    }

    return filtered
  }, [data, statusFilter, searchQuery])

  const toggleExpand = (clientId: string) => {
    const newExpanded = new Set(expandedClients)
    if (newExpanded.has(clientId)) {
      newExpanded.delete(clientId)
    } else {
      newExpanded.add(clientId)
    }
    setExpandedClients(newExpanded)
  }

  const handleClientClick = (clientId: string) => {
    // Navigate directly to the Mortgage Call Report service order within the client profile
    router.push(`/clients/${clientId}/services/mortgage-call-report`)
  }

  const getStatusBadgeColor = (status: 'complete' | 'in_progress' | 'late' | 'not_started') => {
    switch (status) {
      case 'complete':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
      case 'late':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      case 'not_started':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }

  const getStatusLabel = (status: 'complete' | 'in_progress' | 'late' | 'not_started') => {
    switch (status) {
      case 'complete':
        return 'Complete'
      case 'in_progress':
        return 'In Progress'
      case 'late':
        return 'Late'
      case 'not_started':
        return 'Not Started'
      default:
        return status
    }
  }

  const getFilingStatusLabel = (status: FilingStatus) => {
    const statusDef = MCR_FILING_STATUSES.find(s => s.key === status)
    return statusDef?.label || status.replace(/_/g, ' ')
  }

  const getFilingStatusColor = (status: FilingStatus, isLate: boolean) => {
    if (isLate) {
      return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    }
    switch (status) {
      case 'accepted':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'not_required':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      case 'not_started':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      default:
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500 dark:text-gray-400">Loading...</div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500 dark:text-gray-400">No data available</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Clients</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {data.metrics.totalClients}
              </p>
            </div>
            <FileBarChart className="w-8 h-8 text-[#035F9E]" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Late Filings</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
                {data.metrics.clientsWithLateFilings}
              </p>
            </div>
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Incomplete</p>
              <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400 mt-1">
                {data.metrics.clientsIncomplete}
              </p>
            </div>
            <Clock className="w-8 h-8 text-yellow-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Completion Rate</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
                {data.metrics.overallCompletionRate}%
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-green-600" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="all">All Statuses</option>
            <option value="late">Late</option>
            <option value="incomplete">Incomplete</option>
            <option value="complete">Complete</option>
            <option value="not_started">Not Started</option>
          </select>

          <div className="flex items-center gap-2">
            <select
              value={year || data.currentPeriod.year}
              onChange={(e) => setYear(parseInt(e.target.value))}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            <select
              value={quarter || data.currentPeriod.quarter}
              onChange={(e) => setQuarter(e.target.value)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="Q1">Q1</option>
              <option value="Q2">Q2</option>
              <option value="Q3">Q3</option>
              <option value="Q4">Q4</option>
            </select>
          </div>
        </div>
      </div>

      {/* Client List */}
      <div className="space-y-4">
        {filteredClients.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
            <FileBarChart className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">
              No clients found
            </p>
            <p className="text-gray-400 dark:text-gray-500 text-sm">
              Try adjusting your filters to see more results.
            </p>
          </div>
        ) : (
          filteredClients.map((client) => {
            const isExpanded = expandedClients.has(client.clientId)
            const dueDate = new Date(client.earliestDueDate)
            const isOverdue = dueDate < new Date() && client.overallStatus !== 'complete'

            return (
              <div
                key={client.clientId}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden"
              >
                {/* Client Header */}
                <div
                  className="p-6 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                  onClick={() => toggleExpand(client.clientId)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-12 h-12 rounded overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-700/50 dark:to-gray-800/50 flex items-center justify-center border border-gray-200 dark:border-gray-600 flex-shrink-0">
                        <ClientLogo
                          clientId={client.clientId}
                          fallbackLogo={client.clientLogo || null}
                          alt={client.clientName}
                          className="w-full h-full object-contain p-1.5"
                          showPlaceholder={true}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {client.clientName}
                          </h3>
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeColor(client.overallStatus)}`}>
                            {getStatusLabel(client.overallStatus)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                          <span>
                            Period: {client.currentPeriod.year} {client.currentPeriod.quarter}
                          </span>
                          <span>
                            {client.summary.accepted}/{client.summary.totalStates} states complete
                            {client.summary.totalStates > 0 && (
                              <span className="ml-1">({client.summary.completionPercent}%)</span>
                            )}
                          </span>
                          <span className={isOverdue ? 'text-red-600 dark:text-red-400 font-medium' : ''}>
                            Due: {dueDate.toLocaleDateString()}
                            {isOverdue && ' (OVERDUE)'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleClientClick(client.clientId)
                        }}
                        className="p-2 text-[#035F9E] hover:bg-[#035F9E]/10 rounded-lg transition-colors"
                        title="View Client Profile"
                      >
                        <ExternalLink className="w-5 h-5" />
                      </button>
                      {isExpanded ? (
                        <ChevronDown className="w-5 h-5 text-gray-400" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-gray-400" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded State Details */}
                {isExpanded && (
                  <div className="border-t border-gray-200 dark:border-gray-700 p-6 bg-gray-50 dark:bg-gray-900/50">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
                      State Filings ({client.filings.length})
                    </h4>
                    {client.filings.length === 0 ? (
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        No filings found for this period.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead className="bg-gray-100 dark:bg-gray-800">
                            <tr>
                              <th className="px-3 py-2 text-left text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">State</th>
                              <th className="px-3 py-2 text-left text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">Status</th>
                              <th className="px-3 py-2 text-left text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">Due Date</th>
                              <th className="px-3 py-2 text-left text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">Filed Date</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {client.filings.map((filing) => (
                              <tr 
                                key={filing.stateCode} 
                                className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 ${
                                  filing.isLate ? 'bg-red-50/50 dark:bg-red-900/10' : ''
                                }`}
                              >
                                <td className="px-3 py-2 font-medium text-gray-900 dark:text-white">
                                  {filing.stateCode}
                                </td>
                                <td className="px-3 py-2">
                                  <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getFilingStatusColor(filing.status, filing.isLate)}`}>
                                    {getFilingStatusLabel(filing.status)}
                                    {filing.isLate && ' (Late)'}
                                  </span>
                                </td>
                                <td className={`px-3 py-2 text-gray-600 dark:text-gray-400 ${
                                  filing.isLate ? 'font-medium text-red-600 dark:text-red-400' : ''
                                }`}>
                                  {new Date(filing.dueDate).toLocaleDateString()}
                                </td>
                                <td className="px-3 py-2 text-gray-600 dark:text-gray-400">
                                  {filing.filedDate ? new Date(filing.filedDate).toLocaleDateString() : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

