'use client'

import React, { useState, useEffect } from 'react'
import { ArrowLeft, ArrowRight, Save, CheckCircle, AlertCircle, X, Plus, Trash2, Upload, FileText, Eye, Users, FileCheck, TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'

interface LoCompAuditWizardProps {
  clientId: string
  auditId?: string // If provided, we're editing
}

type WizardStep = 'setup' | 'loans' | 'comp-events' | 'documents' | 'findings' | 'summary'

interface AuditData {
  name: string
  periodStart: string
  periodEnd: string
  payPeriodLabel: string
  objective: string
  scopeNotes: string
  leadAuditorId: string
  status: 'DRAFT' | 'IN_PROGRESS' | 'FINAL_REVIEW' | 'FINALIZED'
  riskRating: string
  riskScore: number | null
  summaryConclusion: string
  keyRecommendations: string
  internalNotes: string
  clientSummaryNotes: string
}

interface AuditLoan {
  id?: string
  loanId?: string
  loanNumber: string
  loId?: string
  loName: string
  planNameSnapshot?: string
  planEffectiveDate?: string
  expectedCompAmount?: number
  actualCompAmount?: number
  varianceAmount?: number
  varianceType?: string
  varianceReason?: string
  varianceReasonNotes?: string
  variancePermissible?: boolean
  documentationComplete: boolean
}

interface CompEvent {
  id?: string
  loId?: string
  loName: string
  eventDate?: string
  payrollReference?: string
  description: string
  amount: number
  eventType: string
  varianceReason?: string
  varianceReasonNotes?: string
  variancePermissible?: boolean
}

interface Finding {
  id?: string
  category: string
  severity: string
  title: string
  description: string
  regCitation?: string
  policyRef?: string
  controlImpact?: string
  recommendation: string
  managementResponse?: string
  loanAuditLoanId?: string
  resolved: boolean
}

interface Document {
  id?: string
  type: string
  label: string
  url: string
  loId?: string
  loName?: string
  notes?: string
}

export default function LoCompAuditWizard({ clientId, auditId }: LoCompAuditWizardProps) {
  const router = useRouter()
  const { user } = useAuth()
  const [currentStep, setCurrentStep] = useState<WizardStep>('setup')
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedAuditId, setSavedAuditId] = useState<string | null>(auditId || null)

  // Form data
  const [auditData, setAuditData] = useState<AuditData>({
    name: '',
    periodStart: '',
    periodEnd: '',
    payPeriodLabel: '',
    objective: 'This audit evaluates compliance with the Loan Originator Compensation Rule (12 CFR 1026.36(d)) to ensure that compensation is based solely on loan amount and not on loan terms or conditions.',
    scopeNotes: '',
    leadAuditorId: '',
    status: 'DRAFT',
    riskRating: '',
    riskScore: null,
    summaryConclusion: '',
    keyRecommendations: '',
    internalNotes: '',
    clientSummaryNotes: '',
  })

  const [loans, setLoans] = useState<AuditLoan[]>([])
  const [compEvents, setCompEvents] = useState<CompEvent[]>([])
  const [findings, setFindings] = useState<Finding[]>([])
  const [documents, setDocuments] = useState<Document[]>([])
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
      const response = await fetch(`/api/lo-comp-audits/${auditId}`)
      if (response.ok) {
        const data = await response.json()
        const audit = data.audit
        setAuditData({
          name: audit.name || '',
          periodStart: audit.period_start ? (new Date(audit.period_start).toISOString().split('T')[0] ?? '') : '',
          periodEnd: audit.period_end ? (new Date(audit.period_end).toISOString().split('T')[0] ?? '') : '',
          payPeriodLabel: audit.pay_period_label || '',
          objective: audit.objective || '',
          scopeNotes: audit.scope_notes || '',
          leadAuditorId: audit.lead_auditor_id || '',
          status: audit.status,
          riskRating: audit.risk_rating || '',
          riskScore: audit.risk_score,
          summaryConclusion: audit.summary_conclusion || '',
          keyRecommendations: audit.key_recommendations || '',
          internalNotes: audit.internal_notes || '',
          clientSummaryNotes: audit.client_summary_notes || '',
        })
        setLoans(audit.loans || [])
        setCompEvents(audit.comp_events || [])
        setFindings(audit.findings || [])
        setDocuments(audit.documents || [])
        setSavedAuditId(audit.id)
      }
    } catch (error) {
      console.error('Error loading audit:', error)
      setError('Failed to load audit')
    } finally {
      setIsLoading(false)
    }
  }

  const saveAudit = async (finalize = false) => {
    try {
      setIsSaving(true)
      setError(null)

      const url = savedAuditId
        ? `/api/lo-comp-audits/${savedAuditId}`
        : `/api/clients/${clientId}/lo-comp-audits`

      const method = savedAuditId ? 'PUT' : 'POST'

      const payload = {
        ...auditData,
        status: finalize ? 'FINALIZED' : auditData.status,
      }

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save audit')
      }

      const data = await response.json()
      const auditId = data.audit.id

      if (!savedAuditId) {
        setSavedAuditId(auditId)
      }

      // Save nested resources
      await Promise.all([
        saveLoans(auditId),
        saveCompEvents(auditId),
        saveFindings(auditId),
        saveDocuments(auditId),
      ])

      if (finalize) {
        router.push(`/clients/${clientId}/lo-comp-audits/${auditId}`)
      } else {
        // Reload to get updated data
        if (auditId) {
          await loadAudit()
        }
      }
    } catch (error: any) {
      setError(error.message || 'Failed to save audit')
      console.error('Error saving audit:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const saveLoans = async (auditId: string) => {
    // Save all loans
    for (const loan of loans) {
      if (loan.id) {
        await fetch(`/api/lo-comp-audits/${auditId}/loans/${loan.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(loan),
        })
      } else {
        await fetch(`/api/lo-comp-audits/${auditId}/loans`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(loan),
        })
      }
    }
  }

  const saveCompEvents = async (auditId: string) => {
    for (const event of compEvents) {
      if (event.id) {
        await fetch(`/api/lo-comp-audits/${auditId}/comp-events/${event.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(event),
        })
      } else {
        await fetch(`/api/lo-comp-audits/${auditId}/comp-events`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(event),
        })
      }
    }
  }

  const saveFindings = async (auditId: string) => {
    for (const finding of findings) {
      if (finding.id) {
        await fetch(`/api/lo-comp-audits/${auditId}/findings/${finding.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...finding,
            regCitation: finding.regCitation,
            policyRef: finding.policyRef,
            controlImpact: finding.controlImpact,
            loanAuditLoanId: finding.loanAuditLoanId,
          }),
        })
      } else {
        await fetch(`/api/lo-comp-audits/${auditId}/findings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...finding,
            regCitation: finding.regCitation,
            policyRef: finding.policyRef,
            controlImpact: finding.controlImpact,
            loanAuditLoanId: finding.loanAuditLoanId,
          }),
        })
      }
    }
  }

  const saveDocuments = async (auditId: string) => {
    for (const doc of documents) {
      if (doc.id) {
        await fetch(`/api/lo-comp-audits/${auditId}/documents/${doc.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(doc),
        })
      } else {
        await fetch(`/api/lo-comp-audits/${auditId}/documents`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(doc),
        })
      }
    }
  }

  const steps: { id: WizardStep; label: string }[] = [
    { id: 'setup', label: 'Audit Setup' },
    { id: 'loans', label: 'Sample & Loans' },
    { id: 'comp-events', label: 'Comp Events' },
    { id: 'documents', label: 'Documents' },
    { id: 'findings', label: 'Findings' },
    { id: 'summary', label: 'Summary' },
  ]

  const canProceed = () => {
    switch (currentStep) {
      case 'setup':
        return auditData.name.trim() !== ''
      case 'loans':
        return true // Always can proceed, but should have at least one loan for finalization
      case 'comp-events':
        return true
      case 'documents':
        return true
      case 'findings':
        return true
      case 'summary':
        return true
      default:
        return false
    }
  }

  const handleNext = () => {
    if (!canProceed()) return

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

  const renderStepContent = () => {
    switch (currentStep) {
      case 'setup':
        return <SetupStep auditData={auditData} setAuditData={setAuditData} availableUsers={availableUsers} />
      case 'loans':
        return <LoansStep loans={loans} setLoans={setLoans} auditData={auditData} />
      case 'comp-events':
        return <CompEventsStep events={compEvents} setEvents={setCompEvents} />
      case 'documents':
        return <DocumentsStep documents={documents} setDocuments={setDocuments} loans={loans} auditId={savedAuditId} />
      case 'findings':
        return <FindingsStep findings={findings} setFindings={setFindings} loans={loans} />
      case 'summary':
        return (
          <SummaryStep
            auditData={auditData}
            setAuditData={setAuditData}
            loans={loans}
            compEvents={compEvents}
            findings={findings}
            documents={documents}
          />
        )
      default:
        return null
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#035F9E] mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading audit...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <button
          onClick={() => router.push(`/clients/${clientId}/lo-comp-audits`)}
          className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Audits
        </button>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          {auditId ? 'Edit' : 'New'} LO Comp Audit
        </h2>
      </div>

      {/* Progress Steps */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => {
            const stepIndex = steps.findIndex((s) => s.id === currentStep)
            const isActive = step.id === currentStep
            const isCompleted = index < stepIndex
            return (
              <React.Fragment key={step.id}>
                <div className="flex items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                      isActive
                        ? 'bg-[#035F9E] text-white'
                        : isCompleted
                        ? 'bg-green-500 text-white'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {isCompleted ? <CheckCircle className="w-6 h-6" /> : index + 1}
                  </div>
                  <span
                    className={`ml-2 text-sm font-medium ${
                      isActive
                        ? 'text-[#035F9E] dark:text-blue-400'
                        : 'text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`flex-1 h-1 mx-4 ${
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
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step Content */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
        {renderStepContent()}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <button
          onClick={handleBack}
          disabled={currentStep === 'setup'}
          className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex items-center gap-4">
          <button
            onClick={() => saveAudit(false)}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving...' : 'Save Draft'}
          </button>

          {currentStep === 'summary' ? (
            <button
              onClick={() => saveAudit(true)}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:opacity-50"
            >
              <CheckCircle className="w-4 h-4" />
              {isSaving ? 'Finalizing...' : 'Mark as Finalized'}
            </button>
          ) : (
            <button
              onClick={handleNext}
              disabled={!canProceed() || isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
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

// Step Components (simplified - will need full implementation)
function SetupStep({ auditData, setAuditData, availableUsers }: any) {
  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Audit Setup</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Audit Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={auditData.name}
            onChange={(e) => setAuditData({ ...auditData, name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            placeholder="e.g., Q1 2025 LO Comp Audit"
          />
        </div>
        <div>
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
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Period Start
          </label>
          <input
            type="date"
            value={auditData.periodStart}
            onChange={(e) => setAuditData({ ...auditData, periodStart: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Period End
          </label>
          <input
            type="date"
            value={auditData.periodEnd}
            onChange={(e) => setAuditData({ ...auditData, periodEnd: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Pay Period Label
          </label>
          <input
            type="text"
            value={auditData.payPeriodLabel}
            onChange={(e) => setAuditData({ ...auditData, payPeriodLabel: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            placeholder="e.g., Pay period 01/01/2025 - 01/15/2025"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Objective
          </label>
          <textarea
            value={auditData.objective}
            onChange={(e) => setAuditData({ ...auditData, objective: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Scope Notes
          </label>
          <textarea
            value={auditData.scopeNotes}
            onChange={(e) => setAuditData({ ...auditData, scopeNotes: e.target.value })}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            placeholder="Describe how you're sampling and which pay period..."
          />
        </div>
      </div>
    </div>
  )
}

// Loans Step - Full implementation
function LoansStep({ loans, setLoans, auditData }: any) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [showAddLoan, setShowAddLoan] = useState(false)
  const [newLoan, setNewLoan] = useState<Partial<AuditLoan>>({
    loanNumber: '',
    loName: '',
    planNameSnapshot: '',
    planEffectiveDate: '',
    expectedCompAmount: undefined,
    actualCompAmount: undefined,
    varianceType: 'NONE',
    varianceReason: undefined,
    varianceReasonNotes: '',
    variancePermissible: undefined,
    documentationComplete: false,
  })

  const varianceTypes = ['NONE', 'REDUCTION', 'INCREASE', 'BONUS', 'EXPENSE_OFFSET', 'BRANCH_DISTRIBUTION', 'OTHER']
  const varianceReasons = [
    'LOA_REDUCTION',
    'TEAM_SPLIT',
    'DUPLICATE_CORRECTION',
    'CLIENT_EXPENSE_RECOUP',
    'COACHING_PROGRAM_COST',
    'BRANCH_PROFIT_DISTRIBUTION',
    'PRICING_CONCESSION',
    'VOLUME_BONUS',
    'TERM_BASED_INCENTIVE',
    'OTHER',
  ]

  const calculateVariance = (expected: number | undefined, actual: number | undefined) => {
    if (expected === undefined || actual === undefined) return undefined
    return actual - expected
  }

  const handleAddLoan = () => {
    const variance = calculateVariance(newLoan.expectedCompAmount, newLoan.actualCompAmount)
    const loan: AuditLoan = {
      ...newLoan,
      loanNumber: newLoan.loanNumber || '',
      loName: newLoan.loName || '',
      varianceAmount: variance,
      documentationComplete: newLoan.documentationComplete || false,
    } as AuditLoan

    setLoans([...loans, loan])
    setNewLoan({
      loanNumber: '',
      loName: '',
      planNameSnapshot: '',
      planEffectiveDate: '',
      expectedCompAmount: undefined,
      actualCompAmount: undefined,
      varianceType: 'NONE',
      varianceReason: undefined,
      varianceReasonNotes: '',
      variancePermissible: undefined,
      documentationComplete: false,
    })
    setShowAddLoan(false)
  }

  const handleUpdateLoan = (index: number, field: string, value: any) => {
    const updated = [...loans]
    updated[index] = { ...updated[index], [field]: value }

    // Recalculate variance if comp amounts change
    if (field === 'expectedCompAmount' || field === 'actualCompAmount') {
      updated[index].varianceAmount = calculateVariance(
        updated[index].expectedCompAmount,
        updated[index].actualCompAmount
      )
    }

    setLoans(updated)
  }

  const handleDeleteLoan = (index: number) => {
    setLoans(loans.filter((_: any, i: number) => i !== index))
  }

  const showVarianceWarning = (reason: string | undefined) => {
    return reason && ['PRICING_CONCESSION', 'VOLUME_BONUS', 'TERM_BASED_INCENTIVE'].includes(reason)
  }

  const uniqueLOs = new Set(loans.map((l: AuditLoan) => l.loName))
  const sampledLoCount = uniqueLOs.size
  const sampledLoanCount = loans.length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Sample & Loans</h3>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-400 rounded-full text-sm font-medium">
              {sampledLoCount} LOs
            </span>
            <span className="px-3 py-1 bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400 rounded-full text-sm font-medium">
              {sampledLoanCount} Loans
            </span>
          </div>
          <button
            onClick={() => setShowAddLoan(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg"
          >
            <Plus className="w-4 h-4" />
            Add Loan
          </button>
        </div>
      </div>

      {/* Add Loan Form */}
      {showAddLoan && (
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">Add Loan to Sample</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Loan Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={newLoan.loanNumber}
                onChange={(e) => setNewLoan({ ...newLoan, loanNumber: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                LO Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={newLoan.loName}
                onChange={(e) => setNewLoan({ ...newLoan, loName: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Plan Name Snapshot
              </label>
              <input
                type="text"
                value={newLoan.planNameSnapshot}
                onChange={(e) => setNewLoan({ ...newLoan, planNameSnapshot: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="e.g., Standard 150 bps Plan"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Plan Effective Date
              </label>
              <input
                type="date"
                value={newLoan.planEffectiveDate}
                onChange={(e) => setNewLoan({ ...newLoan, planEffectiveDate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Expected Comp Amount ($)
              </label>
              <input
                type="number"
                step="0.01"
                value={newLoan.expectedCompAmount || ''}
                onChange={(e) =>
                  setNewLoan({ ...newLoan, expectedCompAmount: e.target.value ? parseFloat(e.target.value) : undefined })
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Actual Comp Amount ($)
              </label>
              <input
                type="number"
                step="0.01"
                value={newLoan.actualCompAmount || ''}
                onChange={(e) =>
                  setNewLoan({ ...newLoan, actualCompAmount: e.target.value ? parseFloat(e.target.value) : undefined })
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <button
              onClick={handleAddLoan}
              disabled={!newLoan.loanNumber || !newLoan.loName}
              className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
            >
              Add Loan
            </button>
            <button
              onClick={() => setShowAddLoan(false)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Loans Table */}
      {loans.length === 0 ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No loans added yet. Click "Add Loan" to get started.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Loan #
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  LO Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Expected ($)
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Actual ($)
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Variance ($)
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Variance Type
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Variance Reason
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Permissible
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Docs Complete
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {loans.map((loan: AuditLoan, index: number) => {
                const hasVariance = loan.varianceAmount !== undefined && loan.varianceAmount !== 0
                const showWarning = showVarianceWarning(loan.varianceReason)
                return (
                  <tr key={index} className={hasVariance ? 'bg-yellow-50 dark:bg-yellow-900/10' : ''}>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={loan.loanNumber}
                        onChange={(e) => handleUpdateLoan(index, 'loanNumber', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={loan.loName}
                        onChange={(e) => handleUpdateLoan(index, 'loName', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="0.01"
                        value={loan.expectedCompAmount || ''}
                        onChange={(e) =>
                          handleUpdateLoan(index, 'expectedCompAmount', e.target.value ? parseFloat(e.target.value) : undefined)
                        }
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="0.01"
                        value={loan.actualCompAmount || ''}
                        onChange={(e) =>
                          handleUpdateLoan(index, 'actualCompAmount', e.target.value ? parseFloat(e.target.value) : undefined)
                        }
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-sm font-medium ${
                          loan.varianceAmount && loan.varianceAmount !== 0
                            ? loan.varianceAmount > 0
                              ? 'text-green-600 dark:text-green-400'
                              : 'text-red-600 dark:text-red-400'
                            : 'text-gray-600 dark:text-gray-400'
                        }`}
                      >
                        {loan.varianceAmount !== undefined ? `$${loan.varianceAmount.toFixed(2)}` : 'N/A'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={loan.varianceType || 'NONE'}
                        onChange={(e) => handleUpdateLoan(index, 'varianceType', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      >
                        {varianceTypes.map((type) => (
                          <option key={type} value={type}>
                            {type.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={loan.varianceReason || ''}
                        onChange={(e) => handleUpdateLoan(index, 'varianceReason', e.target.value || undefined)}
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      >
                        <option value="">Select reason...</option>
                        {varianceReasons.map((reason) => (
                          <option key={reason} value={reason}>
                            {reason.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                      {showWarning && (
                        <div className="mt-1 text-xs text-yellow-600 dark:text-yellow-400 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          Potential LO Comp issue - consider adding a Finding
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={loan.variancePermissible === undefined ? '' : loan.variancePermissible ? 'yes' : 'no'}
                        onChange={(e) =>
                          handleUpdateLoan(index, 'variancePermissible', e.target.value === 'yes' ? true : e.target.value === 'no' ? false : undefined)
                        }
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      >
                        <option value="">N/A</option>
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={loan.documentationComplete}
                        onChange={(e) => handleUpdateLoan(index, 'documentationComplete', e.target.checked)}
                        className="w-4 h-4"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleDeleteLoan(index)}
                        className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// Comp Events Step - Full implementation
function CompEventsStep({ events, setEvents }: any) {
  const [showAddEvent, setShowAddEvent] = useState(false)
  const [newEvent, setNewEvent] = useState<Partial<CompEvent>>({
    loName: '',
    eventDate: '',
    payrollReference: '',
    description: '',
    amount: 0,
    eventType: 'OTHER',
    varianceReason: undefined,
    varianceReasonNotes: '',
    variancePermissible: undefined,
  })

  const eventTypes = ['BRANCH_DISTRIBUTION', 'BONUS', 'COACHING_PROGRAM', 'EXPENSE_REIMBURSEMENT', 'SALARY_BASE', 'OTHER']
  const varianceReasons = [
    'LOA_REDUCTION',
    'TEAM_SPLIT',
    'DUPLICATE_CORRECTION',
    'CLIENT_EXPENSE_RECOUP',
    'COACHING_PROGRAM_COST',
    'BRANCH_PROFIT_DISTRIBUTION',
    'PRICING_CONCESSION',
    'VOLUME_BONUS',
    'TERM_BASED_INCENTIVE',
    'OTHER',
  ]

  const handleAddEvent = () => {
    if (!newEvent.loName || !newEvent.description || !newEvent.amount) return

    const event: CompEvent = {
      ...newEvent,
      loName: newEvent.loName || '',
      description: newEvent.description || '',
      amount: newEvent.amount || 0,
      eventType: newEvent.eventType || 'OTHER',
    } as CompEvent

    setEvents([...events, event])
    setNewEvent({
      loName: '',
      eventDate: '',
      payrollReference: '',
      description: '',
      amount: 0,
      eventType: 'OTHER',
      varianceReason: undefined,
      varianceReasonNotes: '',
      variancePermissible: undefined,
    })
    setShowAddEvent(false)
  }

  const handleUpdateEvent = (index: number, field: string, value: any) => {
    const updated = [...events]
    updated[index] = { ...updated[index], [field]: value }
    setEvents(updated)
  }

  const handleDeleteEvent = (index: number) => {
    setEvents(events.filter((_: any, i: number) => i !== index))
  }

  const showVarianceWarning = (reason: string | undefined) => {
    return reason && ['PRICING_CONCESSION', 'VOLUME_BONUS', 'TERM_BASED_INCENTIVE'].includes(reason)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Compensation Events (Non-Loan)</h3>
        <button
          onClick={() => setShowAddEvent(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Event
        </button>
      </div>

      {/* Add Event Form */}
      {showAddEvent && (
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">Add Compensation Event</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                LO Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={newEvent.loName}
                onChange={(e) => setNewEvent({ ...newEvent, loName: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Event Date
              </label>
              <input
                type="date"
                value={newEvent.eventDate}
                onChange={(e) => setNewEvent({ ...newEvent, eventDate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Payroll Reference
              </label>
              <input
                type="text"
                value={newEvent.payrollReference}
                onChange={(e) => setNewEvent({ ...newEvent, payrollReference: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="e.g., Pay Period 01/01/2025 - 01/15/2025"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Event Type <span className="text-red-500">*</span>
              </label>
              <select
                value={newEvent.eventType}
                onChange={(e) => setNewEvent({ ...newEvent, eventType: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                {eventTypes.map((type) => (
                  <option key={type} value={type}>
                    {type.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={newEvent.description}
                onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="e.g., Branch Distribution - Q1 Performance"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Amount ($) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                value={newEvent.amount || ''}
                onChange={(e) => setNewEvent({ ...newEvent, amount: e.target.value ? parseFloat(e.target.value) : 0 })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Variance Reason
              </label>
              <select
                value={newEvent.varianceReason || ''}
                onChange={(e) => setNewEvent({ ...newEvent, varianceReason: e.target.value || undefined })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">Select reason...</option>
                {varianceReasons.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason.replace('_', ' ')}
                  </option>
                ))}
              </select>
              {showVarianceWarning(newEvent.varianceReason) && (
                <div className="mt-1 text-xs text-yellow-600 dark:text-yellow-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Potential LO Comp issue - consider linking to a Finding
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Variance Permissible
              </label>
              <select
                value={newEvent.variancePermissible === undefined ? '' : newEvent.variancePermissible ? 'yes' : 'no'}
                onChange={(e) =>
                  setNewEvent({
                    ...newEvent,
                    variancePermissible: e.target.value === 'yes' ? true : e.target.value === 'no' ? false : undefined,
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">N/A</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Variance Reason Notes
              </label>
              <textarea
                value={newEvent.varianceReasonNotes}
                onChange={(e) => setNewEvent({ ...newEvent, varianceReasonNotes: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <button
              onClick={handleAddEvent}
              disabled={!newEvent.loName || !newEvent.description || !newEvent.amount}
              className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
            >
              Add Event
            </button>
            <button
              onClick={() => setShowAddEvent(false)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Events Table */}
      {events.length === 0 ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No compensation events added yet. Click "Add Event" to get started.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  LO Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Event Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Payroll Reference
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Description
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Amount
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Event Type
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Variance Reason
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Permissible
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {events.map((event: CompEvent, index: number) => {
                const showWarning = showVarianceWarning(event.varianceReason)
                return (
                  <tr key={index} className={showWarning ? 'bg-yellow-50 dark:bg-yellow-900/10' : ''}>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{event.loName}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {event.eventDate ? new Date(event.eventDate).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{event.payrollReference || 'N/A'}</td>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{event.description}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">
                      ${event.amount.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {event.eventType.replace('_', ' ')}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {event.varianceReason ? (
                        <div>
                          <div>{event.varianceReason.replace('_', ' ')}</div>
                          {showWarning && (
                            <div className="mt-1 text-xs text-yellow-600 dark:text-yellow-400 flex items-center gap-1">
                              <AlertCircle className="w-3 h-3" />
                              Potential issue
                            </div>
                          )}
                        </div>
                      ) : (
                        'N/A'
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {event.variancePermissible === undefined
                        ? 'N/A'
                        : event.variancePermissible
                        ? 'Yes'
                        : 'No'}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleDeleteEvent(index)}
                        className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// Documents Step - Full implementation
function DocumentsStep({ documents, setDocuments, loans, auditId }: any) {
  const [uploading, setUploading] = useState(false)
  const [showAddDoc, setShowAddDoc] = useState(false)
  const [newDoc, setNewDoc] = useState<Partial<Document>>({
    type: 'OTHER_SUPPORT',
    label: '',
    url: '',
    loName: '',
    notes: '',
  })

  const documentTypes = [
    'LO_COMP_PLAN',
    'EMPLOYMENT_AGREEMENT',
    'INDEPENDENT_CONTRACTOR_AGREEMENT',
    'PAYROLL_REGISTER',
    'PAY_STATEMENT',
    'FINAL_CD',
    'BONUS_LOG',
    'BRANCH_DISTRIBUTION_SUPPORT',
    'COACHING_PROGRAM_DOC',
    'OTHER_SUPPORT',
  ]

  const documentGroups = {
    'LO Compensation Plans': ['LO_COMP_PLAN'],
    'Employment / Contractor Agreements': ['EMPLOYMENT_AGREEMENT', 'INDEPENDENT_CONTRACTOR_AGREEMENT'],
    Payroll: ['PAYROLL_REGISTER', 'PAY_STATEMENT'],
    'Loan-Level Docs': ['FINAL_CD'],
    'Bonuses / Distributions / Coaching': ['BONUS_LOG', 'BRANCH_DISTRIBUTION_SUPPORT', 'COACHING_PROGRAM_DOC'],
    Other: ['OTHER_SUPPORT'],
  }

  const handleFileUpload = async (file: File) => {
    if (!auditId) {
      alert('Please save the audit first before uploading documents. Click "Save Draft" and then try again.')
      return
    }

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('type', newDoc.type || 'OTHER_SUPPORT')
      formData.append('label', newDoc.label || file.name)
      if (newDoc.loName) {
        formData.append('loName', newDoc.loName)
      }
      if (newDoc.notes) {
        formData.append('notes', newDoc.notes)
      }

      const response = await fetch(`/api/lo-comp-audits/${auditId}/documents/upload`, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to upload file')
      }

      const data = await response.json()
      setNewDoc({ ...newDoc, url: data.document.url })
      // Also add to documents list immediately
      setDocuments([...documents, data.document])
      setUploading(false)
      setShowAddDoc(false)
      // Reset form
      setNewDoc({
        type: 'OTHER_SUPPORT',
        label: '',
        url: '',
        loName: '',
        notes: '',
      })
    } catch (error: any) {
      console.error('Error uploading file:', error)
      alert(`Upload failed: ${error.message}`)
      setUploading(false)
    }
  }

  const handleAddDocument = () => {
    if (!newDoc.type || !newDoc.label || !newDoc.url) return

    const doc: Document = {
      type: newDoc.type || 'OTHER_SUPPORT',
      label: newDoc.label || '',
      url: newDoc.url || '',
      loName: newDoc.loName || undefined,
      notes: newDoc.notes || undefined,
    }

    setDocuments([...documents, doc])
    setNewDoc({
      type: 'OTHER_SUPPORT',
      label: '',
      url: '',
      loName: '',
      notes: '',
    })
    setShowAddDoc(false)
  }

  const handleDeleteDocument = (index: number) => {
    setDocuments(documents.filter((_: any, i: number) => i !== index))
  }

  const getDocumentsByGroup = (groupTypes: string[]) => {
    return documents.filter((doc: Document) => groupTypes.includes(doc.type))
  }

  const uniqueLOs = Array.from(new Set(loans.map((l: AuditLoan) => l.loName)))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Documents</h3>
        <button
          onClick={() => setShowAddDoc(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Document
        </button>
      </div>

      {/* Add Document Form */}
      {showAddDoc && (
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">Add Document</h4>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Document Type <span className="text-red-500">*</span>
              </label>
              <select
                value={newDoc.type}
                onChange={(e) => setNewDoc({ ...newDoc, type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                {documentTypes.map((type) => (
                  <option key={type} value={type}>
                    {type.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Label <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={newDoc.label}
                onChange={(e) => setNewDoc({ ...newDoc, label: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="e.g., Standard 150 bps Plan - Effective 01/01/2025"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                LO (if specific to an LO)
              </label>
              <select
                value={newDoc.loName || ''}
                onChange={(e) => setNewDoc({ ...newDoc, loName: e.target.value || undefined })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">All LOs / General</option>
                {uniqueLOs.map((loName) => (
                  <option key={String(loName)} value={String(loName)}>
                    {String(loName)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                File Upload
              </label>
              <input
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) {
                    handleFileUpload(file)
                    if (!newDoc.label) {
                      setNewDoc({ ...newDoc, label: file.name })
                    }
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                disabled={uploading}
              />
              {uploading && <p className="mt-1 text-sm text-gray-500">Uploading...</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                URL (if file already uploaded)
              </label>
              <input
                type="text"
                value={newDoc.url}
                onChange={(e) => setNewDoc({ ...newDoc, url: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Notes
              </label>
              <textarea
                value={newDoc.notes}
                onChange={(e) => setNewDoc({ ...newDoc, notes: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>
            <div className="mt-4 flex items-center gap-4">
            <button
              onClick={handleAddDocument}
              disabled={!newDoc.type || !newDoc.label || (!newDoc.url && !uploading)}
              className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
            >
              {uploading ? 'Uploading...' : 'Add Document'}
            </button>
            <button
              onClick={() => setShowAddDoc(false)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Documents by Group */}
      {Object.entries(documentGroups).map(([groupName, groupTypes]) => {
        const groupDocs = getDocumentsByGroup(groupTypes)
        if (groupDocs.length === 0) return null

        return (
          <div key={groupName} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
            <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-3">{groupName}</h4>
            <div className="space-y-2">
              {groupDocs.map((doc: Document, index: number) => {
                const docIndex = documents.findIndex((d: Document) => d === doc)
                return (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-gray-400" />
                        <span className="text-sm font-medium text-gray-900 dark:text-white">{doc.label}</span>
                        {doc.loName && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">({doc.loName})</span>
                        )}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {doc.type.replace('_', ' ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#035F9E] hover:text-blue-700 dark:text-blue-400"
                      >
                        <Eye className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => handleDeleteDocument(docIndex)}
                        className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      {documents.length === 0 && (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No documents uploaded yet. Click "Add Document" to get started.</p>
        </div>
      )}
    </div>
  )
}

// Findings Step - Full implementation
function FindingsStep({ findings, setFindings, loans }: any) {
  const [showAddFinding, setShowAddFinding] = useState(false)
  const [newFinding, setNewFinding] = useState<Partial<Finding>>({
    category: 'DOCUMENTATION_GAP',
    severity: 'MODERATE',
    title: '',
    description: '',
    regCitation: '',
    policyRef: '',
    controlImpact: '',
    recommendation: '',
    loanAuditLoanId: undefined,
    resolved: false,
  })

  const categories = ['NO_FINDING', 'DOCUMENTATION_GAP', 'GOVERNANCE_ISSUE', 'POTENTIAL_LO_COMP_VIOLATION', 'OTHER']
  const severities = ['LOW', 'MODERATE', 'HIGH', 'CRITICAL']

  const handleAddFinding = () => {
    if (!newFinding.title || !newFinding.description || !newFinding.recommendation) return

    const finding: Finding = {
      category: newFinding.category || 'OTHER',
      severity: newFinding.severity || 'MODERATE',
      title: newFinding.title || '',
      description: newFinding.description || '',
      recommendation: newFinding.recommendation || '',
      regCitation: newFinding.regCitation || undefined,
      policyRef: newFinding.policyRef || undefined,
      controlImpact: newFinding.controlImpact || undefined,
      loanAuditLoanId: newFinding.loanAuditLoanId,
      resolved: false,
    }

    setFindings([...findings, finding])
    setNewFinding({
      category: 'DOCUMENTATION_GAP',
      severity: 'MODERATE',
      title: '',
      description: '',
      regCitation: '',
      policyRef: '',
      controlImpact: '',
      recommendation: '',
      loanAuditLoanId: undefined,
      resolved: false,
    })
    setShowAddFinding(false)
  }

  const handleUpdateFinding = (index: number, field: string, value: any) => {
    const updated = [...findings]
    updated[index] = { ...updated[index], [field]: value }
    setFindings(updated)
  }

  const handleDeleteFinding = (index: number) => {
    setFindings(findings.filter((_: any, i: number) => i !== index))
  }

  const findingsByCategory = findings.reduce((acc: any, f: Finding) => {
    acc[f.category] = (acc[f.category] || 0) + 1
    return acc
  }, {})

  const findingsBySeverity = findings.reduce((acc: any, f: Finding) => {
    acc[f.severity] = (acc[f.severity] || 0) + 1
    return acc
  }, {})

  const severityColors = {
    LOW: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
    MODERATE: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
    HIGH: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
    CRITICAL: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Findings & Recommendations</h3>
        <button
          onClick={() => setShowAddFinding(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Finding
        </button>
      </div>

      {/* Summary Badges */}
      {findings.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
            <div className="text-2xl font-bold text-gray-900 dark:text-white">{findings.length}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Total Findings</div>
          </div>
          {Object.entries(findingsBySeverity).map(([severity, count]) => (
            <div key={severity} className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
              <div className={`text-2xl font-bold ${severityColors[severity as keyof typeof severityColors]?.split(' ')[1] || ''}`}>
                {count as number}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">{severity}</div>
            </div>
          ))}
        </div>
      )}

      {/* Add Finding Form */}
      {showAddFinding && (
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">Add Finding</h4>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  value={newFinding.category}
                  onChange={(e) => setNewFinding({ ...newFinding, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Severity <span className="text-red-500">*</span>
                </label>
                <select
                  value={newFinding.severity}
                  onChange={(e) => setNewFinding({ ...newFinding, severity: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  {severities.map((sev) => (
                    <option key={sev} value={sev}>
                      {sev}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={newFinding.title}
                onChange={(e) => setNewFinding({ ...newFinding, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                value={newFinding.description}
                onChange={(e) => setNewFinding({ ...newFinding, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Reg Citation
                </label>
                <input
                  type="text"
                  value={newFinding.regCitation}
                  onChange={(e) => setNewFinding({ ...newFinding, regCitation: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., 12 CFR 1026.36(d)(1)(i)"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Policy Ref
                </label>
                <input
                  type="text"
                  value={newFinding.policyRef}
                  onChange={(e) => setNewFinding({ ...newFinding, policyRef: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., LO Compensation Policy §3.2"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Control Impact
              </label>
              <textarea
                value={newFinding.controlImpact}
                onChange={(e) => setNewFinding({ ...newFinding, controlImpact: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Recommendation <span className="text-red-500">*</span>
              </label>
              <textarea
                value={newFinding.recommendation}
                onChange={(e) => setNewFinding({ ...newFinding, recommendation: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Related Loan (optional)
              </label>
              <select
                value={newFinding.loanAuditLoanId || ''}
                onChange={(e) => setNewFinding({ ...newFinding, loanAuditLoanId: e.target.value || undefined })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">None</option>
                {loans.map((loan: AuditLoan, index: number) => (
                  <option key={index} value={loan.id || `loan-${index}`}>
                    {loan.loanNumber} - {loan.loName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <button
              onClick={handleAddFinding}
              disabled={!newFinding.title || !newFinding.description || !newFinding.recommendation}
              className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
            >
              Add Finding
            </button>
            <button
              onClick={() => setShowAddFinding(false)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Findings List */}
      {findings.length === 0 ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No findings added yet. Click "Add Finding" to get started.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {findings.map((finding: Finding, index: number) => (
            <div
              key={index}
              className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-white dark:bg-gray-800"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="text-md font-semibold text-gray-900 dark:text-white">{finding.title}</h4>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${severityColors[finding.severity as keyof typeof severityColors]}`}
                    >
                      {finding.severity}
                    </span>
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                      {finding.category.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{finding.description}</p>
                  {finding.regCitation && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      <strong>Reg Citation:</strong> {finding.regCitation}
                    </p>
                  )}
                  {finding.policyRef && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      <strong>Policy Ref:</strong> {finding.policyRef}
                    </p>
                  )}
                  {finding.controlImpact && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                      <strong>Control Impact:</strong> {finding.controlImpact}
                    </p>
                  )}
                  <p className="text-sm text-gray-900 dark:text-white mt-2">
                    <strong>Recommendation:</strong> {finding.recommendation}
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteFinding(index)}
                  className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200 ml-4"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={finding.resolved}
                    onChange={(e) => handleUpdateFinding(index, 'resolved', e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Resolved</span>
                </label>
                {finding.resolved && (
                  <div className="mt-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Management Response
                    </label>
                    <textarea
                      value={finding.managementResponse || ''}
                      onChange={(e) => handleUpdateFinding(index, 'managementResponse', e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      placeholder="Enter management response..."
                    />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Summary Step - Full implementation
function SummaryStep({ auditData, setAuditData, loans, compEvents, findings, documents }: any) {
  const uniqueLOs = new Set([...loans.map((l: AuditLoan) => l.loName), ...compEvents.map((e: CompEvent) => e.loName)])
  const sampledLoCount = uniqueLOs.size
  const sampledLoanCount = loans.length

  const findingsBySeverity = findings.reduce((acc: any, f: Finding) => {
    acc[f.severity] = (acc[f.severity] || 0) + 1
    return acc
  }, {})

  const loCompPlanDocs = documents.filter((d: Document) => d.type === 'LO_COMP_PLAN').length
  const payrollDocs = documents.filter((d: Document) =>
    ['PAYROLL_REGISTER', 'PAY_STATEMENT'].includes(d.type)
  ).length

  const canFinalize =
    sampledLoanCount > 0 &&
    sampledLoCount > 0 &&
    loCompPlanDocs > 0 &&
    payrollDocs > 0

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Summary & Finalize</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Review your audit details and finalize when ready. All requirements must be met before finalization.
        </p>
      </div>

      {/* Quick Stats - Professional Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 border-2 border-blue-200 dark:border-blue-800 rounded-lg p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">{sampledLoCount}</div>
          </div>
          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">LOs in Sample</div>
        </div>
        <div className="bg-white dark:bg-gray-800 border-2 border-green-200 dark:border-green-800 rounded-lg p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <FileCheck className="w-5 h-5 text-green-600 dark:text-green-400" />
            <div className="text-3xl font-bold text-green-600 dark:text-green-400">{sampledLoanCount}</div>
          </div>
          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Loans in Sample</div>
        </div>
        <div className="bg-white dark:bg-gray-800 border-2 border-purple-200 dark:border-purple-800 rounded-lg p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">{compEvents.length}</div>
          </div>
          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Comp Events</div>
        </div>
        <div className="bg-white dark:bg-gray-800 border-2 border-orange-200 dark:border-orange-800 rounded-lg p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <AlertTriangle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            <div className="text-3xl font-bold text-orange-600 dark:text-orange-400">{findings.length}</div>
          </div>
          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Findings</div>
        </div>
      </div>

      {/* Findings Summary - Enhanced */}
      {Object.keys(findingsBySeverity).length > 0 && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm p-5">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 uppercase tracking-wide">Findings by Severity</h4>
          <div className="flex flex-wrap gap-2">
            {Object.entries(findingsBySeverity).map(([severity, count]) => {
              const severityColorMap = {
                LOW: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800',
                MODERATE: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800',
                HIGH: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200 dark:border-orange-800',
                CRITICAL: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800',
              }
              return (
                <span
                  key={severity}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${severityColorMap[severity as keyof typeof severityColorMap] || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'}`}
                >
                  {severity}: {count as number}
                </span>
              )
            })}
          </div>
        </div>
      )}

      {/* Finalization Requirements Check - Enhanced */}
      {!canFinalize && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border-2 border-amber-300 dark:border-amber-700 rounded-lg p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <AlertCircle className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-bold text-amber-900 dark:text-amber-200 mb-3 uppercase tracking-wide">
                Finalization Requirements Not Met
              </h4>
              <div className="space-y-2">
                {sampledLoanCount === 0 && (
                  <div className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-300">
                    <X className="w-4 h-4 flex-shrink-0" />
                    <span>At least one sampled loan is required</span>
                  </div>
                )}
                {sampledLoCount === 0 && (
                  <div className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-300">
                    <X className="w-4 h-4 flex-shrink-0" />
                    <span>At least one LO must be represented in the sample</span>
                  </div>
                )}
                {loCompPlanDocs === 0 && (
                  <div className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-300">
                    <X className="w-4 h-4 flex-shrink-0" />
                    <span>At least one LO compensation plan document is required</span>
                  </div>
                )}
                {payrollDocs === 0 && (
                  <div className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-300">
                    <X className="w-4 h-4 flex-shrink-0" />
                    <span>At least one payroll register or pay statement document is required</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Success State - All Requirements Met */}
      {canFinalize && (
        <div className="bg-green-50 dark:bg-green-900/20 border-2 border-green-300 dark:border-green-700 rounded-lg p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-green-900 dark:text-green-200 mb-1">
                All Finalization Requirements Met
              </h4>
              <p className="text-sm text-green-800 dark:text-green-300">
                You can proceed to finalize this audit. Once finalized, the audit will be locked and cannot be edited.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Summary Fields - Enhanced Styling */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm p-6 space-y-6">
        <div>
          <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2 uppercase tracking-wide">
            Summary Conclusion
          </label>
          <textarea
            value={auditData.summaryConclusion}
            onChange={(e) => setAuditData({ ...auditData, summaryConclusion: e.target.value })}
            rows={4}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#035F9E] focus:border-transparent transition-all"
            placeholder="Provide a high-level narrative summary of the audit findings and overall assessment..."
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2 uppercase tracking-wide">
            Key Recommendations
          </label>
          <textarea
            value={auditData.keyRecommendations}
            onChange={(e) => setAuditData({ ...auditData, keyRecommendations: e.target.value })}
            rows={4}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#035F9E] focus:border-transparent transition-all"
            placeholder="List key recommendations in bullet format (e.g., '1. Implement automated variance detection\n2. Enhance documentation requirements...')"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2 uppercase tracking-wide">
              Risk Rating
            </label>
            <select
              value={auditData.riskRating}
              onChange={(e) => setAuditData({ ...auditData, riskRating: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#035F9E] focus:border-transparent transition-all"
            >
              <option value="">Select rating...</option>
              <option value="Low">Low</option>
              <option value="Moderate">Moderate</option>
              <option value="High">High</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2 uppercase tracking-wide">
              Risk Score <span className="text-gray-500 dark:text-gray-400 font-normal normal-case">(optional)</span>
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={auditData.riskScore || ''}
              onChange={(e) =>
                setAuditData({ ...auditData, riskScore: e.target.value ? parseInt(e.target.value) : null })
              }
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#035F9E] focus:border-transparent transition-all"
              placeholder="0-100"
            />
          </div>
        </div>
        <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
          <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2 uppercase tracking-wide">
            Internal Notes
          </label>
          <textarea
            value={auditData.internalNotes}
            onChange={(e) => setAuditData({ ...auditData, internalNotes: e.target.value })}
            rows={3}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#035F9E] focus:border-transparent transition-all"
            placeholder="Internal-only commentary and observations (not visible to client)..."
          />
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">These notes are for internal use only and will not be shared with the client.</p>
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2 uppercase tracking-wide">
            Client Summary Notes
          </label>
          <textarea
            value={auditData.clientSummaryNotes}
            onChange={(e) => setAuditData({ ...auditData, clientSummaryNotes: e.target.value })}
            rows={3}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#035F9E] focus:border-transparent transition-all"
            placeholder="Additional summary text to include in client-facing reports..."
          />
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">This text will be visible to the client in finalized reports.</p>
        </div>
      </div>
    </div>
  )
}

