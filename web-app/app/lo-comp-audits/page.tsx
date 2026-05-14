'use client'

import React, { useState, useEffect } from 'react'
import { Search, Filter, Calendar, User, Eye, CheckCircle, Clock, AlertCircle, FileText } from 'lucide-react'
import { useRouter } from 'next/navigation'
import Layout from '@/components/Layout'
import Header from '@/components/Header'

interface LoCompAudit {
  id: string
  name: string
  period_start: string | null
  period_end: string | null
  pay_period_label: string | null
  status: 'DRAFT' | 'IN_PROGRESS' | 'FINAL_REVIEW' | 'FINALIZED'
  risk_rating: string | null
  risk_score: number | null
  sampled_lo_count: number | null
  sampled_loan_count: number | null
  lead_auditor: {
    id: string
    first_name: string | null
    last_name: string | null
    email: string
  } | null
  finalized_at: string | null
  created_at: string
  updated_at: string
  client: {
    id: string
    name: string
    nmls_id: string | null
  }
}

const statusColors = {
  DRAFT: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
  IN_PROGRESS: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  FINAL_REVIEW: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  FINALIZED: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
}

const statusIcons = {
  DRAFT: FileText,
  IN_PROGRESS: Clock,
  FINAL_REVIEW: AlertCircle,
  FINALIZED: CheckCircle,
}

