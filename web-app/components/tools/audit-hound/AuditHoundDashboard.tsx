'use client'

import React, { useState, useEffect } from 'react'
import { 
  TrendingUp, 
  AlertCircle, 
  CheckCircle2, 
  Calendar, 
  FileText, 
  Download,
  ExternalLink 
} from 'lucide-react'
// Date formatting helper
const formatDate = (dateString: string, format: 'short' | 'long' = 'short') => {
  const date = new Date(dateString)
  if (format === 'long') {
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

interface DashboardData {
  summary: {
    complianceScore: number
    totalFindings: number
    openFindings: number
    remediatedFindings: number
    remediatedPercentage: number
    latestCycle: {
      id: string
      periodStart: string
      periodEnd: string
      cycleType: string
    } | null
    latestReport: {
      id: string
      title: string
      uploadedAt: string
      cycle: any
    } | null
  }
  findingsBySeverity: {
    low: number
    medium: number
    high: number
    critical: number
  }
  findingsByStatus: {
    open: number
    in_progress: number
    awaiting_validation: number
    remediated: number
    waived: number
  }
  findingsPerCycle: Array<{
    cycleId: string
    cyclePeriodStart: string
    cyclePeriodEnd: string
    cycleType: string
    totalFindings: number
    bySeverity: any
    byStatus: any
  }>
  heatMapData: Array<{
    entityId: string
    entityName: string
    entityType: string
    findings: {
      low: number
      medium: number
      high: number
      critical: number
    }
  }>
  topEntities: Array<{
    entityId: string
    entityName: string
    entityType: string
    totalFindings: number
    openFindings: number
    inProgressFindings: number
    remediatedFindings: number
  }>
}

interface AuditHoundDashboardProps {
  clientId: string
}

export default function AuditHoundDashboard({ clientId }: AuditHoundDashboardProps) {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Auto-sync entities from Client Profile on mount
    syncEntities()
    loadDashboardData()
  }, [clientId])

  const syncEntities = async () => {
    try {
      // Silently sync entities - don't show errors to user
      await fetch(`/api/clients/${clientId}/audit-hound/entities/sync`, {
        method: 'POST',
      })
    } catch (err) {
      // Silently fail - entities might already be synced
      console.log('Entity sync:', err)
    }
  }

  const loadDashboardData = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/clients/${clientId}/audit-hound/dashboard`)
      if (!response.ok) {
        throw new Error('Failed to load dashboard data')
      }
      const data = await response.json()
      setDashboardData(data)
    } catch (err: any) {
      console.error('Error loading dashboard:', err)
      setError(err.message || 'Failed to load dashboard data')
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mx-auto mb-4"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mx-auto"></div>
        </div>
      </div>
    )
  }

  if (error || !dashboardData) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
        <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
        <p className="text-gray-600 dark:text-gray-400">
          {error || 'Failed to load dashboard data'}
        </p>
      </div>
    )
  }

  const { summary, findingsBySeverity, findingsByStatus, findingsPerCycle, heatMapData, topEntities } = dashboardData

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Compliance Score</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {summary.complianceScore}
              </p>
            </div>
            <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
              <TrendingUp className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Open Findings</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {summary.openFindings}
              </p>
            </div>
            <div className="p-3 bg-red-100 dark:bg-red-900/20 rounded-lg">
              <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Remediated</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {summary.remediatedFindings}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {summary.remediatedPercentage}% of total
              </p>
            </div>
            <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg">
              <CheckCircle2 className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Last Cycle</p>
              {summary.latestCycle ? (
                <>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white mt-2">
                    {formatDate(summary.latestCycle.periodStart)} - {formatDate(summary.latestCycle.periodEnd, 'long')}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 capitalize">
                    {summary.latestCycle.cycleType}
                  </p>
                </>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">No cycles yet</p>
              )}
            </div>
            <div className="p-3 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
              <Calendar className="w-8 h-8 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Links</h3>
        <div className="flex flex-wrap gap-3">
          {summary.latestReport && (
            <a
              href={`/clients/${clientId}/services/audit-hound?tab=reports&reportId=${summary.latestReport.id}`}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
            >
              <FileText className="w-4 h-4" />
              View Latest Report
            </a>
          )}
          <button
            onClick={() => {
              // TODO: Implement export functionality
              alert('Export functionality coming soon')
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
          >
            <Download className="w-4 h-4" />
            Download Exam Package
          </button>
          <a
            href={`/clients/${clientId}/services/audit-hound?tab=remediation`}
            className="inline-flex items-center gap-2 px-4 py-2 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            Go to Remediation Tracker
          </a>
        </div>
      </div>

      {/* Findings by Severity Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Findings by Severity</h3>
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: 'Low', value: findingsBySeverity.low, color: 'bg-green-500' },
            { label: 'Medium', value: findingsBySeverity.medium, color: 'bg-yellow-500' },
            { label: 'High', value: findingsBySeverity.high, color: 'bg-orange-500' },
            { label: 'Critical', value: findingsBySeverity.critical, color: 'bg-red-500' },
          ].map((item) => (
            <div key={item.label} className="text-center">
              <div className={`h-32 ${item.color} rounded-lg flex items-center justify-center mb-2`}>
                <span className="text-3xl font-bold text-white">{item.value}</span>
              </div>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Findings by Status */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Findings by Status</h3>
        <div className="space-y-3">
          {Object.entries(findingsByStatus).map(([status, count]) => (
            <div key={status} className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 capitalize">
                {status.replace('_', ' ')}
              </span>
              <div className="flex items-center gap-3">
                <div className="w-48 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full"
                    style={{ width: `${summary.totalFindings > 0 ? (count / summary.totalFindings) * 100 : 0}%` }}
                  ></div>
                </div>
                <span className="text-sm font-semibold text-gray-900 dark:text-white w-12 text-right">
                  {count}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top Entities by Findings */}
      {topEntities && topEntities.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Top Entities by Findings
          </h3>
          <div className="space-y-3">
            {topEntities.map((entity) => (
              <div
                key={entity.entityId}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                onClick={() => {
                  // Navigate to Findings Archive filtered by this entity
                  window.location.href = `/clients/${clientId}/services/audit-hound?tab=findings&entityId=${entity.entityId}`
                }}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 dark:text-white">
                      {entity.entityName}
                    </span>
                    <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 capitalize">
                      {entity.entityType}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    <span className="font-semibold text-red-600 dark:text-red-400">{entity.openFindings}</span> open
                  </span>
                  <span className="text-gray-600 dark:text-gray-400">
                    <span className="font-semibold text-green-600 dark:text-green-400">{entity.remediatedFindings}</span> remediated
                  </span>
                  <span className="text-gray-500 dark:text-gray-400">
                    {entity.totalFindings} total
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Heat Map Preview */}
      {heatMapData.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Findings by Entity & Severity
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-2 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Entity</th>
                  <th className="text-center py-2 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Low</th>
                  <th className="text-center py-2 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Medium</th>
                  <th className="text-center py-2 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">High</th>
                  <th className="text-center py-2 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Critical</th>
                </tr>
              </thead>
              <tbody>
                {heatMapData.slice(0, 10).map((entity) => (
                  <tr key={entity.entityId} className="border-b border-gray-100 dark:border-gray-800">
                    <td className="py-2 px-4 text-sm text-gray-900 dark:text-white">
                      {entity.entityName}
                      <span className="text-xs text-gray-500 dark:text-gray-400 ml-2 capitalize">
                        ({entity.entityType})
                      </span>
                    </td>
                    <td className="text-center py-2 px-4">
                      <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                        entity.findings.low > 0 ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' : 'text-gray-400'
                      }`}>
                        {entity.findings.low}
                      </span>
                    </td>
                    <td className="text-center py-2 px-4">
                      <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                        entity.findings.medium > 0 ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' : 'text-gray-400'
                      }`}>
                        {entity.findings.medium}
                      </span>
                    </td>
                    <td className="text-center py-2 px-4">
                      <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                        entity.findings.high > 0 ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400' : 'text-gray-400'
                      }`}>
                        {entity.findings.high}
                      </span>
                    </td>
                    <td className="text-center py-2 px-4">
                      <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                        entity.findings.critical > 0 ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' : 'text-gray-400'
                      }`}>
                        {entity.findings.critical}
                      </span>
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

