'use client'

import { useState } from 'react'
import { Plus, AlertTriangle } from 'lucide-react'

export default function IncidentReportingView() {
  const [incidents, setIncidents] = useState<any[]>([])

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Incidents</h2>
        <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors">
          <Plus className="w-5 h-5" />
          New Incident
        </button>
      </div>

      {incidents.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow-md">
          <AlertTriangle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">No incidents reported yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Incident items will be rendered here */}
        </div>
      )}
    </div>
  )
}












