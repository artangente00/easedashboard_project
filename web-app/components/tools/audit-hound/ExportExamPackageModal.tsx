'use client'

import React, { useState, useEffect } from 'react'
import { X, Download, Calendar } from 'lucide-react'

interface ExportExamPackageModalProps {
  isOpen: boolean
  onClose: () => void
  clientId: string
  clientName: string
}

export default function ExportExamPackageModal({ isOpen, onClose, clientId, clientName }: ExportExamPackageModalProps) {
  const [exportType, setExportType] = useState<'all' | 'cycle' | 'dateRange'>('all')
  const [selectedCycleId, setSelectedCycleId] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [cycles, setCycles] = useState<any[]>([])
  const [isExporting, setIsExporting] = useState(false)

  useEffect(() => {
    if (isOpen) {
      loadCycles()
    }
  }, [isOpen, clientId])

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

  const handleExport = async () => {
    setIsExporting(true)
    try {
      const userId = 'current-user-id' // TODO: Get from auth context

      const response = await fetch(`/api/clients/${clientId}/audit-hound/export-exam-package`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cycleId: exportType === 'cycle' ? selectedCycleId : null,
          startDate: exportType === 'dateRange' ? startDate : null,
          endDate: exportType === 'dateRange' ? endDate : null,
          performedByUserId: userId,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to export package')
      }

      const data = await response.json()

      // Download files
      downloadFile(data.entitiesCSV, 'entities.csv', 'text/csv')
      downloadFile(data.runsCSV, 'runs.csv', 'text/csv')
      downloadFile(data.findingsCSV, 'findings.csv', 'text/csv')
      downloadFile(JSON.stringify(data.reportsManifest, null, 2), 'reports-manifest.json', 'application/json')
      downloadFile(JSON.stringify(data.summary, null, 2), 'summary.json', 'application/json')

      // TODO: For ZIP creation, implement client-side ZIP using JSZip or similar
      alert('Export complete! Files downloaded individually. ZIP packaging coming soon.')
      onClose()
    } catch (err: any) {
      alert(err.message || 'Failed to export package')
    } finally {
      setIsExporting(false)
    }
  }

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75 dark:bg-gray-900 dark:bg-opacity-75"
          onClick={onClose}
        />

        <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <div className="bg-gray-50 dark:bg-gray-900 px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Export Exam Package</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Generate exam-ready package for {clientName}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="px-6 py-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Export Period
              </label>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="all"
                    checked={exportType === 'all'}
                    onChange={(e) => setExportType(e.target.value as any)}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">All Data</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="cycle"
                    checked={exportType === 'cycle'}
                    onChange={(e) => setExportType(e.target.value as any)}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Specific Cycle</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="dateRange"
                    checked={exportType === 'dateRange'}
                    onChange={(e) => setExportType(e.target.value as any)}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Date Range</span>
                </label>
              </div>
            </div>

            {exportType === 'cycle' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Select Cycle
                </label>
                <select
                  value={selectedCycleId}
                  onChange={(e) => setSelectedCycleId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  required
                >
                  <option value="">Select a cycle</option>
                  {cycles.map((cycle) => (
                    <option key={cycle.id} value={cycle.id}>
                      {cycle.label || `${cycle.cycle_type} ${new Date(cycle.cycle_period_start).getFullYear()}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {exportType === 'dateRange' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    required
                  />
                </div>
              </div>
            )}

            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
              <p className="text-sm text-blue-800 dark:text-blue-400">
                The export package will include:
              </p>
              <ul className="text-sm text-blue-700 dark:text-blue-300 mt-2 list-disc list-inside">
                <li>Entities CSV</li>
                <li>Runs CSV</li>
                <li>Findings CSV</li>
                <li>Reports manifest (JSON)</li>
                <li>Summary document (JSON)</li>
              </ul>
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-900 px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
            <button
              onClick={handleExport}
              disabled={isExporting || (exportType === 'cycle' && !selectedCycleId) || (exportType === 'dateRange' && (!startDate || !endDate))}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              {isExporting ? 'Exporting...' : 'Export Package'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}





