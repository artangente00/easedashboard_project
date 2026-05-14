'use client'

import React, { useState, useEffect } from 'react'
import { Plus, FileText, Download, Eye, Calendar, User, Filter, X } from 'lucide-react'
// Date formatting helper
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

interface Report {
  id: string
  title: string
  report_type: string
  file_url: string
  notes: string | null
  uploaded_at: string
  cycle: {
    id: string
    cycle_period_start: string
    cycle_period_end: string
    cycle_type: string
  } | null
  entity: {
    id: string
    name: string
    entity_type: string
  } | null
  uploaded_by: {
    id: string
    first_name: string | null
    last_name: string | null
    email: string
  }
}

interface ReportsAndPDFsViewProps {
  clientId: string
}

export default function ReportsAndPDFsView({ clientId }: ReportsAndPDFsViewProps) {
  const [reports, setReports] = useState<Report[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [filters, setFilters] = useState({
    cycleId: '',
    reportType: '',
    entityType: '',
    entityId: '',
  })
  const [entities, setEntities] = useState<Array<{ id: string; name: string; entity_type: string }>>([])
  const [cycles, setCycles] = useState<Array<{ id: string; cycle_period_start: string; cycle_period_end: string; cycle_type: string }>>([])

  useEffect(() => {
    loadEntities()
    loadCycles()
    loadReports()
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

  const loadCycles = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}/audit-hound/cycles`)
      if (response.ok) {
        const data = await response.json()
        setCycles(data.cycles || [])
      }
    } catch (err) {
      console.error('Error loading cycles:', err)
    }
  }

  const loadReports = async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      if (filters.cycleId) params.append('cycleId', filters.cycleId)
      if (filters.reportType) params.append('reportType', filters.reportType)
      if (filters.entityId) params.append('entityId', filters.entityId)
      if (filters.entityType) params.append('entityType', filters.entityType)

      const response = await fetch(`/api/clients/${clientId}/audit-hound/reports?${params}`)
      if (!response.ok) throw new Error('Failed to load reports')
      const data = await response.json()
      setReports(data.reports || [])
    } catch (err: any) {
      console.error('Error loading reports:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDownload = (report: Report) => {
    window.open(report.file_url, '_blank')
  }

  return (
    <div className="space-y-6">
      {/* Header with Upload Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Reports & PDFs</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage audit report PDFs and documentation
          </p>
        </div>
        <button
          onClick={() => setShowUploadModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Upload Audit Report
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Filters:</span>
          </div>
          <select
            value={filters.reportType}
            onChange={(e) => setFilters({ ...filters, reportType: e.target.value })}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
          >
            <option value="">All Report Types</option>
            <option value="full_cycle">Full Cycle</option>
            <option value="targeted">Targeted</option>
            <option value="manual">Manual</option>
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
          {(filters.cycleId || filters.reportType || filters.entityId || filters.entityType) && (
            <button
              onClick={() => setFilters({ cycleId: '', reportType: '', entityId: '', entityType: '' })}
              className="inline-flex items-center gap-1 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Reports Table */}
      {isLoading ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
          <div className="animate-pulse">Loading reports...</div>
        </div>
      ) : reports.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
          <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">No reports found</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Title
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Cycle
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Entity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Uploaded By
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Uploaded At
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {reports.map((report) => (
                  <tr key={report.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {report.title}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 capitalize">
                        {report.report_type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {report.cycle ? (
                        <div>
                          {formatDate(report.cycle.cycle_period_start)} -{' '}
                          {formatDate(report.cycle.cycle_period_end)}
                        </div>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {report.entity ? (
                        <div>
                          {report.entity.name}
                          <span className="text-xs text-gray-400 ml-1 capitalize">
                            ({report.entity.entity_type})
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {report.uploaded_by.first_name || report.uploaded_by.last_name
                        ? `${report.uploaded_by.first_name || ''} ${report.uploaded_by.last_name || ''}`.trim()
                        : report.uploaded_by.email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(report.uploaded_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleDownload(report)}
                          className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                          title="View/Download"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                        <a
                          href={report.file_url}
                          download
                          className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                          title="Download"
                        >
                          <Download className="w-5 h-5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload Modal - Placeholder */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full mx-4 p-6">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Upload Audit Report
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Upload functionality will be implemented with file upload form.
            </p>
            <button
              onClick={() => setShowUploadModal(false)}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

