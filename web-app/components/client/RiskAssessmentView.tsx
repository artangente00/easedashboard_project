'use client'

import { useState, useEffect } from 'react'
import { ChevronRight, FileText, AlertCircle, Building2, Hash, Calendar, User, UserCheck, FileText as FileTextIcon, ChevronDown, Image as ImageIcon } from 'lucide-react'
import { useClients } from '@/context/ClientContext'
import ClientLogo from '@/components/client/ClientLogo'

interface RiskAssessmentViewProps {
  clientId: string
}

interface RiskSection {
  id: string
  name: string
  description: string
  riskFactors: RiskFactor[]
  score: number
}

interface RiskFactor {
  id: string
  name: string
  score: number
  notes: string
  attachments: string[]
}

const mockSections: RiskSection[] = [
  {
    id: '1',
    name: 'Program Governance',
    description: 'Assessment of overall compliance program structure and management',
    score: 7.5,
    riskFactors: [
      { id: '1-1', name: 'Board Oversight', score: 8, notes: 'Strong board involvement', attachments: [] },
      { id: '1-2', name: 'Policies & Procedures', score: 7, notes: 'Well documented', attachments: [] },
    ],
  },
  {
    id: '2',
    name: 'CIP/CDD',
    description: 'Customer Identification Program and Customer Due Diligence',
    score: 6.8,
    riskFactors: [
      { id: '2-1', name: 'Customer Identification', score: 7, notes: 'Good verification process', attachments: [] },
      { id: '2-2', name: 'Enhanced Due Diligence', score: 6.5, notes: 'Needs improvement', attachments: [] },
    ],
  },
  {
    id: '3',
    name: 'Monitoring',
    description: 'Transaction monitoring and suspicious activity reporting',
    score: 5.2,
    riskFactors: [
      { id: '3-1', name: 'Transaction Monitoring', score: 5, notes: 'System needs updates', attachments: [] },
      { id: '3-2', name: 'SAR Filing', score: 5.5, notes: 'Timely filing', attachments: [] },
    ],
  },
]

