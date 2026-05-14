'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Filter, Calendar, User, Eye, FileText, CheckCircle, Clock, AlertCircle, BarChart3 } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import QuarterlyLoanAuditReportView from './QuarterlyLoanAuditReportView'
import CreateLoanAuditModal from './CreateLoanAuditModal'
import LoanAuditConfigurationPanel from './LoanAuditConfigurationPanel'
import { useAuth } from '@/context/AuthContext'

interface LoanAudit {
  id: string
  loan_number: string
  status: 'DRAFT' | 'IN_PROGRESS' | 'READY_FOR_REVIEW' | 'UNDER_REVIEW' | 'APPROVED' | 'NEEDS_REVISION' | 'COMPLETE' | 'ON_HOLD'
  overall_result: 'PASS' | 'PASS_WITH_FINDINGS' | 'FAIL' | null
  assigned_user: {
    id: string
    first_name: string | null
    last_name: string | null
    email: string
  } | null
  due_date: string | null
  cycle: {
    id: string
    cycle_label: string | null
    cycle_period_start: string
    cycle_period_end: string
  }
  _count: {
    checklist_items: number
    findings: number
  }
}

interface LoanAuditCycle {
  id: string
  cycle_label: string | null
  cycle_period_start: string
  cycle_period_end: string
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETE' | 'REPORT_SENT'
  total_loans_audited: number
  report_generated_at: string | null
  report_sent_to_client_at: string | null
  _count: {
    audits: number
    responses: number
  }
}

interface LoanAuditsViewProps {
  clientId: string
}

const statusColors = {
  DRAFT: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
  IN_PROGRESS: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  READY_FOR_REVIEW: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  UNDER_REVIEW: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
  APPROVED: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  NEEDS_REVISION: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  COMPLETE: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  ON_HOLD: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
}

const cycleStatusColors = {
  PLANNED: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
  IN_PROGRESS: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  COMPLETE: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  REPORT_SENT: 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400',
}

