'use client'

import { useState } from 'react'
import { BarChart, Download } from 'lucide-react'

const reportTypes = [
  { id: 'overview', name: 'Compliance Overview', icon: BarChart },
  { id: 'risk', name: 'Risk Assessment Summary', icon: BarChart },
  { id: 'audit', name: 'Audit Findings Report', icon: BarChart },
  { id: 'training', name: 'Training Completion', icon: BarChart },
  { id: 'incident', name: 'Incident Summary', icon: BarChart },
  { id: 'vendor', name: 'Vendor Risk Report', icon: BarChart },
]

export default function ReportsAnalyticsView() {
  const [selectedReport, setSelectedReport] = useState(reportTypes[0]!.id)

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Reports & Analytics</h2>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
          Select Report Type
        </label>
        <select
          value={selectedReport}
          onChange={(e) => setSelectedReport(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white mb-6"
        >
          {reportTypes.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </select>

        <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            {reportTypes.find((r) => r.id === selectedReport)?.name}
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            This report provides comprehensive insights into your compliance activities and metrics.
          </p>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>Total Policies: 24</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>Active Audits: 3</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>Open Incidents: 2</span>
            </div>
          </div>
        </div>

        <button className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg transition-colors">
          <Download className="w-5 h-5" />
          Generate Report
        </button>
      </div>
    </div>
  )
}