export default function RiskAssessmentView({ clientId }: RiskAssessmentViewProps) {
  const { getClient } = useClients()
  const client = getClient(clientId)
  
  const [selectedSection, setSelectedSection] = useState<RiskSection | null>(null)
  const [selectedFactor, setSelectedFactor] = useState<RiskFactor | null>(null)
  
  // Assessment header information
  const [assessmentInfo, setAssessmentInfo] = useState({
    companyName: client?.name || 'Prestige Worldwide Mortgage',
    nmlsId: client?.nmlsId || '987654',
    assessmentPeriodStart: '01/01/2025',
    assessmentPeriodEnd: '12/31/2025',
    reviewerName: 'Jane Doe',
    reviewerRole: 'Compliance Officer',
    assessmentType: 'Full Annual Review',
  })

  // Update assessment info when client changes
  useEffect(() => {
    if (client) {
      setAssessmentInfo(prev => ({
        ...prev,
        companyName: client.name || prev.companyName,
        nmlsId: client.nmlsId || prev.nmlsId,
      }))
    }
  }, [client])

  const overallScore = mockSections.reduce((sum, section) => sum + section.score, 0) / mockSections.length

  if (selectedFactor) {
    return (
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => setSelectedFactor(null)}
          className="mb-6 text-[#3b82f6] dark:text-blue-400 hover:underline flex items-center gap-2"
        >
          ← Back to {selectedSection?.name}
        </button>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">{selectedFactor.name}</h2>
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Risk Score (0-10)
              </label>
              <input
                type="number"
                min="0"
                max="10"
                step="0.1"
                value={selectedFactor.score}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes</label>
              <textarea
                rows={6}
                value={selectedFactor.notes}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                placeholder="Add notes about this risk factor..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Attachments</label>
              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600 dark:text-gray-400">Drop files here or click to upload</p>
              </div>
            </div>
            <div className="flex gap-4">
              <button className="flex-1 bg-[#3b82f6] hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors font-medium">
                Save Changes
              </button>
              <button className="px-6 py-3 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                Export Report
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (selectedSection) {
    return (
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => setSelectedSection(null)}
          className="mb-6 text-[#3b82f6] dark:text-blue-400 hover:underline flex items-center gap-2"
        >
          ← Back to Overview
        </button>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{selectedSection.name}</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{selectedSection.description}</p>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500 dark:text-gray-400">Section Score:</span>
            <span className="text-2xl font-bold text-[#3b82f6] dark:text-blue-400">{selectedSection.score.toFixed(1)}/10</span>
          </div>
        </div>
        <div className="space-y-4">
          {selectedSection.riskFactors.map((factor) => (
            <div
              key={factor.id}
              onClick={() => setSelectedFactor(factor)}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 hover:shadow-lg transition-all cursor-pointer border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{factor.name}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{factor.notes || 'No notes'}</p>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-500 dark:text-gray-400">Score:</span>
                    <span className="font-semibold text-gray-900 dark:text-white">{factor.score}/10</span>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Assessment Information Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
        {/* Header with Logo */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Assessment Information</h2>
          <div className="w-16 h-16 border border-gray-300 dark:border-gray-600 rounded flex items-center justify-center bg-white dark:bg-gray-800 overflow-hidden flex-shrink-0">
            <ClientLogo
              clientId={clientId}
              fallbackLogo={client?.logo || null}
              alt={`${client?.name || 'Client'} Logo`}
              className="w-full h-full object-contain p-1.5"
            />
          </div>
        </div>
        
        {/* Form Fields */}
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-4">
            {/* Company Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                Company Name
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={assessmentInfo.companyName}
                  onChange={(e) => setAssessmentInfo({ ...assessmentInfo, companyName: e.target.value })}
                  className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>

            {/* NMLS ID */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                NMLS ID
              </label>
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={assessmentInfo.nmlsId}
                  onChange={(e) => setAssessmentInfo({ ...assessmentInfo, nmlsId: e.target.value })}
                  className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>

            {/* Assessment Period */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                Assessment Period
              </label>
              <div className="relative flex items-center gap-2">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 z-10" />
                <input
                  type="text"
                  value={assessmentInfo.assessmentPeriodStart}
                  onChange={(e) => setAssessmentInfo({ ...assessmentInfo, assessmentPeriodStart: e.target.value })}
                  className="flex-1 min-w-0 pl-10 pr-2 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="MM/DD/YYYY"
                />
                <span className="text-gray-400 dark:text-gray-500 text-sm flex-shrink-0">-</span>
                <input
                  type="text"
                  value={assessmentInfo.assessmentPeriodEnd}
                  onChange={(e) => setAssessmentInfo({ ...assessmentInfo, assessmentPeriodEnd: e.target.value })}
                  className="flex-1 min-w-0 pl-2 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="MM/DD/YYYY"
                />
              </div>
            </div>

            {/* Reviewer Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                Reviewer Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={assessmentInfo.reviewerName}
                  onChange={(e) => setAssessmentInfo({ ...assessmentInfo, reviewerName: e.target.value })}
                  className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>

            {/* Reviewer Role */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                Reviewer Role
              </label>
              <div className="relative">
                <UserCheck className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 z-10 pointer-events-none" />
                <select
                  value={assessmentInfo.reviewerRole}
                  onChange={(e) => setAssessmentInfo({ ...assessmentInfo, reviewerRole: e.target.value })}
                  className="w-full pl-10 pr-8 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white appearance-none"
                >
                  <option value="Compliance Officer">Compliance Officer</option>
                  <option value="Senior Compliance Officer">Senior Compliance Officer</option>
                  <option value="Compliance Manager">Compliance Manager</option>
                  <option value="Risk Officer">Risk Officer</option>
                  <option value="Auditor">Auditor</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {/* Assessment Type */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                Assessment Type
              </label>
              <div className="relative">
                <FileTextIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 z-10 pointer-events-none" />
                <select
                  value={assessmentInfo.assessmentType}
                  onChange={(e) => setAssessmentInfo({ ...assessmentInfo, assessmentType: e.target.value })}
                  className="w-full pl-10 pr-8 py-2 text-sm border-2 border-blue-500 dark:border-blue-400 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white appearance-none"
                >
                  <option value="Full Annual Review">Full Annual Review</option>
                  <option value="Interim Review">Interim Review</option>
                  <option value="Targeted Review">Targeted Review</option>
                  <option value="Follow-up Review">Follow-up Review</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Overall Score Card */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg shadow-md p-8 mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Overall Risk Assessment</h2>
            <p className="text-gray-600 dark:text-gray-400">Comprehensive risk evaluation for this client</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Overall Score</p>
            <p className="text-5xl font-bold text-[#3b82f6] dark:text-blue-400">{overallScore.toFixed(1)}/10</p>
          </div>
        </div>
      </div>

      {/* Risk Sections */}
      <div className="space-y-4">
        {mockSections.map((section) => (
          <div
            key={section.id}
            onClick={() => setSelectedSection(section)}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 hover:shadow-lg transition-all cursor-pointer border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-2">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">{section.name}</h3>
                  <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/20 text-[#3b82f6] dark:text-blue-400 rounded-full text-sm font-medium">
                    {section.score.toFixed(1)}/10
                  </span>
                </div>
                <p className="text-gray-600 dark:text-gray-400 mb-3">{section.description}</p>
                <p className="text-sm text-gray-500 dark:text-gray-500">
                  {section.riskFactors.length} risk factor{section.riskFactors.length !== 1 ? 's' : ''}
                </p>
              </div>
              <ChevronRight className="w-6 h-6 text-gray-400" />
            </div>
          </div>
        ))}
      </div>

      {/* Summary Report */}
      <div className="mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Summary Report</h3>
          <button className="px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-medium">
            Generate Report
          </button>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">{mockSections.filter(s => s.score >= 7).length}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Low Risk</p>
          </div>
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{mockSections.filter(s => s.score >= 5 && s.score < 7).length}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Medium Risk</p>
          </div>
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">{mockSections.filter(s => s.score < 5).length}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">High Risk</p>
          </div>
        </div>
      </div>
    </div>
  )
}