export default function GlobalLoCompAuditsPage() {
  const router = useRouter()
  const [audits, setAudits] = useState<LoCompAudit[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [clientFilter, setClientFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('All')
  const [leadAuditorFilter, setLeadAuditorFilter] = useState('')
  const [riskRatingFilter, setRiskRatingFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [dateType, setDateType] = useState<'created' | 'finalized'>('created')
  const [showFilters, setShowFilters] = useState(false)
  const [clients, setClients] = useState<Array<{ id: string; name: string }>>([])
  const [auditors, setAuditors] = useState<Array<{ id: string; name: string }>>([])

  useEffect(() => {
    loadAudits()
    loadClients()
    loadAuditors()
  }, [statusFilter, clientFilter, leadAuditorFilter, riskRatingFilter, dateFrom, dateTo, dateType])

  const loadAudits = async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      if (statusFilter !== 'All') {
        params.append('status', statusFilter)
      }
      if (clientFilter) {
        params.append('clientId', clientFilter)
      }
      if (leadAuditorFilter) {
        params.append('leadAuditorId', leadAuditorFilter)
      }
      if (riskRatingFilter) {
        params.append('riskRating', riskRatingFilter)
      }
      if (dateFrom) {
        params.append('dateFrom', dateFrom)
      }
      if (dateTo) {
        params.append('dateTo', dateTo)
      }
      params.append('dateType', dateType)

      const response = await fetch(`/api/lo-comp-audits?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setAudits(data.audits || [])
      }
    } catch (error) {
      console.error('Error loading audits:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadClients = async () => {
    try {
      const response = await fetch('/api/clients')
      if (response.ok) {
        const data = await response.json()
        setClients(data.clients || [])
      }
    } catch (error) {
      console.error('Error loading clients:', error)
    }
  }

  const loadAuditors = async () => {
    try {
      const response = await fetch('/api/users')
      if (response.ok) {
        const data = await response.json()
        const users = (data.users || []).map((u: any) => ({
          id: u.id,
          name: `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email,
        }))
        setAuditors(users)
      }
    } catch (error) {
      console.error('Error loading auditors:', error)
    }
  }

  const handleViewAudit = (clientId: string, auditId: string) => {
    router.push(`/clients/${clientId}/lo-comp-audits/${auditId}`)
  }

  const filteredAudits = audits.filter((audit) => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      return (
        audit.name.toLowerCase().includes(searchLower) ||
        audit.client.name.toLowerCase().includes(searchLower) ||
        audit.pay_period_label?.toLowerCase().includes(searchLower) ||
        audit.lead_auditor?.first_name?.toLowerCase().includes(searchLower) ||
        audit.lead_auditor?.last_name?.toLowerCase().includes(searchLower)
      )
    }
    return true
  })

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString()
  }

  const formatAuditorName = (auditor: LoCompAudit['lead_auditor']) => {
    if (!auditor) return 'N/A'
    if (auditor.first_name || auditor.last_name) {
      return `${auditor.first_name || ''} ${auditor.last_name || ''}`.trim()
    }
    return auditor.email
  }

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header
          title="LO Comp Audits"
          subtitle="Global view of all Loan Originator Compensation Audits"
        />
        <div className="flex-1 overflow-y-auto px-6 py-6">
            {/* Filters */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex-1 min-w-[200px]">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="text"
                      placeholder="Search audits..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="All">All Statuses</option>
                    <option value="DRAFT">Draft</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="FINAL_REVIEW">Final Review</option>
                    <option value="FINALIZED">Finalized</option>
                  </select>
                  <button
                    onClick={() => setShowFilters(!showFilters)}
                    className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-600"
                  >
                    <Filter className="w-4 h-4" />
                    Filters
                  </button>
                </div>
              </div>

              {showFilters && (
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Client
                    </label>
                    <select
                      value={clientFilter}
                      onChange={(e) => setClientFilter(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="">All Clients</option>
                      {clients.map((client) => (
                        <option key={client.id} value={client.id}>
                          {client.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Lead Auditor
                    </label>
                    <select
                      value={leadAuditorFilter}
                      onChange={(e) => setLeadAuditorFilter(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="">All Auditors</option>
                      {auditors.map((auditor) => (
                        <option key={auditor.id} value={auditor.id}>
                          {auditor.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Risk Rating
                    </label>
                    <select
                      value={riskRatingFilter}
                      onChange={(e) => setRiskRatingFilter(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="">All Ratings</option>
                      <option value="Low">Low</option>
                      <option value="Moderate">Moderate</option>
                      <option value="High">High</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Date Type
                    </label>
                    <select
                      value={dateType}
                      onChange={(e) => setDateType(e.target.value as 'created' | 'finalized')}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="created">Created Date</option>
                      <option value="finalized">Finalized Date</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Date From
                    </label>
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Date To
                    </label>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Table */}
            {isLoading ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
                <Clock className="w-16 h-16 text-gray-400 mx-auto mb-4 animate-pulse" />
                <p className="text-gray-600 dark:text-gray-400">Loading audits...</p>
              </div>
            ) : filteredAudits.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
                <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-400">No audits found.</p>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-900/50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                          Client
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                          Audit Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                          Pay Period
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                          Lead Auditor
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                          Risk Rating
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                          Risk Score
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                          Created
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                          Finalized
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {filteredAudits.map((audit) => {
                        const StatusIcon = statusIcons[audit.status]
                        return (
                          <tr key={audit.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {audit.client.name}
                              </div>
                              {audit.client.nmls_id && (
                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                  NMLS: {audit.client.nmls_id}
                                </div>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {audit.name}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-600 dark:text-gray-400">
                                {audit.pay_period_label || formatDate(audit.period_start)}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[audit.status]}`}
                              >
                                <StatusIcon className="w-3 h-3" />
                                {audit.status.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-600 dark:text-gray-400">
                                {formatAuditorName(audit.lead_auditor)}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-600 dark:text-gray-400">
                                {audit.risk_rating || 'N/A'}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-600 dark:text-gray-400">
                                {audit.risk_score !== null ? audit.risk_score : 'N/A'}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-600 dark:text-gray-400">
                                {formatDate(audit.created_at)}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-600 dark:text-gray-400">
                                {formatDate(audit.finalized_at)}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <button
                                onClick={() => handleViewAudit(audit.client.id, audit.id)}
                                className="text-[#035F9E] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                              >
                                <Eye className="w-4 h-4 inline" />
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
        </div>
      </div>
    </Layout>
  )
}





