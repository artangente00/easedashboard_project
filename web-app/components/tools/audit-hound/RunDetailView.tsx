'use client'

import React, { useState, useEffect } from 'react'
import { 
  X, Calendar, FileText, AlertCircle, CheckCircle2, TrendingUp, Download, Eye, 
  Edit, Plus, Upload, Globe, Facebook, Instagram, Linkedin, Twitter, Youtube,
  Clock, User, Activity
} from 'lucide-react'
import FindingDetailDrawer from './FindingDetailDrawer'
import EditRunModal from './EditRunModal'
import AttachReportModal from './AttachReportModal'
import AddFindingModal from './AddFindingModal'

interface RunDetailViewProps {
  clientId: string
  runId: string
  onClose: () => void
  isInternalUser?: boolean
}

export default function RunDetailView({ clientId, runId, onClose, isInternalUser = false }: RunDetailViewProps) {
  const [runData, setRunData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedFinding, setSelectedFinding] = useState<any>(null)
  const [showEditRunModal, setShowEditRunModal] = useState(false)
  const [showAttachReportModal, setShowAttachReportModal] = useState(false)
  const [showAddFindingModal, setShowAddFindingModal] = useState(false)
  const [filterSeverity, setFilterSeverity] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const [filterPlatform, setFilterPlatform] = useState<string>('all')

  useEffect(() => {
    loadRunData()
  }, [clientId, runId])

  const loadRunData = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/clients/${clientId}/audit-hound/runs/${runId}`)
      if (!response.ok) throw new Error('Failed to load run data')
      const data = await response.json()
      setRunData(data.run)
    } catch (err: any) {
      console.error('Error loading run data:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const getPlatformIcon = (platform: string) => {
    const icons: Record<string, any> = {
      website: Globe,
      facebook: Facebook,
      instagram: Instagram,
      linkedin: Linkedin,
      twitter: Twitter,
      youtube: Youtube,
    }
    return icons[platform.toLowerCase()] || Globe
  }

  if (isLoading) {
    return (
      <div className="text-center py-12 text-gray-500 dark:text-gray-400">
        Loading run details...
      </div>
    )
  }

  if (!runData) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
        <p className="text-red-800 dark:text-red-400">Failed to load run details</p>
      </div>
    )
  }

  const { entity, cycle, findings, reports, _count } = runData
  
  // Calculate metrics
  const openFindings = findings.filter((f: any) => f.status !== 'remediated' && f.status !== 'waived')
  const remediatedFindings = findings.filter((f: any) => f.status === 'remediated')
  const overdueFindings = findings.filter((f: any) => {
    if (!f.remediation_due_date) return false
    const dueDate = new Date(f.remediation_due_date)
    return dueDate < new Date() && f.status !== 'remediated' && f.status !== 'waived'
  })

  // Filter findings
  const filteredFindings = findings.filter((f: any) => {
    if (filterSeverity !== 'all' && f.severity !== filterSeverity) return false
    if (filterStatus !== 'all' && f.status !== filterStatus) return false
    if (filterCategory !== 'all' && f.category !== filterCategory) return false
    if (filterPlatform !== 'all' && f.platform !== filterPlatform) return false
    return true
  })

  // Get unique platforms and categories for filters
  const platforms = Array.from(new Set(findings.map((f: any) => f.platform).filter(Boolean))) as string[]
  const categories = Array.from(new Set(findings.map((f: any) => f.category).filter(Boolean))) as string[]

  // Status counts for remediation snapshot
  const statusCounts = {
    open: findings.filter((f: any) => f.status === 'open').length,
    in_progress: findings.filter((f: any) => f.status === 'in_progress').length,
    awaiting_validation: findings.filter((f: any) => f.status === 'awaiting_validation').length,
    remediated: remediatedFindings.length,
    waived: findings.filter((f: any) => f.status === 'waived').length,
  }

  const remediatedPercentage = findings.length > 0 
    ? Math.round((remediatedFindings.length / findings.length) * 100)
    : 0

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-7xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 z-10">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {runData.run_label}
                </h2>
                <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                  runData.status === 'validated' ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' :
                  runData.status === 'completed' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400' :
                  runData.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' :
                  runData.status === 'queued' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400' :
                  'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
                }`}>
                  {runData.status.replace('_', ' ')}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                <span className="font-medium text-gray-900 dark:text-white">{entity.name}</span>
                <span className="capitalize">{entity.entity_type}</span>
                <span>•</span>
                <span className="capitalize">{runData.run_type.replace('_', ' ')}</span>
                {cycle && (
                  <>
                    <span>•</span>
                    <span>{cycle.label}</span>
                  </>
                )}
                {runData.run_date && (
                  <>
                    <span>•</span>
                    <span>{new Date(runData.run_date).toLocaleDateString()}</span>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isInternalUser && (
                <>
                  <button
                    onClick={() => setShowEditRunModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors text-sm"
                  >
                    <Edit className="w-4 h-4" />
                    Edit Run
                  </button>
                  <button
                    onClick={() => setShowAttachReportModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                  >
                    <Upload className="w-4 h-4" />
                    Attach Report
                  </button>
                  <button
                    onClick={() => setShowAddFindingModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Add Finding
                  </button>
                </>
              )}
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Summary Metrics Row */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">Items Reviewed</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {runData.total_items_reviewed ?? '—'}
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Findings</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {_count.findings}
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">Open Findings</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {openFindings.length}
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">Remediated</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {remediatedFindings.length}
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">Overdue</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
                {overdueFindings.length}
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">Last Updated</p>
              <p className="text-sm font-medium text-gray-900 dark:text-white mt-1">
                {new Date(runData.updated_at).toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* Section A: Scope & Coverage */}
          {runData.scope_summary || runData.platforms_covered || runData.urls_reviewed ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Scope & Coverage</h3>
              
              {runData.scope_summary && (
                <p className="text-gray-700 dark:text-gray-300 mb-4">{runData.scope_summary}</p>
              )}

              {runData.platforms_covered && Array.isArray(runData.platforms_covered) && runData.platforms_covered.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">Platforms Covered</p>
                  <div className="flex flex-wrap gap-2">
                    {runData.platforms_covered.map((platform: string) => {
                      const Icon = getPlatformIcon(platform)
                      return (
                        <span
                          key={platform}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-400 rounded-full text-sm"
                        >
                          <Icon className="w-4 h-4" />
                          {platform}
                        </span>
                      )
                    })}
                  </div>
                </div>
              )}

              {runData.urls_reviewed && Array.isArray(runData.urls_reviewed) && runData.urls_reviewed.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">URLs Reviewed</p>
                  <div className="space-y-1">
                    {runData.urls_reviewed.slice(0, 5).map((url: string, idx: number) => (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block text-sm text-blue-600 dark:text-blue-400 hover:underline truncate"
                      >
                        {url}
                      </a>
                    ))}
                    {runData.urls_reviewed.length > 5 && (
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        +{runData.urls_reviewed.length - 5} more URLs
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {/* Section B: Reports & Files */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Reports & Files</h3>
              {isInternalUser && (
                <button
                  onClick={() => setShowAttachReportModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Attach Report
                </button>
              )}
            </div>
            {reports.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                No reports attached to this run.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Title</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Report Type</th>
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

          {/* Section C: Findings for This Run */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Findings for This Run ({filteredFindings.length})
              </h3>
              {isInternalUser && (
                <button
                  onClick={() => setShowAddFindingModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Finding
                </button>
              )}
            </div>

            {/* Filters */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <select
                value={filterSeverity}
                onChange={(e) => setFilterSeverity(e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
              >
                <option value="all">All Severities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="awaiting_validation">Awaiting Validation</option>
                <option value="remediated">Remediated</option>
                <option value="waived">Waived</option>
              </select>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
              >
                <option value="all">All Categories</option>
                {categories.map((cat: string) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <select
                value={filterPlatform}
                onChange={(e) => setFilterPlatform(e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
              >
                <option value="all">All Platforms</option>
                {platforms.map((plat: string) => (
                  <option key={plat} value={plat}>{plat}</option>
                ))}
              </select>
            </div>

            {filteredFindings.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                No findings match the selected filters.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Severity</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Category</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Description</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Platform</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Due Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Assigned To</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Last Updated</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {filteredFindings.map((finding: any) => (
                      <tr key={finding.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                            finding.severity === 'critical' ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' :
                            finding.severity === 'high' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400' :
                            finding.severity === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' :
                            'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
                          }`}>
                            {finding.severity}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {finding.category}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {finding.finding_type || '—'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                          <p className="line-clamp-2 max-w-xs">{finding.description}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {finding.platform || '—'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                            finding.status === 'remediated' ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' :
                            finding.status === 'in_progress' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400' :
                            finding.status === 'awaiting_validation' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' :
                            finding.status === 'waived' ? 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400' :
                            'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                          }`}>
                            {finding.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {finding.remediation_due_date 
                            ? new Date(finding.remediation_due_date).toLocaleDateString()
                            : '—'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {finding.assigned_to?.first_name && finding.assigned_to?.last_name
                            ? `${finding.assigned_to.first_name} ${finding.assigned_to.last_name}`
                            : '—'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {new Date(finding.updated_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                          <button
                            onClick={() => setSelectedFinding(finding)}
                            className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium inline-flex items-center gap-1"
                          >
                            <Eye className="w-4 h-4" />
                            Open
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section D: Remediation Snapshot */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Remediation Snapshot</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Open</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{statusCounts.open}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">In Progress</p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">{statusCounts.in_progress}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Awaiting Validation</p>
                <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400 mt-1">{statusCounts.awaiting_validation}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Remediated</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">{statusCounts.remediated}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Waived</p>
                <p className="text-2xl font-bold text-gray-600 dark:text-gray-400 mt-1">{statusCounts.waived}</p>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Remediation Progress</p>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{remediatedPercentage}%</p>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-green-600 h-2 rounded-full transition-all"
                  style={{ width: `${remediatedPercentage}%` }}
                />
              </div>
            </div>
          </div>

          {/* Section E: Activity Log */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Activity Log</h3>
            <p className="text-gray-500 dark:text-gray-400 text-center py-8">
              Activity log will show actions related to this run (coming soon).
            </p>
          </div>

          {/* Section F: Run Notes & Attachments */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Run Notes & Attachments</h3>
            <p className="text-gray-500 dark:text-gray-400 text-center py-8">
              Run-specific notes and attachments (coming soon).
            </p>
          </div>
        </div>
      </div>

      {/* Finding Detail Drawer */}
      {selectedFinding && (
        <FindingDetailDrawer
          isOpen={!!selectedFinding}
          onClose={() => setSelectedFinding(null)}
          clientId={clientId}
          findingId={selectedFinding.id}
          isInternalUser={isInternalUser}
          onUpdate={loadRunData}
        />
      )}

      {/* Edit Run Modal */}
      {showEditRunModal && (
        <EditRunModal
          isOpen={showEditRunModal}
          onClose={() => setShowEditRunModal(false)}
          clientId={clientId}
          runId={runId}
          runData={runData}
          onSuccess={loadRunData}
        />
      )}

      {/* Attach Report Modal */}
      {showAttachReportModal && (
        <AttachReportModal
          isOpen={showAttachReportModal}
          onClose={() => setShowAttachReportModal(false)}
          clientId={clientId}
          entityId={entity.id}
          runId={runId}
          onSuccess={loadRunData}
        />
      )}

      {/* Add Finding Modal */}
      {showAddFindingModal && (
        <AddFindingModal
          isOpen={showAddFindingModal}
          onClose={() => setShowAddFindingModal(false)}
          clientId={clientId}
          entityId={entity.id}
          runId={runId}
          cycleId={cycle?.id}
          onSuccess={loadRunData}
        />
      )}
    </div>
  )
}
