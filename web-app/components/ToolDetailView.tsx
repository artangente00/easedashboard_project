'use client'

import { ComplianceTool } from './ComplianceHubView'
import { ArrowLeft } from 'lucide-react'
import BSARiskAssessmentView from './tools/BSARiskAssessmentView'
import PolicyManagementView from './tools/PolicyManagementView'
import AuditTrackerView from './tools/AuditTrackerView'
import TrainingManagementView from './tools/TrainingManagementView'
import IncidentReportingView from './tools/IncidentReportingView'
import VendorManagementView from './tools/VendorManagementView'
import DocumentControlView from './tools/DocumentControlView'
import ReportsAnalyticsView from './tools/ReportsAnalyticsView'
import SimpleBrowserView from './tools/SimpleBrowserView'

interface ToolDetailViewProps {
  tool: ComplianceTool
  onBack: () => void
}

export default function ToolDetailView({ tool, onBack }: ToolDetailViewProps) {
  const renderTool = () => {
    switch (tool.id) {
      case 'bsa-risk':
        return <BSARiskAssessmentView />
      case 'policy-management':
        return <PolicyManagementView clientId={''} />
      case 'audit-tracker':
        return <AuditTrackerView />
      case 'training':
        return <TrainingManagementView />
      case 'incident-reporting':
        return <IncidentReportingView />
      case 'vendor-management':
        return <VendorManagementView clientId={''} />
      case 'document-control':
        return <DocumentControlView />
      case 'reporting':
        return <ReportsAnalyticsView />
      case 'simple-browser':
        return <SimpleBrowserView />
      default:
        return <div className="p-8 text-center text-gray-600 dark:text-gray-400">Tool not implemented</div>
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-4 py-4">
          <button
            onClick={onBack}
            className="flex items-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Hub
          </button>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mt-4">{tool.name}</h1>
        </div>
      </div>
      <div className="container mx-auto px-4 py-8">{renderTool()}</div>
    </div>
  )
}












