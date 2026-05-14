'use client'

import React, { useState, useEffect } from 'react'
import { X, Download, Plus, Calendar, FileText, AlertCircle, CheckCircle2, TrendingUp, Edit } from 'lucide-react'
import NewRunModal from './NewRunModal'
import UpdateRunStatusModal from './UpdateRunStatusModal'
import FindingDetailDrawer from './FindingDetailDrawer'
import RemediationKanban from './RemediationKanban'

interface EntityCompliancePassportProps {
  clientId: string
  entityId: string
  onClose: () => void
  isInternalUser?: boolean
}

export default function EntityCompliancePassport({ clientId, entityId, onClose, isInternalUser = false }: EntityCompliancePassportProps) {
  const [passportData, setPassportData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showNewRunModal, setShowNewRunModal] = useState(false)
  const [selectedRunForUpdate, setSelectedRunForUpdate] = useState<any>(null)
  const [selectedFinding, setSelectedFinding] = useState<any>(null)
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table')

  useEffect(() => {
    loadPassportData()
  }, [clientId, entityId])

  const loadPassportData = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/clients/${clientId}/audit-hound/entities/${entityId}/passport`)
      if (!response.ok) throw new Error('Failed to load passport data')
      const data = await response.json()
      setPassportData(data)
    } catch (err: any) {
      console.error('Error loading passport:', err)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return <div className="text-center py-12 text-gray-500 dark:text-gray-400">Loading entity passport...</div>
  }

  if (!passportData) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
        <p className="text-red-800 dark:text-red-400">Failed to load entity passport</p>
      </div>
    )
  }

  const { entity, summary, runs, reports, findings, riskScores } = passportData

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{entity.name}</h2>
              <span className="px-3 py-1 text-sm font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 capitalize">
                {entity.entity_type}
              </span>
              {entity.role_or_title && (
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {entity.role_or_title}
                </span>
              )}
            </div>
            {entity.primary_urls && Array.isArray(entity.primary_urls) && entity.primary_urls.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {entity.primary_urls.map((url: string, idx: number) => (
                  <a
                    key={idx}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 text-xs font-medium rounded bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                  >
                    {url}
                  </a>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400">Risk Score</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {summary.latestRiskScore?.score ?? '—'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400">Total Runs</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {summary.totalRuns}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400">Open Findings</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {summary.openFindings}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400">Remediated</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {summary.remediatedPercentage}%
            </p>
          </div>
        </div>
      </div>

      {/* Runs / Review History */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Runs / Review History</h3>
          {isInternalUser && (
            <button
              onClick={() => setShowNewRunModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
            >
              <Plus className="w-4 h-4" />
              New Run
            </button>
          )}
        </div>
        {runs.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-8">
            No runs yet for this entity. Click "New Run" to track your first AuditHound scan.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Run Label</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Cycle</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Run Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Findings</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Reports</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {runs.map((run: any) => (
                  <tr key={run.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {run.run_label}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {run.cycle?.label || '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 capitalize">
                      {run.run_type.replace('_', ' ')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        run.status === 'validated' ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' :
                        run.status === 'completed' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400' :
                        run.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' :
                        'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
                      }`}>
                        {run.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {run.run_date ? new Date(run.run_date).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {run._count.findings}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {run._count.reports}
                    </td>
                    {isInternalUser && (
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                        <button
                          onClick={() => setSelectedRunForUpdate(run)}
                          className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 inline-flex items-center gap-1"
                        >
                          <Edit className="w-4 h-4" />
                          Update
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reports */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Reports</h3>
          {isInternalUser && (
            <button className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm">
              <Plus className="w-4 h-4" />
              Upload Report
            </button>
          )}
        </div>
        {reports.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-8">
            No reports uploaded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Title</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Uploaded By</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Uploaded At</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {reports.map((report: any) => (
                  <tr key={report.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {report.title}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 capitalize">
                      {report.report_type.replace('_', ' ')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {report.uploaded_by?.first_name && report.uploaded_by?.last_name
                        ? `${report.uploaded_by.first_name} ${report.uploaded_by.last_name}`
                        : report.uploaded_by?.email || '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(report.uploaded_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <a
                        href={report.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                      >
                        <Download className="w-4 h-4" />
                        Download
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Findings */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Findings for This Entity</h3>
          {findings.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setViewMode('table')}
                className={`px-3 py-1 text-sm rounded-lg ${
                  viewMode === 'table'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                Table
              </button>
              <button
                onClick={() => setViewMode('kanban')}
                className={`px-3 py-1 text-sm rounded-lg ${
                  viewMode === 'kanban'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                Kanban
              </button>
            </div>
          )}
        </div>
        {findings.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-8">
            No findings for this period — no non-compliant items identified in the selected range.
          </p>
        ) : viewMode === 'kanban' ? (
          <RemediationKanban
            findings={findings}
            onFindingClick={setSelectedFinding}
            isInternalUser={isInternalUser}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Severity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Category</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Description</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Cycle</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {findings.map((finding: any) => (
                  <tr key={finding.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full capitalize ${
                        finding.severity === 'critical' ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' :
                        finding.severity === 'high' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400' :
                        finding.severity === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' :
                        'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                      }`}>
                        {finding.severity}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {finding.category}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-white max-w-md truncate">
                      {finding.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full capitalize ${
                        finding.status === 'remediated' ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' :
                        finding.status === 'in_progress' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400' :
                        finding.status === 'awaiting_validation' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400' :
                        'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                      }`}>
                        {finding.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {finding.cycle?.label || '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <button
                        onClick={() => setSelectedFinding(finding)}
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium"
                      >
                        Open Finding
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Risk Trend Chart */}
      {riskScores && riskScores.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Risk Trend</h3>
          <div className="h-64 flex items-end justify-between gap-2">
            {riskScores.slice(0, 12).reverse().map((score: any, idx: number) => {
              const height = (score.score / 100) * 100
              return (
                <div key={score.id} className="flex-1 flex flex-col items-center">
                  <div
                    className="w-full bg-blue-600 dark:bg-blue-500 rounded-t transition-all hover:bg-blue-700 dark:hover:bg-blue-400"
                    style={{ height: `${height}%` }}
                    title={`Score: ${score.score} (${new Date(score.calculated_at).toLocaleDateString()})`}
                  />
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-2 transform -rotate-45 origin-top-left whitespace-nowrap">
                    {score.cycle?.label || new Date(score.calculated_at).toLocaleDateString('en-US', { month: 'short' })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Modals */}
      {showNewRunModal && (
        <NewRunModal
          isOpen={showNewRunModal}
          onClose={() => setShowNewRunModal(false)}
          clientId={clientId}
          entityId={entityId}
          entityName={entity.name}
          onSuccess={loadPassportData}
        />
      )}

      {selectedRunForUpdate && (
        <UpdateRunStatusModal
          isOpen={!!selectedRunForUpdate}
          onClose={() => setSelectedRunForUpdate(null)}
          clientId={clientId}
          runId={selectedRunForUpdate.id}
          currentStatus={selectedRunForUpdate.status}
          onSuccess={() => {
            loadPassportData()
            setSelectedRunForUpdate(null)
          }}
        />
      )}

      {selectedFinding && (
        <FindingDetailDrawer
          isOpen={!!selectedFinding}
          onClose={() => setSelectedFinding(null)}
          clientId={clientId}
          findingId={selectedFinding.id}
          isInternalUser={isInternalUser}
          onUpdate={loadPassportData}
        />
      )}
    </div>
  )
}

