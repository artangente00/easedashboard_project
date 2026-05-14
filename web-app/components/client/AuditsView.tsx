'use client'

import { useState } from 'react'
import { Plus, Calendar, User, FileText } from 'lucide-react'

interface AuditsViewProps {
  clientId: string
}

interface Audit {
  id: string
  title: string
  date: string
  auditor: string
  status: 'Complete' | 'In Progress' | 'Scheduled'
  findings: number
}

const mockAudits: Audit[] = [
  { id: '1', title: 'Q1 2024 BSA Audit', date: '2024-03-15', auditor: 'John Smith', status: 'Complete', findings: 3 },
  { id: '2', title: 'Q2 2024 BSA Audit', date: '2024-06-20', auditor: 'Jane Doe', status: 'In Progress', findings: 0 },
  { id: '3', title: 'Annual Compliance Review', date: '2024-12-01', auditor: 'TBD', status: 'Scheduled', findings: 0 },
]

const statusColors = {
  Complete: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  'In Progress': 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  Scheduled: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
}

export default function AuditsView({ clientId }: AuditsViewProps) {
  const [audits] = useState<Audit[]>(mockAudits)

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Audits</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">View and manage all audits for this client</p>
        </div>
        <button className="flex items-center gap-2 bg-[#3b82f6] hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors">
          <Plus className="w-5 h-5" />
          New Audit
        </button>
      </div>

      <div className="space-y-4">
        {audits.map((audit) => (
          <div
            key={audit.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 hover:shadow-lg transition-all border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-3">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">{audit.title}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[audit.status]}`}>
                    {audit.status}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                    <Calendar className="w-4 h-4" />
                    <span>{new Date(audit.date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                    <User className="w-4 h-4" />
                    <span>{audit.auditor}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                    <FileText className="w-4 h-4" />
                    <span>{audit.findings} finding{audit.findings !== 1 ? 's' : ''}</span>
                  </div>
                </div>
              </div>
              <button className="px-4 py-2 text-[#3b82f6] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors">
                View Details
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

