'use client'

import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import ToolCard from './ToolCard'
import ToolDetailView from './ToolDetailView'

export interface ComplianceTool {
  id: string
  name: string
  icon: string
  color: string
  description: string
}

const tools: ComplianceTool[] = [
  {
    id: 'bsa-risk',
    name: 'BSA Risk Assessment',
    icon: 'Shield',
    color: 'blue',
    description: 'Bank Secrecy Act risk assessment and compliance tracking',
  },
  {
    id: 'policy-management',
    name: 'Policy Management',
    icon: 'FileText',
    color: 'green',
    description: 'Manage and track compliance policies and procedures',
  },
  {
    id: 'audit-tracker',
    name: 'Audit Tracker',
    icon: 'ClipboardCheck',
    color: 'orange',
    description: 'Track audits, findings, and remediation activities',
  },
  {
    id: 'training',
    name: 'Training Management',
    icon: 'GraduationCap',
    color: 'purple',
    description: 'Compliance training schedules and completion tracking',
  },
  {
    id: 'incident-reporting',
    name: 'Incident Reporting',
    icon: 'AlertTriangle',
    color: 'red',
    description: 'Report and track compliance incidents and violations',
  },
  {
    id: 'vendor-management',
    name: 'Vendor Management',
    icon: 'Building2',
    color: 'teal',
    description: 'Third-party vendor risk assessment and due diligence',
  },
  {
    id: 'document-control',
    name: 'Document Control',
    icon: 'Folder',
    color: 'indigo',
    description: 'Version control and management of compliance documents',
  },
  {
    id: 'reporting',
    name: 'Reports & Analytics',
    icon: 'BarChart',
    color: 'pink',
    description: 'Generate compliance reports and analytics dashboards',
  },
  {
    id: 'simple-browser',
    name: 'Simple Browser',
    icon: 'Globe',
    color: 'cyan',
    description: 'Browse the web for compliance research and resources',
  },
]

export default function ComplianceHubView() {
  const [selectedTool, setSelectedTool] = useState<ComplianceTool | null>(null)

  if (selectedTool) {
    return <ToolDetailView tool={selectedTool} onBack={() => setSelectedTool(null)} />
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full mb-6">
            <ShieldCheck className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-3">
            Audit Suite
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-400">
            Centralized compliance management platform
          </p>
        </div>

        {/* Tools Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} onClick={() => setSelectedTool(tool)} />
          ))}
        </div>
      </div>
    </div>
  )
}

