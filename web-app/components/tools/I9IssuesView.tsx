'use client'

import React, { useState, useEffect } from 'react'
import { Search, Filter, Eye, AlertCircle, CheckCircle, X, Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface I9Issue {
  id: string
  item_id: string
  category: 'TECHNICAL' | 'SUBSTANTIVE' | 'TIMELINESS' | 'DOCUMENTATION' | 'RETENTION' | 'REVERIFICATION' | 'EVERIFY'
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
  issue_code: string
  section: 'SECTION1' | 'SECTION2' | 'SECTION3' | 'RETENTION'
  title: string
  description: string
  resolved: boolean
  resolved_at: string | null
  correction_id: string | null
  item: {
    id: string
    employee_name: string
    hire_date: string
  }
  correction: {
    id: string
    correction_type: string
    correction_date: string
    description: string
    approved: boolean
  } | null
}

interface I9IssuesViewProps {
  auditId: string
  clientId: string
  onIssueClick?: (issueId: string) => void
}

const severityColors = {
  CRITICAL: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  HIGH: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
  MEDIUM: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  LOW: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
}

const categoryColors = {
  TECHNICAL: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
  SUBSTANTIVE: 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400',
  TIMELINESS: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
  DOCUMENTATION: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  RETENTION: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/20 dark:text-indigo-400',
  REVERIFICATION: 'bg-pink-100 text-pink-800 dark:bg-pink-900/20 dark:text-pink-400',
  EVERIFY: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/20 dark:text-cyan-400',
}

export default function I9IssuesView({ auditId, clientId, onIssueClick }: I9IssuesViewProps) {
  const router = useRouter()
  const [issues, setIssues] = useState<I9Issue[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('All')
  const [categoryFilter, setCategoryFilter] = useState<string>('All')
  const [severityFilter, setSeverityFilter] = useState<string>('All')
  const [sectionFilter, setSectionFilter] = useState<string>('All')
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    loadIssues()
  }, [auditId, statusFilter, categoryFilter, severityFilter, sectionFilter])

  const loadIssues = async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      if (statusFilter === 'resolved') params.append('status', 'resolved')
      if (statusFilter === 'open') params.append('status', 'open')
      if (categoryFilter !== 'All') params.append('category', categoryFilter)
      if (severityFilter !== 'All') params.append('severity', severityFilter)
      if (sectionFilter !== 'All') params.append('section', sectionFilter)

      const response = await fetch(`/api/i9-audits/${auditId}/issues?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setIssues(data.issues || [])
      }
    } catch (error) {
      console.error('Error loading issues:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleIssueClick = (issueId: string) => {
    if (onIssueClick) {
      onIssueClick(issueId)
    }
  }

  const filteredIssues = issues.filter((issue) => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      return (
        issue.title.toLowerCase().includes(searchLower) ||
        issue.description.toLowerCase().includes(searchLower) ||
        issue.item.employee_name.toLowerCase().includes(searchLower) ||
        issue.issue_code.toLowerCase().includes(searchLower)
      )
    }
    return true
  })

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString()
  }

  const stats = {
    total: issues.length,
    open: issues.filter(i => !i.resolved).length,
    resolved: issues.filter(i => i.resolved).length,
    critical: issues.filter(i => i.severity === 'CRITICAL' && !i.resolved).length,
    high: issues.filter(i => i.severity === 'HIGH' && !i.resolved).length,
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">I-9 Audit Issues</h3>
      </div>

      {/* Stats */}
      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
        <div>
          <span className="text-gray-600 dark:text-gray-400">Total Issues:</span>
          <span className="ml-2 font-semibold">{stats.total}</span>
        </div>
        <div>
          <span className="text-gray-600 dark:text-gray-400">Open:</span>
          <span className="ml-2 font-semibold text-red-600">{stats.open}</span>
        </div>
        <div>
          <span className="text-gray-600 dark:text-gray-400">Resolved:</span>
          <span className="ml-2 font-semibold text-green-600">{stats.resolved}</span>
        </div>
        <div>
          <span className="text-gray-600 dark:text-gray-400">Critical:</span>
          <span className="ml-2 font-semibold text-red-600">{stats.critical}</span>
        </div>
        <div>
          <span className="text-gray-600 dark:text-gray-400">High:</span>
          <span className="ml-2 font-semibold text-orange-600">{stats.high}</span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search issues..."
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
              <option value="open">Open</option>
              <option value="resolved">Resolved</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="All">All Categories</option>
              <option value="TECHNICAL">Technical</option>
              <option value="SUBSTANTIVE">Substantive</option>
              <option value="TIMELINESS">Timeliness</option>
              <option value="DOCUMENTATION">Documentation</option>
              <option value="RETENTION">Retention</option>
              <option value="REVERIFICATION">Reverification</option>
              <option value="EVERIFY">E-Verify</option>
            </select>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="All">All Severities</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="All">All Sections</option>
              <option value="SECTION1">Section 1</option>
              <option value="SECTION2">Section 2</option>
              <option value="SECTION3">Section 3</option>
              <option value="RETENTION">Retention</option>
            </select>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-600"
            >
              <Filter className="w-4 h-4" />
              More Filters
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
          <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4 animate-pulse" />
          <p className="text-gray-600 dark:text-gray-400">Loading issues...</p>
        </div>
      ) : filteredIssues.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
          <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">No issues found.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Employee
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Issue
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Section
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Severity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Correction
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredIssues.map((issue) => (
                  <tr
                    key={issue.id}
                    className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 ${issue.resolved ? 'opacity-75' : ''}`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {issue.item.employee_name}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {issue.title}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                        {issue.description}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {issue.section.replace('SECTION', 'Section ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${categoryColors[issue.category]}`}>
                        {issue.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${severityColors[issue.severity]}`}>
                        {issue.severity}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {issue.resolved ? (
                        <span className="inline-flex items-center gap-1 text-sm text-green-600">
                          <CheckCircle className="w-4 h-4" />
                          Resolved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-sm text-red-600">
                          <AlertCircle className="w-4 h-4" />
                          Open
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {issue.correction ? (
                        <div className="text-sm">
                          <div className="text-gray-900 dark:text-white">
                            {issue.correction.correction_type.replace(/_/g, ' ')}
                          </div>
                          {issue.correction.approved && (
                            <div className="text-xs text-green-600">Approved</div>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">No correction</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleIssueClick(issue.id)}
                        className="text-[#035F9E] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        <Eye className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}



