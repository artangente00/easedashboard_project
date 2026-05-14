'use client'

import React, { useState, useEffect } from 'react'
import { CheckCircle2, Clock, AlertCircle, X } from 'lucide-react'
// Date formatting helper
const formatDate = (dateString: string, format: 'short' | 'long' = 'long') => {
  const date = new Date(dateString)
  if (format === 'long') {
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

interface Finding {
  id: string
  severity: string
  finding_type: string
  description: string
  status: string
  remediation_due_date: string | null
  updated_at: string
  cycle: {
    id: string
    cycle_period_start: string
    cycle_period_end: string
    cycle_type: string
  }
  entity: {
    id: string
    name: string
    entity_type: string
  }
  assigned_to: {
    id: string
    first_name: string | null
    last_name: string | null
    email: string
  } | null
}

interface RemediationTrackerViewProps {
  clientId: string
}

export default function RemediationTrackerView({ clientId }: RemediationTrackerViewProps) {
  const [findings, setFindings] = useState<Finding[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table')
  const [filters, setFilters] = useState({
    status: '',
    severity: '',
    entityType: '',
    entityId: '',
    cycleId: '',
  })
  const [entities, setEntities] = useState<Array<{ id: string; name: string; entity_type: string }>>([])

  useEffect(() => {
    loadEntities()
    loadFindings()
  }, [clientId, filters])

  const loadEntities = async () => {
    try {
      const params = new URLSearchParams()
      if (filters.entityType) params.append('entityType', filters.entityType)
      params.append('isActive', 'true')
      
      const response = await fetch(`/api/clients/${clientId}/audit-hound/entities?${params}`)
      if (response.ok) {
        const data = await response.json()
        setEntities(data.entities || [])
      }
    } catch (err) {
      console.error('Error loading entities:', err)
    }
  }

  const loadFindings = async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      if (filters.status) params.append('status', filters.status)
      if (filters.severity) params.append('severity', filters.severity)
      if (filters.entityType) params.append('entityType', filters.entityType)
      if (filters.entityId) params.append('entityId', filters.entityId)
      if (filters.cycleId) params.append('cycleId', filters.cycleId)

      const response = await fetch(`/api/clients/${clientId}/audit-hound/findings?${params}`)
      if (!response.ok) throw new Error('Failed to load findings')
      const data = await response.json()
      setFindings(data.findings || [])
    } catch (err: any) {
      console.error('Error loading findings:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'remediated':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'in_progress':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
      case 'awaiting_validation':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400'
      case 'waived':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
      default:
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-500'
      case 'high':
        return 'bg-orange-500'
      case 'medium':
        return 'bg-yellow-500'
      case 'low':
        return 'bg-green-500'
      default:
        return 'bg-gray-500'
    }
  }

  const statusColumns = [
    { id: 'open', label: 'Open', color: 'bg-red-50 dark:bg-red-900/10' },
    { id: 'in_progress', label: 'In Progress', color: 'bg-blue-50 dark:bg-blue-900/10' },
    { id: 'awaiting_validation', label: 'Awaiting Validation', color: 'bg-purple-50 dark:bg-purple-900/10' },
    { id: 'remediated', label: 'Remediated', color: 'bg-green-50 dark:bg-green-900/10' },
    { id: 'waived', label: 'Waived', color: 'bg-gray-50 dark:bg-gray-900/10' },
  ]

  const groupedFindings = statusColumns.reduce((acc, col) => {
    acc[col.id] = findings.filter(f => f.status === col.id)
    return acc
  }, {} as Record<string, Finding[]>)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Remediation Tracker</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Track remediation status and evidence for all findings
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('table')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              viewMode === 'table'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Table View
          </button>
          <button
            onClick={() => setViewMode('kanban')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              viewMode === 'kanban'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Board View
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 border border-gray-200 dark:border-gray-700">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="awaiting_validation">Awaiting Validation</option>
            <option value="remediated">Remediated</option>
            <option value="waived">Waived</option>
          </select>
          <select
            value={filters.severity}
            onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
          >
            <option value="">All Severities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <select
            value={filters.entityType}
            onChange={(e) => {
              setFilters({ ...filters, entityType: e.target.value, entityId: '' })
            }}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
          >
            <option value="">All Entity Types</option>
            <option value="company">Company</option>
            <option value="person">People</option>
            <option value="branch">Branches</option>
            <option value="team">Teams</option>
            <option value="dba">DBAs</option>
          </select>
          {filters.entityType && (
            <select
              value={filters.entityId}
              onChange={(e) => setFilters({ ...filters, entityId: e.target.value })}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
            >
              <option value="">All {filters.entityType === 'person' ? 'People' : filters.entityType === 'dba' ? 'DBAs' : filters.entityType === 'branch' ? 'Branches' : filters.entityType === 'team' ? 'Teams' : 'Entities'}</option>
              {entities
                .filter(e => e.entity_type === filters.entityType)
                .map(entity => (
                  <option key={entity.id} value={entity.id}>
                    {entity.name}
                  </option>
                ))}
            </select>
          )}
          {(filters.status || filters.severity || filters.entityType || filters.entityId) && (
            <button
              onClick={() => setFilters({ status: '', severity: '', entityType: '', entityId: '', cycleId: '' })}
              className="px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
          <div className="animate-pulse">Loading findings...</div>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Severity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Entity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Cycle
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Due Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Assigned To
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Updated
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {findings.map((finding) => (
                  <tr key={finding.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`w-3 h-3 rounded-full ${getSeverityColor(finding.severity)}`}></div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-white max-w-md truncate">
                        {finding.description}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      <div>
                        {finding.entity.name}
                        <span className="ml-2 px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 capitalize">
                          {finding.entity.entity_type}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {finding.cycle ? (
                        <div>
                          {formatDate(finding.cycle.cycle_period_start, 'short')} - {formatDate(finding.cycle.cycle_period_end, 'short')}
                          <span className="text-xs text-gray-400 ml-1 capitalize">
                            ({finding.cycle.cycle_type})
                          </span>
                        </div>
                      ) : '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full capitalize ${getStatusColor(finding.status)}`}>
                        {finding.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {finding.remediation_due_date
                        ? formatDate(finding.remediation_due_date)
                        : '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {finding.assigned_to
                        ? `${finding.assigned_to.first_name || ''} ${finding.assigned_to.last_name || ''}`.trim() || finding.assigned_to.email
                        : '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(finding.updated_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-5 gap-4">
          {statusColumns.map((column) => (
            <div key={column.id} className={`${column.color} rounded-lg p-4`}>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
                {column.label} ({groupedFindings[column.id]?.length || 0})
              </h3>
              <div className="space-y-2">
                {groupedFindings[column.id]?.map((finding) => (
                  <div
                    key={finding.id}
                    className="bg-white dark:bg-gray-800 rounded-lg p-3 shadow-sm border border-gray-200 dark:border-gray-700"
                  >
                    <div className="flex items-start gap-2 mb-2">
                      <div className={`w-2 h-2 rounded-full mt-1.5 ${getSeverityColor(finding.severity)}`}></div>
                      <p className="text-sm text-gray-900 dark:text-white line-clamp-2 flex-1">
                        {finding.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {finding.entity.name}
                      </p>
                      <span className="px-1.5 py-0.5 text-xs font-medium rounded bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 capitalize">
                        {finding.entity.entity_type}
                      </span>
                    </div>
                    {finding.cycle && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                        Cycle: {formatDate(finding.cycle.cycle_period_start, 'short')} - {formatDate(finding.cycle.cycle_period_end, 'short')}
                      </p>
                    )}
                    {finding.remediation_due_date && (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Due: {formatDate(finding.remediation_due_date, 'short')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

