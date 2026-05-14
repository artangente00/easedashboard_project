'use client'

import React, { useState, useEffect } from 'react'
import { ArrowLeft, ArrowRight, Save, CheckCircle, AlertCircle, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import I9AuditItemsView from './I9AuditItemsView'
import I9IssuesView from './I9IssuesView'

interface I9AuditWizardProps {
  clientId: string
  auditId?: string
}

type WizardStep = 'setup' | 'items' | 'governance' | 'documents' | 'findings' | 'summary'

interface AuditData {
  name: string
  auditDate: string
  scopeSummary: string
  objective: string
  leadAuditorId: string
  status: 'DRAFT' | 'IN_PROGRESS' | 'FINAL_REVIEW' | 'FINALIZED'
  summaryConclusion: string
  keyRecommendations: string
  internalNotes: string
  clientSummaryNotes: string
}

export default function I9AuditWizard({ clientId, auditId }: I9AuditWizardProps) {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState<WizardStep>('setup')
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedAuditId, setSavedAuditId] = useState<string | null>(auditId || null)

  const [auditData, setAuditData] = useState<AuditData>({
    name: '',
    auditDate: '',
    scopeSummary: '',
    objective: 'Evaluate the adequacy of the I-9 Employment Eligibility Verification program, identify compliance issues, track corrections, and produce an examiner-ready report.',
    leadAuditorId: '',
    status: 'DRAFT',
    summaryConclusion: '',
    keyRecommendations: '',
    internalNotes: '',
    clientSummaryNotes: '',
  })

  const [availableUsers, setAvailableUsers] = useState<Array<{ id: string; first_name: string | null; last_name: string | null; email: string }>>([])

  useEffect(() => {
    loadUsers()
    if (auditId) {
      loadAudit()
    }
  }, [auditId])

  const loadUsers = async () => {
    try {
      const response = await fetch('/api/users')
      if (response.ok) {
        const data = await response.json()
        setAvailableUsers(data.users || [])
      }
    } catch (error) {
      console.error('Error loading users:', error)
    }
  }

  const loadAudit = async () => {
    if (!auditId) return
    try {
      setIsLoading(true)
      const response = await fetch(`/api/i9-audits/${auditId}`)
      if (response.ok) {
        const data = await response.json()
        const audit = data.audit
        
        setAuditData({
          name: audit.name || '',
          auditDate: audit.audit_date ? (new Date(audit.audit_date).toISOString().split('T')[0] ?? '') : '',
          scopeSummary: audit.scope_summary || '',
          objective: audit.objective || '',
          leadAuditorId: audit.lead_auditor_id || '',
          status: audit.status || 'DRAFT',
          summaryConclusion: audit.summary_conclusion || '',
          keyRecommendations: audit.key_recommendations || '',
          internalNotes: audit.internal_notes || '',
          clientSummaryNotes: audit.client_summary_notes || '',
        })
      }
    } catch (error) {
      console.error('Error loading audit:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const saveAudit = async (finalize: boolean = false) => {
    try {
      setIsSaving(true)
      setError(null)

      const url = savedAuditId
        ? `/api/i9-audits/${savedAuditId}`
        : `/api/clients/${clientId}/i9-audits`
      
      const method = savedAuditId ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: auditData.name,
          auditDate: auditData.auditDate,
          scopeSummary: auditData.scopeSummary,
          objective: auditData.objective,
          leadAuditorId: auditData.leadAuditorId || null,
          status: finalize ? 'FINALIZED' : auditData.status,
          summaryConclusion: auditData.summaryConclusion,
          keyRecommendations: auditData.keyRecommendations,
          internalNotes: auditData.internalNotes,
          clientSummaryNotes: auditData.clientSummaryNotes,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save audit')
      }

      const data = await response.json()
      if (!savedAuditId) {
        setSavedAuditId(data.audit.id)
      }

      if (finalize) {
        router.push(`/clients/${clientId}/i9-audits`)
      }
    } catch (error: any) {
      console.error('Error saving audit:', error)
      setError(error.message || 'Failed to save audit')
    } finally {
      setIsSaving(false)
    }
  }

  const steps: { id: WizardStep; label: string }[] = [
    { id: 'setup', label: 'Audit Setup' },
    { id: 'items', label: 'I-9 Items' },
    { id: 'governance', label: 'Governance Review' },
    { id: 'documents', label: 'Documents' },
    { id: 'findings', label: 'Findings' },
    { id: 'summary', label: 'Summary & Finalize' },
  ]

  const canProceed = () => {
    switch (currentStep) {
      case 'setup':
        return auditData.name.trim() !== ''
      default:
        return true
    }
  }

  const handleNext = async () => {
    if (!canProceed()) return
    await saveAudit(false)
    const currentIndex = steps.findIndex((s) => s.id === currentStep)
    if (currentIndex < steps.length - 1) {
      setCurrentStep(steps[currentIndex + 1]!.id)
    }
  }

  const handleBack = () => {
    const currentIndex = steps.findIndex((s) => s.id === currentStep)
    if (currentIndex > 0) {
      setCurrentStep(steps[currentIndex - 1]!.id)
    }
  }

  const handleSaveDraft = async () => {
    await saveAudit(false)
  }

  const handleFinalize = async () => {
    await saveAudit(true)
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 'setup':
        return <SetupStep auditData={auditData} setAuditData={setAuditData} availableUsers={availableUsers} />
      case 'items':
        return savedAuditId ? (
          <I9AuditItemsView 
            auditId={savedAuditId} 
            clientId={clientId}
            onItemClick={(itemId) => {
              router.push(`/clients/${clientId}/i9-audits/${savedAuditId}/items/${itemId}/review`)
            }}
          />
        ) : (
          <div className="p-8 text-center text-gray-500">
            Please save the audit first before adding items.
          </div>
        )
      case 'governance':
        return <div className="p-8 text-center text-gray-500">Governance step - Coming soon</div>
      case 'documents':
        return <div className="p-8 text-center text-gray-500">Documents step - Coming soon</div>
      case 'findings':
        return savedAuditId ? (
          <I9IssuesView 
            auditId={savedAuditId} 
            clientId={clientId}
            onIssueClick={(issueId) => {
              router.push(`/clients/${clientId}/i9-audits/${savedAuditId}/issues/${issueId}`)
            }}
          />
        ) : (
          <div className="p-8 text-center text-gray-500">
            Please save the audit first before viewing issues.
          </div>
        )
      case 'summary':
        return <div className="p-8 text-center text-gray-500">Summary step - Coming soon</div>
      default:
        return null
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#3b82f6] mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading audit...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <button
          onClick={() => router.push(`/clients/${clientId}/i9-audits`)}
          className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to I-9 Audits
        </button>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          {auditId ? 'Edit' : 'New'} I-9 Audit
        </h2>
      </div>

      {/* Progress Steps */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center justify-between overflow-x-auto">
          {steps.map((step, index) => {
            const stepIndex = steps.findIndex((s) => s.id === currentStep)
            const isActive = step.id === currentStep
            const isCompleted = index < stepIndex
            return (
              <React.Fragment key={step.id}>
                <div className="flex items-center flex-shrink-0">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                      isActive
                        ? 'bg-[#3b82f6] text-white'
                        : isCompleted
                        ? 'bg-green-500 text-white'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {isCompleted ? <CheckCircle className="w-6 h-6" /> : index + 1}
                  </div>
                  <span
                    className={`ml-2 text-sm font-medium whitespace-nowrap ${
                      isActive
                        ? 'text-[#3b82f6] dark:text-blue-400'
                        : 'text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`flex-1 h-1 mx-4 min-w-[40px] ${
                      isCompleted ? 'bg-green-500' : 'bg-gray-200 dark:bg-gray-700'
                    }`}
                  />
                )}
              </React.Fragment>
            )
          })}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
            <p className="text-red-800 dark:text-red-200">{error}</p>
            <button
              onClick={() => setError(null)}
              className="ml-auto text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Step Content */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 mb-6">
        {renderStepContent()}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={handleBack}
          disabled={currentStep === 'setup'}
          className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex items-center gap-3">
          <button
            onClick={handleSaveDraft}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving...' : 'Save Draft'}
          </button>

          {currentStep === 'summary' ? (
            <button
              onClick={handleFinalize}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:opacity-50"
            >
              <CheckCircle className="w-4 h-4" />
              Finalize Audit
            </button>
          ) : (
            <button
              onClick={handleNext}
              disabled={!canProceed() || isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// Setup Step Component
function SetupStep({ auditData, setAuditData, availableUsers }: any) {
  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Audit Setup</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Audit Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={auditData.name}
            onChange={(e) => setAuditData({ ...auditData, name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            placeholder="e.g., 2025 Annual I-9 Audit"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Audit Date
          </label>
          <input
            type="date"
            value={auditData.auditDate}
            onChange={(e) => setAuditData({ ...auditData, auditDate: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Lead Auditor
          </label>
          <select
            value={auditData.leadAuditorId}
            onChange={(e) => setAuditData({ ...auditData, leadAuditorId: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="">Select auditor...</option>
            {availableUsers.map((user: any) => (
              <option key={user.id} value={user.id}>
                {user.first_name} {user.last_name} ({user.email})
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Scope Summary
          </label>
          <textarea
            value={auditData.scopeSummary}
            onChange={(e) => setAuditData({ ...auditData, scopeSummary: e.target.value })}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            placeholder="Full population vs sample, which employees, departments, etc."
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Objective
          </label>
          <textarea
            value={auditData.objective}
            onChange={(e) => setAuditData({ ...auditData, objective: e.target.value })}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>
      </div>
    </div>
  )
}