export default function LoanAuditsView({ clientId }: LoanAuditsViewProps) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  
  const router = useRouter()
  const searchParams = useSearchParams()
  const auditId = searchParams.get('auditId')
  const cycleId = searchParams.get('cycleId')
  const [activeTab, setActiveTab] = useState<'audits' | 'reports' | 'configuration'>('audits')
  const [audits, setAudits] = useState<LoanAudit[]>([])
  const [cycles, setCycles] = useState<LoanAuditCycle[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('All')
  const [cycleFilter, setCycleFilter] = useState<string>('All')
  const [showCreateModal, setShowCreateModal] = useState(false)

  const loadAudits = async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      if (statusFilter !== 'All') {
        params.append('status', statusFilter)
      }
      if (cycleFilter !== 'All') {
        params.append('cycleId', cycleFilter)
      }

      const response = await fetch(`/api/clients/${clientId}/loan-audits?${params.toString()}`)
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

  const loadCycles = async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      if (statusFilter !== 'All') {
        params.append('status', statusFilter)
      }

      const response = await fetch(`/api/clients/${clientId}/loan-audit-cycles?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setCycles(data.cycles || [])
      }
    } catch (error) {
      console.error('Error loading cycles:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'audits') {
      loadAudits()
    } else if (activeTab === 'reports') {
      loadCycles()
    }
    // Configuration tab doesn't need to load data
  }, [clientId, activeTab, statusFilter, cycleFilter])

  const handleNewAudit = () => {
    setShowCreateModal(true)
  }

  const handleCreateSuccess = () => {
    setShowCreateModal(false)
    if (activeTab === 'audits') {
      loadAudits()
    }
  }

  const handleViewAudit = (auditId: string) => {
    router.push(`/clients/${clientId}/loan-audits/${auditId}`)
  }

  const handleViewCycle = (cycleId: string) => {
    router.push(`/clients/${clientId}/services/loan-audits?cycleId=${cycleId}`)
  }

  const filteredAudits = audits.filter((audit) => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      return (
        audit.loan_number.toLowerCase().includes(searchLower) ||
        audit.cycle.cycle_label?.toLowerCase().includes(searchLower) ||
        audit.assigned_user?.first_name?.toLowerCase().includes(searchLower) ||
        audit.assigned_user?.last_name?.toLowerCase().includes(searchLower)
      )
    }
    return true
  })

  const filteredCycles = cycles.filter((cycle) => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      return (
        cycle.cycle_label?.toLowerCase().includes(searchLower) ||
        cycle.id.toLowerCase().includes(searchLower)
      )
    }
    return true
  })

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString()
  }

  const formatAuditorName = (user: LoanAudit['assigned_user']) => {
    if (!user) return 'Unassigned'
    if (user.first_name || user.last_name) {
      return `${user.first_name || ''} ${user.last_name || ''}`.trim()
    }
    return user.email
  }

  // Get unique cycle labels for filter
  const uniqueCycles = Array.from(new Set(audits.map(a => a.cycle.id).filter(Boolean)))

  // If cycleId is provided, show quarterly report view
  if (cycleId) {
    return <QuarterlyLoanAuditReportView clientId={clientId} cycleId={cycleId} />
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Loan Audits</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage quarterly loan audits and reports</p>
        </div>
        {!isClientViewer && (
          <button
            onClick={handleNewAudit}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Loan Audit
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('audits')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'audits'
                ? 'border-[#3b82f6] text-[#3b82f6]'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Active Audits
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'reports'
                ? 'border-[#3b82f6] text-[#3b82f6]'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Quarterly Reports
          </button>
          <button
            onClick={() => setActiveTab('configuration')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'configuration'
                ? 'border-[#3b82f6] text-[#3b82f6]'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Configuration
          </button>
        </nav>
      </div>

      {/* Filters - Only show for audits and reports tabs */}
      {activeTab !== 'configuration' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder={activeTab === 'audits' ? 'Search loans...' : 'Search cycles...'}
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
                {activeTab === 'audits' ? (
                  <>
                    <option value="DRAFT">Draft</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="READY_FOR_REVIEW">Ready for Review</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="APPROVED">Approved</option>
                    <option value="NEEDS_REVISION">Needs Revision</option>
                    <option value="COMPLETE">Complete</option>
                    <option value="ON_HOLD">On Hold</option>
                  </>
                ) : (
                  <>
                    <option value="PLANNED">Planned</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETE">Complete</option>
                    <option value="REPORT_SENT">Report Sent</option>
                  </>
                )}
              </select>
              {activeTab === 'audits' && uniqueCycles.length > 0 && (
                <select
                  value={cycleFilter}
                  onChange={(e) => setCycleFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="All">All Cycles</option>
                  {uniqueCycles.map(cycleId => {
                    const cycle = audits.find(a => a.cycle.id === cycleId)?.cycle
                    return (
                      <option key={cycleId} value={cycleId}>
                        {cycle?.cycle_label || cycleId}
                      </option>
                    )
                  })}
                </select>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#3b82f6] mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      ) : activeTab === 'audits' ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Loan Number</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Quarter</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Result</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Assigned To</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Findings</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Due Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredAudits.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                    No loan audits found
                  </td>
                </tr>
              ) : (
                filteredAudits.map((audit) => (
                  <tr
                    key={audit.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                    onClick={() => handleViewAudit(audit.id)}
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {audit.loan_number}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {audit.cycle.cycle_label || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusColors[audit.status]}`}>
                        {audit.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {audit.overall_result ? (
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          audit.overall_result === 'PASS' 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                            : audit.overall_result === 'PASS_WITH_FINDINGS'
                            ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                            : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                        }`}>
                          {audit.overall_result.replace('_', ' ')}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-sm">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {formatAuditorName(audit.assigned_user)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {audit._count.findings}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {formatDate(audit.due_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleViewAudit(audit.id)
                        }}
                        className="text-[#3b82f6] hover:text-blue-700 dark:hover:text-blue-400"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : activeTab === 'reports' ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Quarter</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Period</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Loans Audited</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Report Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredCycles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                    No quarterly cycles found
                  </td>
                </tr>
              ) : (
                filteredCycles.map((cycle) => (
                  <tr
                    key={cycle.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                    onClick={() => handleViewCycle(cycle.id)}
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {cycle.cycle_label || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {formatDate(cycle.cycle_period_start)} - {formatDate(cycle.cycle_period_end)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${cycleStatusColors[cycle.status]}`}>
                        {cycle.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {cycle._count.audits}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {cycle.report_sent_to_client_at ? (
                        <span className="text-green-600 dark:text-green-400">Sent {formatDate(cycle.report_sent_to_client_at)}</span>
                      ) : cycle.report_generated_at ? (
                        <span className="text-yellow-600 dark:text-yellow-400">Generated {formatDate(cycle.report_generated_at)}</span>
                      ) : (
                        <span className="text-gray-400">Not generated</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleViewCycle(cycle.id)
                        }}
                        className="text-[#3b82f6] hover:text-blue-700 dark:hover:text-blue-400"
                      >
                        <BarChart3 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : activeTab === 'configuration' ? (
        <LoanAuditConfigurationPanel clientId={clientId} />
      ) : null}

      {/* Create Modal */}
      <CreateLoanAuditModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        clientId={clientId}
        onSuccess={handleCreateSuccess}
      />
    </div>
  )
}

