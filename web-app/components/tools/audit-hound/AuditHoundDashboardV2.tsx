'use client'

import React, { useState, useEffect } from 'react'
import { 
  TrendingUp, 
  AlertCircle, 
  CheckCircle2, 
  Calendar, 
  Download,
  Users,
  Building2,
  Network
} from 'lucide-react'
import ExportExamPackageModal from './ExportExamPackageModal'

interface AuditHoundDashboardV2Props {
  clientId: string
  onEntityClick?: (entityId: string) => void
  clientName?: string
}

export default function AuditHoundDashboardV2({ clientId, onEntityClick, clientName = 'Client' }: AuditHoundDashboardV2Props) {
  const [dashboardData, setDashboardData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showExportModal, setShowExportModal] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState<string | null>(null)

  useEffect(() => {
    // Auto-sync entities on mount
    syncEntities()
    loadDashboardData()
  }, [clientId])

  const syncEntities = async () => {
    try {
      setIsSyncing(true)
      setSyncMessage(null)
      const response = await fetch(`/api/clients/${clientId}/audit-hound/entities/sync`, {
        method: 'POST',
      })
      const data = await response.json()
      if (data.success) {
        setSyncMessage(`Synced ${data.synced} entities from Client Profile`)
        // Reload dashboard data after sync
        setTimeout(() => {
          loadDashboardData()
        }, 500)
      } else {
        setSyncMessage('Sync completed with some errors')
      }
    } catch (err) {
      console.error('Entity sync error:', err)
      setSyncMessage('Failed to sync entities')
    } finally {
      setIsSyncing(false)
      setTimeout(() => setSyncMessage(null), 5000)
    }
  }

  const loadDashboardData = async () => {
    try {
      setIsLoading(true)
      // Add cache-busting timestamp to ensure fresh data
      const response = await fetch(`/api/clients/${clientId}/audit-hound/dashboard-v2?t=${Date.now()}`)
      if (!response.ok) {
        throw new Error('Failed to load dashboard data')
      }
      const data = await response.json()
      setDashboardData(data)
      setError(null)
    } catch (err: any) {
      console.error('Error loading dashboard:', err)
      setError(err.message || 'Failed to load dashboard data')
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500 dark:text-gray-400">Loading dashboard...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
        <p className="text-red-800 dark:text-red-400">{error}</p>
      </div>
    )
  }

  const { summary, coverage, findingsOverview, topAtRiskEntities } = dashboardData || {}

  return (
    <div className="space-y-6">
      {/* Sync Status Banner */}
      {syncMessage && (
        <div className={`p-4 rounded-lg border ${
          syncMessage.includes('Failed') 
            ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-800 dark:text-red-400'
            : 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-800 dark:text-green-400'
        }`}>
          {syncMessage}
        </div>
      )}

      {/* Instructions Banner */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-1">
              Getting Started with AuditHound
            </h3>
            <p className="text-sm text-blue-800 dark:text-blue-400">
              Click on <strong>People</strong>, <strong>Branding & DBAs</strong>, or <strong>Branches & Teams</strong> tabs above to view entities and their Compliance Passports. 
              Entities are automatically synced from your Client Profile.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={syncEntities}
              disabled={isSyncing}
              className="px-4 py-2 text-sm font-medium text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/40 hover:bg-blue-200 dark:hover:bg-blue-900/60 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSyncing ? 'Syncing...' : 'Sync Entities'}
            </button>
            <button
              onClick={loadDashboardData}
              disabled={isLoading}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-900/40 hover:bg-gray-200 dark:hover:bg-gray-900/60 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>
      </div>

      {/* Top KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Compliance Score</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {summary?.complianceScore ?? 100}
              </p>
            </div>
            <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Open Findings</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {summary?.openFindings ?? 0}
              </p>
            </div>
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Remediated</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {summary?.remediatedPercentage ?? 0}%
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {summary?.remediatedFindings ?? 0} of {summary?.totalFindings ?? 0}
              </p>
            </div>
            <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Last Cycle</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white mt-2">
                {summary?.lastCycle?.label ?? 'No cycles'}
              </p>
              {summary?.lastCycle && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {new Date(summary.lastCycle.periodStart).toLocaleDateString()} - {new Date(summary.lastCycle.periodEnd).toLocaleDateString()}
                </p>
              )}
            </div>
            <div className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-900/20 flex items-center justify-center">
              <Calendar className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Coverage Section */}
      {coverage && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Coverage This Period</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-4">
              <Users className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">People</p>
                <p className="text-xl font-semibold text-gray-900 dark:text-white">
                  {coverage.peopleReviewed ?? 0} / {coverage.peopleTotal ?? 0}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Building2 className="w-8 h-8 text-green-600 dark:text-green-400" />
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">DBAs</p>
                <p className="text-xl font-semibold text-gray-900 dark:text-white">
                  {coverage.dbasReviewed ?? 0} / {coverage.dbasTotal ?? 0}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Network className="w-8 h-8 text-purple-600 dark:text-purple-400" />
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Branches & Teams</p>
                <p className="text-xl font-semibold text-gray-900 dark:text-white">
                  {coverage.branchesReviewed ?? 0} / {coverage.branchesTotal ?? 0}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top At-Risk Entities */}
      {topAtRiskEntities && topAtRiskEntities.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Top At-Risk Entities</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Entity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Risk Score</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Open Findings</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Last Reviewed</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {topAtRiskEntities.map((entity: any) => (
                  <tr key={entity.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {entity.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 capitalize">
                        {entity.entityType}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      <span className={`font-semibold ${
                        entity.riskScore >= 80 ? 'text-green-600 dark:text-green-400' :
                        entity.riskScore >= 60 ? 'text-yellow-600 dark:text-yellow-400' :
                        'text-red-600 dark:text-red-400'
                      }`}>
                        {entity.riskScore}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {entity.openFindings}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {entity.lastReviewed ? new Date(entity.lastReviewed).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      {onEntityClick && (
                        <button
                          onClick={() => onEntityClick(entity.id)}
                          className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium"
                        >
                          View Passport
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Coverage Heat Map */}
      {coverage && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Coverage Heat Map</h3>
          <div className="overflow-x-auto">
            <div className="min-w-full">
              <div className="grid grid-cols-1 gap-4">
                {/* Simplified heat map - shows coverage by entity type */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-900 rounded">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">People</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500"
                          style={{ width: `${coverage.peopleTotal > 0 ? (coverage.peopleReviewed / coverage.peopleTotal) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-600 dark:text-gray-400 w-20 text-right">
                        {coverage.peopleReviewed} / {coverage.peopleTotal}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-900 rounded">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">DBAs</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500"
                          style={{ width: `${coverage.dbasTotal > 0 ? (coverage.dbasReviewed / coverage.dbasTotal) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-600 dark:text-gray-400 w-20 text-right">
                        {coverage.dbasReviewed} / {coverage.dbasTotal}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-900 rounded">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Branches & Teams</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500"
                          style={{ width: `${coverage.branchesTotal > 0 ? (coverage.branchesReviewed / coverage.branchesTotal) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-600 dark:text-gray-400 w-20 text-right">
                        {coverage.branchesReviewed} / {coverage.branchesTotal}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Links */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Links</h3>
        <div className="flex flex-wrap gap-4">
          <button
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            Download Exam Package
          </button>
          <button className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
            View All Open Findings
          </button>
          <button className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
            View Overdue Reviews
          </button>
        </div>
      </div>

      {/* Export Modal */}
      {showExportModal && (
        <ExportExamPackageModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          clientId={clientId}
          clientName={clientName}
        />
      )}
    </div>
  )
}

