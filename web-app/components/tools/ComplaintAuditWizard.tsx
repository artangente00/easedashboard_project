'use client'

import React, { useState, useEffect } from 'react'
import { ArrowLeft, ArrowRight, Save, CheckCircle, AlertCircle, X, Plus, Trash2, Upload, FileText, Eye, AlertTriangle, Download } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useClients } from '@/context/ClientContext'

interface ComplaintAuditWizardProps {
  clientId: string
  auditId?: string
}

type WizardStep = 'setup' | 'complaints' | 'trends' | 'governance' | 'documents' | 'findings' | 'summary'

interface AuditData {
  name: string
  periodStart: string
  periodEnd: string
  periodLabel: string
  objective: string
  scopeSummary: string
  leadAuditorId: string
  status: 'DRAFT' | 'IN_PROGRESS' | 'FINAL_REVIEW' | 'FINALIZED'
  riskRating: string
  riskScore: number | null
  trendSummary: string
  hotspotSummary: string
  metricsNotes: string
  summaryConclusion: string
  keyRecommendations: string
  internalNotes: string
  clientSummaryNotes: string
}

interface ComplaintItem {
  id?: string
  complaintLogId?: string
  complaintId?: string
  receivedDate: string
  source: string
  channel?: string
  consumerName?: string
  loanId?: string
  loanNumber?: string
  state?: string
  productType?: string
  issueCategory: string
  issueSubcategory?: string
  complaintSummary: string
  investigationSummary?: string
  rootCauseCategory?: string
  rootCauseNotes?: string
  resolutionSummary?: string
  resolutionDate?: string
  timeToResolveDays?: number
  withinPolicyTimeline?: boolean
  status: string
  escalationLevel: string
  severity: string
  udaapFlag?: boolean
  fairLendingFlag?: boolean
  documentationComplete: boolean
  vendorInvolved?: boolean
  vendorName?: string
  loId?: string
  loName?: string
  branchName?: string
  notes?: string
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
  complaintAuditItemId?: string
  resolved: boolean
}

interface Document {
  id?: string
  type: string
  label: string
  url: string
  notes?: string
}

interface Governance {
  hasComplaintPolicy: boolean
  complaintPolicyAdequate?: boolean
  complaintPolicyComments?: string
  hasDocumentedProcedures: boolean
  proceduresAdequate?: boolean
  proceduresComments?: string
  hasCentralizedLog: boolean
  logCompletenessAdequate?: boolean
  logComments?: string
  hasMultipleIntakeChannels: boolean
  intakeChannelsComments?: string
  hasDefinedResponseTimelines: boolean
  responseTimelineComments?: string
  hasEscalationProcess: boolean
  escalationComments?: string
  mgmtReportingInPlace: boolean
  boardReportingInPlace: boolean
  reportingComments?: string
  trendAnalysisPerformed: boolean
  trendAnalysisComments?: string
  remediationProcessDocumented: boolean
  remediationComments?: string
  programReviewedAnnually: boolean
  lastReviewDate?: string
  governanceOverallComments?: string
}

export default function ComplaintAuditWizard({ clientId, auditId }: ComplaintAuditWizardProps) {
  const router = useRouter()
  const { user } = useAuth()
  const { getClient } = useClients()
  const client = getClient(clientId)
  const [currentStep, setCurrentStep] = useState<WizardStep>('setup')
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedAuditId, setSavedAuditId] = useState<string | null>(auditId || null)

  const [auditData, setAuditData] = useState<AuditData>({
    name: '',
    periodStart: '',
    periodEnd: '',
    periodLabel: '',
    objective: 'Evaluate the adequacy of the consumer complaint handling program, identify trends and root causes, flag UDAAP and Fair Lending risks, and produce an examiner-ready report.',
    scopeSummary: '',
    leadAuditorId: '',
    status: 'DRAFT',
    riskRating: '',
    riskScore: null,
    trendSummary: '',
    hotspotSummary: '',
    metricsNotes: '',
    summaryConclusion: '',
    keyRecommendations: '',
    internalNotes: '',
    clientSummaryNotes: '',
  })

  const [complaints, setComplaints] = useState<ComplaintItem[]>([])
  const [findings, setFindings] = useState<Finding[]>([])
  const [documents, setDocuments] = useState<Document[]>([])
  const [governance, setGovernance] = useState<Governance>({
    hasComplaintPolicy: false,
    hasDocumentedProcedures: false,
    hasCentralizedLog: false,
    hasMultipleIntakeChannels: false,
    hasDefinedResponseTimelines: false,
    hasEscalationProcess: false,
    mgmtReportingInPlace: false,
    boardReportingInPlace: false,
    trendAnalysisPerformed: false,
    remediationProcessDocumented: false,
    programReviewedAnnually: false,
  })
  const [availableUsers, setAvailableUsers] = useState<Array<{ id: string; first_name: string | null; last_name: string | null; email: string }>>([])
  const [availablePeople, setAvailablePeople] = useState<Array<{ id: string; full_name: string; role?: string }>>([])

  useEffect(() => {
    loadUsers()
    loadPeople()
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

  const loadPeople = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}/people`)
      if (response.ok) {
        const data = await response.json()
        setAvailablePeople(data.people || [])
      }
    } catch (error) {
      console.error('Error loading people:', error)
    }
  }

  const loadAudit = async () => {
    if (!auditId) return
    try {
      setIsLoading(true)
      const response = await fetch(`/api/clients/${clientId}/complaint-audits/${auditId}`)
      if (response.ok) {
        const data = await response.json()
        const audit = data.audit
        
        setAuditData({
          name: audit.name || '',
          periodStart: audit.period_start ? (new Date(audit.period_start).toISOString().split('T')[0] ?? '') : '',
          periodEnd: audit.period_end ? (new Date(audit.period_end).toISOString().split('T')[0] ?? '') : '',
          periodLabel: audit.period_label || '',
          objective: audit.objective || '',
          scopeSummary: audit.scope_summary || '',
          leadAuditorId: audit.lead_auditor_id || '',
          status: audit.status || 'DRAFT',
          riskRating: audit.risk_rating || '',
          riskScore: audit.risk_score || null,
          trendSummary: audit.trend_summary || '',
          hotspotSummary: audit.hotspot_summary || '',
          metricsNotes: audit.metrics_notes || '',
          summaryConclusion: audit.summary_conclusion || '',
          keyRecommendations: audit.key_recommendations || '',
          internalNotes: audit.internal_notes || '',
          clientSummaryNotes: audit.client_summary_notes || '',
        })

        // Load complaints
        if (audit.complaints) {
          setComplaints(audit.complaints.map((c: any) => ({
            id: c.id,
            complaintLogId: c.complaint_log_id,
            complaintId: c.complaint_id,
            receivedDate: c.received_date ? new Date(c.received_date).toISOString().split('T')[0] : '',
            source: c.source,
            channel: c.channel,
            consumerName: c.consumer_name,
            loanId: c.loan_id,
            loanNumber: c.loan_number,
            state: c.state,
            productType: c.product_type,
            issueCategory: c.issue_category,
            issueSubcategory: c.issue_subcategory,
            complaintSummary: c.complaint_summary,
            investigationSummary: c.investigation_summary,
            rootCauseCategory: c.root_cause_category,
            rootCauseNotes: c.root_cause_notes,
            resolutionSummary: c.resolution_summary,
            resolutionDate: c.resolution_date ? new Date(c.resolution_date).toISOString().split('T')[0] : '',
            timeToResolveDays: c.time_to_resolve_days,
            withinPolicyTimeline: c.within_policy_timeline,
            status: c.status,
            escalationLevel: c.escalation_level,
            severity: c.severity,
            udaapFlag: c.udaap_flag,
            fairLendingFlag: c.fair_lending_flag,
            documentationComplete: c.documentation_complete,
            vendorInvolved: c.vendor_involved,
            vendorName: c.vendor_name,
            loId: c.lo_id,
            loName: c.lo_name,
            branchName: c.branch_name,
            notes: c.notes,
          })))
        }

        // Load findings
        if (audit.findings) {
          setFindings(audit.findings.map((f: any) => ({
            id: f.id,
            category: f.category,
            severity: f.severity,
            title: f.title,
            description: f.description,
            regCitation: f.reg_citation,
            policyRef: f.policy_ref,
            controlImpact: f.control_impact,
            recommendation: f.recommendation,
            managementResponse: f.management_response,
            complaintAuditItemId: f.complaint_audit_item_id,
            resolved: f.resolved,
          })))
        }

        // Load documents
        if (audit.documents) {
          setDocuments(audit.documents.map((d: any) => ({
            id: d.id,
            type: d.type,
            label: d.label,
            url: d.url,
            notes: d.notes,
          })))
        }

        // Load governance
        if (audit.governance_review) {
          const g = audit.governance_review
          setGovernance({
            hasComplaintPolicy: g.has_complaint_policy || false,
            complaintPolicyAdequate: g.complaint_policy_adequate,
            complaintPolicyComments: g.complaint_policy_comments,
            hasDocumentedProcedures: g.has_documented_procedures || false,
            proceduresAdequate: g.procedures_adequate,
            proceduresComments: g.procedures_comments,
            hasCentralizedLog: g.has_centralized_log || false,
            logCompletenessAdequate: g.log_completeness_adequate,
            logComments: g.log_comments,
            hasMultipleIntakeChannels: g.has_multiple_intake_channels || false,
            intakeChannelsComments: g.intake_channels_comments,
            hasDefinedResponseTimelines: g.has_defined_response_timelines || false,
            responseTimelineComments: g.response_timeline_comments,
            hasEscalationProcess: g.has_escalation_process || false,
            escalationComments: g.escalation_comments,
            mgmtReportingInPlace: g.mgmt_reporting_in_place || false,
            boardReportingInPlace: g.board_reporting_in_place || false,
            reportingComments: g.reporting_comments,
            trendAnalysisPerformed: g.trend_analysis_performed || false,
            trendAnalysisComments: g.trend_analysis_comments,
            remediationProcessDocumented: g.remediation_process_documented || false,
            remediationComments: g.remediation_comments,
            programReviewedAnnually: g.program_reviewed_annually || false,
            lastReviewDate: g.last_review_date ? new Date(g.last_review_date).toISOString().split('T')[0] : '',
            governanceOverallComments: g.governance_overall_comments,
          })
        }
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
        ? `/api/clients/${clientId}/complaint-audits/${savedAuditId}`
        : `/api/clients/${clientId}/complaint-audits`

      const method = savedAuditId ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: auditData.name,
          periodStart: auditData.periodStart,
          periodEnd: auditData.periodEnd,
          periodLabel: auditData.periodLabel,
          objective: auditData.objective,
          scopeSummary: auditData.scopeSummary,
          leadAuditorId: auditData.leadAuditorId,
          status: finalize ? 'FINALIZED' : auditData.status,
          riskRating: auditData.riskRating,
          riskScore: auditData.riskScore,
          trendSummary: auditData.trendSummary,
          hotspotSummary: auditData.hotspotSummary,
          metricsNotes: auditData.metricsNotes,
          summaryConclusion: auditData.summaryConclusion,
          keyRecommendations: auditData.keyRecommendations,
          internalNotes: auditData.internalNotes,
          clientSummaryNotes: auditData.clientSummaryNotes,
          finalize,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        if (errorData.errors && Array.isArray(errorData.errors)) {
          setError(errorData.errors.join(', '))
        } else {
          setError(errorData.error || 'Failed to save audit')
        }
        return false
      }

      const data = await response.json()
      if (!savedAuditId) {
        setSavedAuditId(data.audit.id)
      }

      // Save complaints
      if (savedAuditId || data.audit.id) {
        const auditIdToUse = savedAuditId || data.audit.id
        await saveComplaints(auditIdToUse)
        await saveFindings(auditIdToUse)
        await saveDocuments(auditIdToUse)
        await saveGovernance(auditIdToUse)
      }

      if (finalize) {
        router.push(`/clients/${clientId}/complaint-audits/${savedAuditId || data.audit.id}`)
      }

      return true
    } catch (error: any) {
      console.error('Error saving audit:', error)
      setError(error.message || 'Failed to save audit')
      return false
    } finally {
      setIsSaving(false)
    }
  }

  const saveComplaints = async (auditId: string) => {
    for (const complaint of complaints) {
      try {
        if (complaint.id) {
          await fetch(`/api/clients/${clientId}/complaint-audits/${auditId}/items/${complaint.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(complaint),
          })
        } else {
          await fetch(`/api/clients/${clientId}/complaint-audits/${auditId}/items`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(complaint),
          })
        }
      } catch (error) {
        console.error('Error saving complaint:', error)
      }
    }
  }

  const saveFindings = async (auditId: string) => {
    for (const finding of findings) {
      try {
        if (finding.id) {
          await fetch(`/api/clients/${clientId}/complaint-audits/${auditId}/findings/${finding.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(finding),
          })
        } else {
          await fetch(`/api/clients/${clientId}/complaint-audits/${auditId}/findings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(finding),
          })
        }
      } catch (error) {
        console.error('Error saving finding:', error)
      }
    }
  }

  const saveDocuments = async (auditId: string) => {
    for (const document of documents) {
      try {
        if (document.id) {
          await fetch(`/api/clients/${clientId}/complaint-audits/${auditId}/documents/${document.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(document),
          })
        } else {
          await fetch(`/api/clients/${clientId}/complaint-audits/${auditId}/documents`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(document),
          })
        }
      } catch (error) {
        console.error('Error saving document:', error)
      }
    }
  }

  const saveGovernance = async (auditId: string) => {
    try {
      await fetch(`/api/clients/${clientId}/complaint-audits/${auditId}/governance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(governance),
      })
    } catch (error) {
      console.error('Error saving governance:', error)
    }
  }

  const steps: { id: WizardStep; label: string }[] = [
    { id: 'setup', label: 'Audit Setup' },
    { id: 'complaints', label: 'Complaints in Scope' },
    { id: 'trends', label: 'Trend Analysis' },
    { id: 'governance', label: 'Governance Review' },
    { id: 'documents', label: 'Documents & Evidence' },
    { id: 'findings', label: 'Findings & Recommendations' },
    { id: 'summary', label: 'Summary & Finalize' },
  ]

  const canProceed = () => {
    switch (currentStep) {
      case 'setup':
        return auditData.name.trim() !== ''
      case 'complaints':
        return true
      case 'trends':
        return true
      case 'governance':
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

  const handleNext = async () => {
    if (!canProceed()) return

    // Save on each step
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
    const success = await saveAudit(true)
    if (success) {
      router.push(`/clients/${clientId}/complaint-audits/${savedAuditId}`)
    }
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 'setup':
        return <SetupStep auditData={auditData} setAuditData={setAuditData} availableUsers={availableUsers} />
      case 'complaints':
        return (
          <ComplaintsStep
            complaints={complaints}
            setComplaints={setComplaints}
            availablePeople={availablePeople}
            auditId={savedAuditId}
          />
        )
      case 'trends':
        return (
          <TrendsStep
            auditData={auditData}
            setAuditData={setAuditData}
            complaints={complaints}
          />
        )
      case 'governance':
        return <GovernanceStep governance={governance} setGovernance={setGovernance} />
      case 'documents':
        return <DocumentsStep documents={documents} setDocuments={setDocuments} auditId={savedAuditId} />
      case 'findings':
        return (
          <FindingsStep
            findings={findings}
            setFindings={setFindings}
            complaints={complaints}
          />
        )
      case 'summary':
        return (
          <SummaryStep
            auditData={auditData}
            setAuditData={setAuditData}
            complaints={complaints}
            findings={findings}
            documents={documents}
            governance={governance}
            clientId={clientId}
            clientName={client?.name || ''}
            onFinalize={handleFinalize}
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

  const currentStepIndex = steps.findIndex((s) => s.id === currentStep)

  return (
    <div className="max-w-6xl mx-auto">
      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center flex-1">
              <div className="flex flex-col items-center flex-1">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                    index <= currentStepIndex
                      ? 'bg-[#035F9E] text-white'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {index + 1}
                </div>
                <span className="mt-2 text-xs text-center text-gray-600 dark:text-gray-400">{step.label}</span>
              </div>
              {index < steps.length - 1 && (
                <div
                  className={`h-1 flex-1 mx-2 ${
                    index < currentStepIndex ? 'bg-[#035F9E]' : 'bg-gray-200 dark:bg-gray-700'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
            <p className="text-red-800 dark:text-red-200">{error}</p>
          </div>
        </div>
      )}

      {/* Step Content */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 mb-6">
        {renderStepContent()}
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {currentStepIndex > 0 && (
            <button
              onClick={handleBack}
              className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          )}
          <button
            onClick={handleSaveDraft}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving...' : 'Save Draft'}
          </button>
        </div>
        <div>
          {currentStepIndex < steps.length - 1 ? (
            <button
              onClick={handleNext}
              disabled={!canProceed() || isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleFinalize}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:opacity-50"
            >
              <CheckCircle className="w-4 h-4" />
              Mark as Finalized
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// Step 1: Setup Step
function SetupStep({ auditData, setAuditData, availableUsers }: any) {
  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Audit Setup</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Review Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={auditData.name}
            onChange={(e) => setAuditData({ ...auditData, name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            placeholder="e.g., 2025 Q1 Consumer Complaint Program Review"
          />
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
            Period Label
          </label>
          <input
            type="text"
            value={auditData.periodLabel}
            onChange={(e) => setAuditData({ ...auditData, periodLabel: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            placeholder="e.g., Q1 2025 or Calendar Year 2024"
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
                {user.first_name || ''} {user.last_name || ''} ({user.email})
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
            placeholder="e.g., All complaints from internal log + CFPB portal for period; includes all products and channels."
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

// Step 2: Complaints Step
function ComplaintsStep({ complaints, setComplaints, availablePeople, auditId }: any) {
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [filterSource, setFilterSource] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterSeverity, setFilterSeverity] = useState('')
  const [newComplaint, setNewComplaint] = useState<Partial<ComplaintItem>>({
    receivedDate: '',
    source: 'INTERNAL',
    channel: 'PHONE',
    issueCategory: 'OTHER',
    complaintSummary: '',
    status: 'OPEN',
    escalationLevel: 'NONE',
    severity: 'LOW',
    documentationComplete: false,
  })

  const sources = ['CFPB', 'NMLS', 'STATE_REGULATOR', 'INTERNAL', 'LENDER_PARTNER', 'INVESTOR', 'SOCIAL_MEDIA', 'EMAIL', 'PHONE', 'WEB_PORTAL', 'LETTER', 'OTHER']
  const channels = ['PHONE', 'EMAIL', 'WEB_PORTAL', 'SOCIAL_MEDIA', 'IN_PERSON', 'LETTER', 'OTHER']
  const issueCategories = ['DISCLOSURES_TRID', 'FEES_CHARGES', 'CLOSING_DELAY', 'RATE_LOCK', 'UNDERWRITING_DECISION', 'APPRAISAL', 'CUSTOMER_SERVICE', 'ADVERTISING_MARKETING', 'LO_CONDUCT', 'SERVICING', 'ESCROW', 'CREDIT_REPORTING', 'FAIR_LENDING', 'UDAAP', 'OTHER']
  const rootCauses = ['PROCESS_ERROR', 'TRAINING_GAP', 'SYSTEM_ERROR', 'VENDOR_ERROR', 'LO_BEHAVIOR', 'MISCOMMUNICATION', 'DOCUMENT_DEFICIENCY', 'POLICY_GAP', 'COMPLIANCE_FAILURE', 'PRODUCT_DESIGN', 'OTHER']
  const statuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED_NO_RESPONSE', 'REFERRED', 'WITHDRAWN']
  const escalationLevels = ['NONE', 'MANAGEMENT', 'COMPLIANCE', 'LEGAL', 'EXECUTIVE']
  const severities = ['LOW', 'MODERATE', 'HIGH', 'CRITICAL']

  // Calculate metrics
  const totalComplaints = complaints.length
  const bySource = complaints.reduce((acc: any, c: ComplaintItem) => {
    acc[c.source] = (acc[c.source] || 0) + 1
    return acc
  }, {})
  const bySeverity = complaints.reduce((acc: any, c: ComplaintItem) => {
    acc[c.severity] = (acc[c.severity] || 0) + 1
    return acc
  }, {})
  const highRiskCount = complaints.filter((c: ComplaintItem) => 
    c.severity === 'HIGH' || c.severity === 'CRITICAL' || c.udaapFlag || c.fairLendingFlag
  ).length
  const resolvedComplaints = complaints.filter((c: ComplaintItem) => c.status === 'RESOLVED')
  const avgTimeToResolve = resolvedComplaints.length > 0
    ? resolvedComplaints.reduce((sum: number, c: ComplaintItem) => sum + (c.timeToResolveDays || 0), 0) / resolvedComplaints.length
    : 0
  const withinPolicy = resolvedComplaints.filter((c: ComplaintItem) => c.withinPolicyTimeline).length
  const percentWithinPolicy = resolvedComplaints.length > 0 ? (withinPolicy / resolvedComplaints.length) * 100 : 0

  const handleAdd = () => {
    if (!newComplaint.complaintSummary || !newComplaint.receivedDate) return
    if (editingIndex !== null) {
      const updated = [...complaints]
      updated[editingIndex] = newComplaint as ComplaintItem
      setComplaints(updated)
      setEditingIndex(null)
    } else {
      setComplaints([...complaints, newComplaint as ComplaintItem])
    }
    setNewComplaint({
      receivedDate: '',
      source: 'INTERNAL',
      channel: 'PHONE',
      issueCategory: 'OTHER',
      complaintSummary: '',
      status: 'OPEN',
      escalationLevel: 'NONE',
      severity: 'LOW',
      documentationComplete: false,
    })
    setShowAddModal(false)
  }

  const handleDelete = (index: number) => {
    setComplaints(complaints.filter((_: any, i: number) => i !== index))
  }

  const handleEdit = (index: number) => {
    setNewComplaint(complaints[index])
    setEditingIndex(index)
    setShowAddModal(true)
  }

  const filteredComplaints = complaints.filter((c: ComplaintItem) => {
    if (filterSource && c.source !== filterSource) return false
    if (filterCategory && c.issueCategory !== filterCategory) return false
    if (filterSeverity && c.severity !== filterSeverity) return false
    return true
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Complaints in Scope</h3>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Complaint
        </button>
      </div>

      {/* Metrics Summary */}
      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        <div>
          <span className="text-gray-600 dark:text-gray-400">Total Complaints:</span>
          <span className="ml-2 font-semibold">{totalComplaints}</span>
        </div>
        <div>
          <span className="text-gray-600 dark:text-gray-400">High-Risk:</span>
          <span className="ml-2 font-semibold">{highRiskCount}</span>
        </div>
        <div>
          <span className="text-gray-600 dark:text-gray-400">Avg Days to Resolve:</span>
          <span className="ml-2 font-semibold">{avgTimeToResolve.toFixed(1)}</span>
        </div>
        <div>
          <span className="text-gray-600 dark:text-gray-400">% Within Policy:</span>
          <span className="ml-2 font-semibold">{percentWithinPolicy.toFixed(1)}%</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <select
          value={filterSource}
          onChange={(e) => setFilterSource(e.target.value)}
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
        >
          <option value="">All Sources</option>
          {sources.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
        >
          <option value="">All Categories</option>
          {issueCategories.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
        </select>
        <select
          value={filterSeverity}
          onChange={(e) => setFilterSeverity(e.target.value)}
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
        >
          <option value="">All Severities</option>
          {severities.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold">{editingIndex !== null ? 'Edit' : 'Add'} Complaint</h4>
              <button onClick={() => { setShowAddModal(false); setEditingIndex(null) }} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Complaint ID / Reference</label>
                <input
                  type="text"
                  value={newComplaint.complaintId || ''}
                  onChange={(e) => setNewComplaint({ ...newComplaint, complaintId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Received Date *</label>
                <input
                  type="date"
                  value={newComplaint.receivedDate || ''}
                  onChange={(e) => setNewComplaint({ ...newComplaint, receivedDate: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Source *</label>
                <select
                  value={newComplaint.source || 'INTERNAL'}
                  onChange={(e) => setNewComplaint({ ...newComplaint, source: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {sources.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Channel</label>
                <select
                  value={newComplaint.channel || 'PHONE'}
                  onChange={(e) => setNewComplaint({ ...newComplaint, channel: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {channels.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Consumer Name</label>
                <input
                  type="text"
                  value={newComplaint.consumerName || ''}
                  onChange={(e) => setNewComplaint({ ...newComplaint, consumerName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Loan Number</label>
                <input
                  type="text"
                  value={newComplaint.loanNumber || ''}
                  onChange={(e) => setNewComplaint({ ...newComplaint, loanNumber: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">State</label>
                <input
                  type="text"
                  value={newComplaint.state || ''}
                  onChange={(e) => setNewComplaint({ ...newComplaint, state: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Product Type</label>
                <input
                  type="text"
                  value={newComplaint.productType || ''}
                  onChange={(e) => setNewComplaint({ ...newComplaint, productType: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="e.g., Conventional, FHA, Non-QM"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Issue Category *</label>
                <select
                  value={newComplaint.issueCategory || 'OTHER'}
                  onChange={(e) => setNewComplaint({ ...newComplaint, issueCategory: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {issueCategories.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Issue Subcategory</label>
                <input
                  type="text"
                  value={newComplaint.issueSubcategory || ''}
                  onChange={(e) => setNewComplaint({ ...newComplaint, issueSubcategory: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1">Complaint Summary *</label>
                <textarea
                  value={newComplaint.complaintSummary || ''}
                  onChange={(e) => setNewComplaint({ ...newComplaint, complaintSummary: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Severity *</label>
                <select
                  value={newComplaint.severity || 'LOW'}
                  onChange={(e) => setNewComplaint({ ...newComplaint, severity: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {severities.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Status *</label>
                <select
                  value={newComplaint.status || 'OPEN'}
                  onChange={(e) => setNewComplaint({ ...newComplaint, status: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Escalation Level</label>
                <select
                  value={newComplaint.escalationLevel || 'NONE'}
                  onChange={(e) => setNewComplaint({ ...newComplaint, escalationLevel: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {escalationLevels.map(e => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={newComplaint.udaapFlag || false}
                  onChange={(e) => setNewComplaint({ ...newComplaint, udaapFlag: e.target.checked })}
                  className="w-4 h-4"
                />
                <label className="text-sm font-medium">UDAAP Flag</label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={newComplaint.fairLendingFlag || false}
                  onChange={(e) => setNewComplaint({ ...newComplaint, fairLendingFlag: e.target.checked })}
                  className="w-4 h-4"
                />
                <label className="text-sm font-medium">Fair Lending Flag</label>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">LO (select from People)</label>
                <select
                  value={newComplaint.loId || ''}
                  onChange={(e) => {
                    const person = availablePeople.find((p: any) => p.id === e.target.value)
                    setNewComplaint({ 
                      ...newComplaint, 
                      loId: e.target.value,
                      loName: person ? person.full_name : ''
                    })
                  }}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">None</option>
                  {availablePeople.map((p: any) => (
                    <option key={p.id} value={p.id}>{p.full_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Branch Name</label>
                <input
                  type="text"
                  value={newComplaint.branchName || ''}
                  onChange={(e) => setNewComplaint({ ...newComplaint, branchName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1">Investigation Summary</label>
                <textarea
                  value={newComplaint.investigationSummary || ''}
                  onChange={(e) => setNewComplaint({ ...newComplaint, investigationSummary: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Root Cause Category</label>
                <select
                  value={newComplaint.rootCauseCategory || ''}
                  onChange={(e) => setNewComplaint({ ...newComplaint, rootCauseCategory: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">None</option>
                  {rootCauses.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Resolution Date</label>
                <input
                  type="date"
                  value={newComplaint.resolutionDate || ''}
                  onChange={(e) => {
                    const received = new Date(newComplaint.receivedDate || '')
                    const resolved = new Date(e.target.value)
                    const days = Math.floor((resolved.getTime() - received.getTime()) / (1000 * 60 * 60 * 24))
                    setNewComplaint({ 
                      ...newComplaint, 
                      resolutionDate: e.target.value,
                      timeToResolveDays: days > 0 ? days : undefined
                    })
                  }}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={newComplaint.withinPolicyTimeline || false}
                  onChange={(e) => setNewComplaint({ ...newComplaint, withinPolicyTimeline: e.target.checked })}
                  className="w-4 h-4"
                />
                <label className="text-sm font-medium">Within Policy Timeline</label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={newComplaint.documentationComplete || false}
                  onChange={(e) => setNewComplaint({ ...newComplaint, documentationComplete: e.target.checked })}
                  className="w-4 h-4"
                />
                <label className="text-sm font-medium">Documentation Complete</label>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea
                  value={newComplaint.notes || ''}
                  onChange={(e) => setNewComplaint({ ...newComplaint, notes: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={handleAdd} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg">
                {editingIndex !== null ? 'Update' : 'Add'}
              </button>
              <button onClick={() => { setShowAddModal(false); setEditingIndex(null) }} className="flex-1 px-4 py-2 border rounded-lg">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Complaints Table */}
      {filteredComplaints.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No complaints added yet. Click "Add Complaint" to get started.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold">ID</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Received</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Source</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Category</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Severity</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Flags</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredComplaints.map((complaint: ComplaintItem, index: number) => (
                <tr key={index}>
                  <td className="px-4 py-3 text-sm">{complaint.complaintId || 'N/A'}</td>
                  <td className="px-4 py-3 text-sm">{complaint.receivedDate ? new Date(complaint.receivedDate).toLocaleDateString() : 'N/A'}</td>
                  <td className="px-4 py-3 text-sm">{complaint.source}</td>
                  <td className="px-4 py-3 text-sm">{complaint.issueCategory.replace(/_/g, ' ')}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className={`px-2 py-1 rounded text-xs ${
                      complaint.severity === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                      complaint.severity === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                      complaint.severity === 'MODERATE' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {complaint.severity}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">{complaint.status}</td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex gap-1">
                      {complaint.udaapFlag && <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded">UDAAP</span>}
                      {complaint.fairLendingFlag && <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">FL</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(index)} className="text-blue-600 hover:text-blue-800">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(index)} className="text-red-600 hover:text-red-800">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// Step 3: Trends Step
function TrendsStep({ auditData, setAuditData, complaints }: any) {
  // Calculate trends from complaints
  const byCategory = complaints.reduce((acc: any, c: ComplaintItem) => {
    acc[c.issueCategory] = (acc[c.issueCategory] || 0) + 1
    return acc
  }, {})
  const bySource = complaints.reduce((acc: any, c: ComplaintItem) => {
    acc[c.source] = (acc[c.source] || 0) + 1
    return acc
  }, {})
  const byState = complaints.reduce((acc: any, c: ComplaintItem) => {
    if (c.state) acc[c.state] = (acc[c.state] || 0) + 1
    return acc
  }, {})
  const byLO = complaints.reduce((acc: any, c: ComplaintItem) => {
    if (c.loName) acc[c.loName] = (acc[c.loName] || 0) + 1
    return acc
  }, {})
  const byVendor = complaints.reduce((acc: any, c: ComplaintItem) => {
    if (c.vendorName) acc[c.vendorName] = (acc[c.vendorName] || 0) + 1
    return acc
  }, {})

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Trend Analysis & Hotspots</h3>
      
      {/* Analytics Display */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
          <h4 className="font-semibold mb-3">By Issue Category</h4>
          <div className="space-y-2">
            {Object.entries(byCategory).map(([cat, count]: [string, any]) => (
              <div key={cat} className="flex justify-between">
                <span className="text-sm">{cat.replace(/_/g, ' ')}</span>
                <span className="font-semibold">{count} ({(count / complaints.length * 100).toFixed(1)}%)</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
          <h4 className="font-semibold mb-3">By Source</h4>
          <div className="space-y-2">
            {Object.entries(bySource).map(([src, count]: [string, any]) => (
              <div key={src} className="flex justify-between">
                <span className="text-sm">{src}</span>
                <span className="font-semibold">{count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
          <h4 className="font-semibold mb-3">By State</h4>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {Object.entries(byState).map(([state, count]: [string, any]) => (
              <div key={state} className="flex justify-between">
                <span className="text-sm">{state}</span>
                <span className="font-semibold">{count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
          <h4 className="font-semibold mb-3">LOs with Multiple Complaints</h4>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {Object.entries(byLO)
              .filter(([_, count]: [string, any]) => count >= 2)
              .map(([lo, count]: [string, any]) => (
                <div key={lo} className="flex justify-between">
                  <span className="text-sm">{lo}</span>
                  <span className="font-semibold text-red-600">{count}</span>
                </div>
              ))}
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Trend Summary
        </label>
        <textarea
          value={auditData.trendSummary}
          onChange={(e) => setAuditData({ ...auditData, trendSummary: e.target.value })}
          rows={5}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          placeholder="Summarize key themes across complaints (e.g., repeated fee disputes, TRID timing issues, LO communication)."
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Hotspot Summary
        </label>
        <textarea
          value={auditData.hotspotSummary}
          onChange={(e) => setAuditData({ ...auditData, hotspotSummary: e.target.value })}
          rows={5}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          placeholder="LOs/branches/vendors/states with multiple complaints."
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Metrics Notes
        </label>
        <textarea
          value={auditData.metricsNotes}
          onChange={(e) => setAuditData({ ...auditData, metricsNotes: e.target.value })}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          placeholder="Note context (e.g., 'Spike in Q1 due to investor change.')"
        />
      </div>
    </div>
  )
}

// Step 4: Governance Step
function GovernanceStep({ governance, setGovernance }: any) {
  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Governance & Program Review</h3>
      
      {/* Policy & Procedures */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <h4 className="font-semibold mb-4">Policy & Procedures</h4>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Has Complaint Policy</label>
            <input
              type="checkbox"
              checked={governance.hasComplaintPolicy}
              onChange={(e) => setGovernance({ ...governance, hasComplaintPolicy: e.target.checked })}
              className="w-4 h-4"
            />
          </div>
          {governance.hasComplaintPolicy && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Policy Adequate?</label>
                <select
                  value={governance.complaintPolicyAdequate === null ? '' : governance.complaintPolicyAdequate ? 'yes' : 'no'}
                  onChange={(e) => setGovernance({ 
                    ...governance, 
                    complaintPolicyAdequate: e.target.value === '' ? null : e.target.value === 'yes' 
                  })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">Unknown</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Policy Comments</label>
                <textarea
                  value={governance.complaintPolicyComments || ''}
                  onChange={(e) => setGovernance({ ...governance, complaintPolicyComments: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
            </>
          )}
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Has Documented Procedures</label>
            <input
              type="checkbox"
              checked={governance.hasDocumentedProcedures}
              onChange={(e) => setGovernance({ ...governance, hasDocumentedProcedures: e.target.checked })}
              className="w-4 h-4"
            />
          </div>
          {governance.hasDocumentedProcedures && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Procedures Adequate?</label>
                <select
                  value={governance.proceduresAdequate === null ? '' : governance.proceduresAdequate ? 'yes' : 'no'}
                  onChange={(e) => setGovernance({ 
                    ...governance, 
                    proceduresAdequate: e.target.value === '' ? null : e.target.value === 'yes' 
                  })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">Unknown</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Procedures Comments</label>
                <textarea
                  value={governance.proceduresComments || ''}
                  onChange={(e) => setGovernance({ ...governance, proceduresComments: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Systems & Intake */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <h4 className="font-semibold mb-4">Systems & Intake</h4>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Has Centralized Log</label>
            <input
              type="checkbox"
              checked={governance.hasCentralizedLog}
              onChange={(e) => setGovernance({ ...governance, hasCentralizedLog: e.target.checked })}
              className="w-4 h-4"
            />
          </div>
          {governance.hasCentralizedLog && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Log Completeness Adequate?</label>
                <select
                  value={governance.logCompletenessAdequate === null ? '' : governance.logCompletenessAdequate ? 'yes' : 'no'}
                  onChange={(e) => setGovernance({ 
                    ...governance, 
                    logCompletenessAdequate: e.target.value === '' ? null : e.target.value === 'yes' 
                  })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">Unknown</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Log Comments</label>
                <textarea
                  value={governance.logComments || ''}
                  onChange={(e) => setGovernance({ ...governance, logComments: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
            </>
          )}
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Has Multiple Intake Channels</label>
            <input
              type="checkbox"
              checked={governance.hasMultipleIntakeChannels}
              onChange={(e) => setGovernance({ ...governance, hasMultipleIntakeChannels: e.target.checked })}
              className="w-4 h-4"
            />
          </div>
          {governance.hasMultipleIntakeChannels && (
            <div>
              <label className="block text-sm font-medium mb-1">Intake Channels Comments</label>
              <textarea
                value={governance.intakeChannelsComments || ''}
                onChange={(e) => setGovernance({ ...governance, intakeChannelsComments: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          )}
        </div>
      </div>

      {/* Response, Escalation & Timeliness */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <h4 className="font-semibold mb-4">Response, Escalation & Timeliness</h4>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Has Defined Response Timelines</label>
            <input
              type="checkbox"
              checked={governance.hasDefinedResponseTimelines}
              onChange={(e) => setGovernance({ ...governance, hasDefinedResponseTimelines: e.target.checked })}
              className="w-4 h-4"
            />
          </div>
          {governance.hasDefinedResponseTimelines && (
            <div>
              <label className="block text-sm font-medium mb-1">Response Timeline Comments</label>
              <textarea
                value={governance.responseTimelineComments || ''}
                onChange={(e) => setGovernance({ ...governance, responseTimelineComments: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          )}
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Has Escalation Process</label>
            <input
              type="checkbox"
              checked={governance.hasEscalationProcess}
              onChange={(e) => setGovernance({ ...governance, hasEscalationProcess: e.target.checked })}
              className="w-4 h-4"
            />
          </div>
          {governance.hasEscalationProcess && (
            <div>
              <label className="block text-sm font-medium mb-1">Escalation Comments</label>
              <textarea
                value={governance.escalationComments || ''}
                onChange={(e) => setGovernance({ ...governance, escalationComments: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          )}
        </div>
      </div>

      {/* Reporting & Oversight */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <h4 className="font-semibold mb-4">Reporting & Oversight</h4>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Management Reporting In Place</label>
            <input
              type="checkbox"
              checked={governance.mgmtReportingInPlace}
              onChange={(e) => setGovernance({ ...governance, mgmtReportingInPlace: e.target.checked })}
              className="w-4 h-4"
            />
          </div>
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Board Reporting In Place</label>
            <input
              type="checkbox"
              checked={governance.boardReportingInPlace}
              onChange={(e) => setGovernance({ ...governance, boardReportingInPlace: e.target.checked })}
              className="w-4 h-4"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Reporting Comments</label>
            <textarea
              value={governance.reportingComments || ''}
              onChange={(e) => setGovernance({ ...governance, reportingComments: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* Trend Analysis & Remediation */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <h4 className="font-semibold mb-4">Trend Analysis & Remediation</h4>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Trend Analysis Performed</label>
            <input
              type="checkbox"
              checked={governance.trendAnalysisPerformed}
              onChange={(e) => setGovernance({ ...governance, trendAnalysisPerformed: e.target.checked })}
              className="w-4 h-4"
            />
          </div>
          {governance.trendAnalysisPerformed && (
            <div>
              <label className="block text-sm font-medium mb-1">Trend Analysis Comments</label>
              <textarea
                value={governance.trendAnalysisComments || ''}
                onChange={(e) => setGovernance({ ...governance, trendAnalysisComments: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          )}
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Remediation Process Documented</label>
            <input
              type="checkbox"
              checked={governance.remediationProcessDocumented}
              onChange={(e) => setGovernance({ ...governance, remediationProcessDocumented: e.target.checked })}
              className="w-4 h-4"
            />
          </div>
          {governance.remediationProcessDocumented && (
            <div>
              <label className="block text-sm font-medium mb-1">Remediation Comments</label>
              <textarea
                value={governance.remediationComments || ''}
                onChange={(e) => setGovernance({ ...governance, remediationComments: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          )}
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Program Reviewed Annually</label>
            <input
              type="checkbox"
              checked={governance.programReviewedAnnually}
              onChange={(e) => setGovernance({ ...governance, programReviewedAnnually: e.target.checked })}
              className="w-4 h-4"
            />
          </div>
          {governance.programReviewedAnnually && (
            <div>
              <label className="block text-sm font-medium mb-1">Last Review Date</label>
              <input
                type="date"
                value={governance.lastReviewDate || ''}
                onChange={(e) => setGovernance({ ...governance, lastReviewDate: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-1">Governance Overall Comments</label>
            <textarea
              value={governance.governanceOverallComments || ''}
              onChange={(e) => setGovernance({ ...governance, governanceOverallComments: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

// Step 5: Documents Step
function DocumentsStep({ documents, setDocuments, auditId }: any) {
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [newDocument, setNewDocument] = useState<Partial<Document>>({
    type: 'OTHER_SUPPORT',
    label: '',
    url: '',
    notes: '',
  })

  const documentTypes = [
    'COMPLAINT_POLICY',
    'COMPLAINT_PROCEDURE',
    'COMPLAINT_LOG_EXPORT',
    'REGULATOR_COMPLAINT_EXPORT',
    'CFPB_PORTAL_EXPORT',
    'SAMPLE_COMPLAINT_FILES',
    'BOARD_REPORT',
    'MANAGEMENT_REPORT',
    'OTHER_SUPPORT',
  ]

  const handleAdd = () => {
    if (!newDocument.label || !newDocument.url) return
    if (editingIndex !== null) {
      const updated = [...documents]
      updated[editingIndex] = newDocument as Document
      setDocuments(updated)
      setEditingIndex(null)
    } else {
      setDocuments([...documents, newDocument as Document])
    }
    setNewDocument({ type: 'OTHER_SUPPORT', label: '', url: '', notes: '' })
    setShowAddModal(false)
  }

  const handleDelete = (index: number) => {
    setDocuments(documents.filter((_: any, i: number) => i !== index))
  }

  const handleEdit = (index: number) => {
    setNewDocument(documents[index])
    setEditingIndex(index)
    setShowAddModal(true)
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // TODO: Implement actual file upload to Supabase Storage
    // For now, just set a placeholder URL
    const url = URL.createObjectURL(file)
    setNewDocument({ ...newDocument, url, label: newDocument.label || file.name })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Documents & Evidence</h3>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Document
        </button>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full">
            <h4 className="text-lg font-semibold mb-4">{editingIndex !== null ? 'Edit' : 'Add'} Document</h4>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Type *</label>
                <select
                  value={newDocument.type || 'OTHER_SUPPORT'}
                  onChange={(e) => setNewDocument({ ...newDocument, type: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {documentTypes.map(t => (
                    <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Label *</label>
                <input
                  type="text"
                  value={newDocument.label || ''}
                  onChange={(e) => setNewDocument({ ...newDocument, label: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">File Upload</label>
                <input
                  type="file"
                  onChange={handleFileUpload}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">URL *</label>
                <input
                  type="text"
                  value={newDocument.url || ''}
                  onChange={(e) => setNewDocument({ ...newDocument, url: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Storage URL or file path"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea
                  value={newDocument.notes || ''}
                  onChange={(e) => setNewDocument({ ...newDocument, notes: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div className="flex gap-2">
                <button onClick={handleAdd} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg">
                  {editingIndex !== null ? 'Update' : 'Add'}
                </button>
                <button onClick={() => { setShowAddModal(false); setEditingIndex(null) }} className="flex-1 px-4 py-2 border rounded-lg">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {documents.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No documents added yet. Click "Add Document" to get started.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold">Type</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Label</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">URL</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {documents.map((doc: Document, index: number) => (
                <tr key={index}>
                  <td className="px-4 py-3 text-sm">{doc.type.replace(/_/g, ' ')}</td>
                  <td className="px-4 py-3 text-sm">{doc.label}</td>
                  <td className="px-4 py-3 text-sm">
                    <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                      View
                    </a>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(index)} className="text-blue-600 hover:text-blue-800">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(index)} className="text-red-600 hover:text-red-800">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// Step 6: Findings Step
function FindingsStep({ findings, setFindings, complaints }: any) {
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [newFinding, setNewFinding] = useState<Partial<Finding>>({
    category: 'OTHER',
    severity: 'LOW',
    title: '',
    description: '',
    recommendation: '',
    resolved: false,
  })

  const categories = ['DOCUMENTATION_GAP', 'GOVERNANCE_ISSUE', 'ROOT_CAUSE_FAILURE', 'UDAAP_RISK', 'FAIR_LENDING_RISK', 'OPERATIONAL_ISSUE', 'VENDOR_ISSUE', 'OTHER']
  const severities = ['LOW', 'MODERATE', 'HIGH', 'CRITICAL']

  const handleAdd = () => {
    if (!newFinding.title || !newFinding.description || !newFinding.recommendation) return
    if (editingIndex !== null) {
      const updated = [...findings]
      updated[editingIndex] = newFinding as Finding
      setFindings(updated)
      setEditingIndex(null)
    } else {
      setFindings([...findings, newFinding as Finding])
    }
    setNewFinding({ category: 'OTHER', severity: 'LOW', title: '', description: '', recommendation: '', resolved: false })
    setShowAddModal(false)
  }

  const handleDelete = (index: number) => {
    setFindings(findings.filter((_: any, i: number) => i !== index))
  }

  const handleEdit = (index: number) => {
    setNewFinding(findings[index])
    setEditingIndex(index)
    setShowAddModal(true)
  }

  const byCategory = findings.reduce((acc: any, f: Finding) => {
    acc[f.category] = (acc[f.category] || 0) + 1
    return acc
  }, {})
  const bySeverity = findings.reduce((acc: any, f: Finding) => {
    acc[f.severity] = (acc[f.severity] || 0) + 1
    return acc
  }, {})

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Findings & Recommendations</h3>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Finding
        </button>
      </div>

      {/* Summary Badges */}
      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-600 dark:text-gray-400">Total Findings:</span>
            <span className="ml-2 font-semibold">{findings.length}</span>
          </div>
          <div>
            <span className="text-gray-600 dark:text-gray-400">Critical/High:</span>
            <span className="ml-2 font-semibold text-red-600">
              {(bySeverity.CRITICAL || 0) + (bySeverity.HIGH || 0)}
            </span>
          </div>
          <div>
            <span className="text-gray-600 dark:text-gray-400">UDAAP/Fair Lending:</span>
            <span className="ml-2 font-semibold">
              {(byCategory.UDAAP_RISK || 0) + (byCategory.FAIR_LENDING_RISK || 0)}
            </span>
          </div>
          <div>
            <span className="text-gray-600 dark:text-gray-400">Resolved:</span>
            <span className="ml-2 font-semibold">{findings.filter((f: Finding) => f.resolved).length}</span>
          </div>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold">{editingIndex !== null ? 'Edit' : 'Add'} Finding</h4>
              <button onClick={() => { setShowAddModal(false); setEditingIndex(null) }} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Category *</label>
                  <select
                    value={newFinding.category || 'OTHER'}
                    onChange={(e) => setNewFinding({ ...newFinding, category: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    {categories.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Severity *</label>
                  <select
                    value={newFinding.severity || 'LOW'}
                    onChange={(e) => setNewFinding({ ...newFinding, severity: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    {severities.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Title *</label>
                <input
                  type="text"
                  value={newFinding.title || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, title: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description *</label>
                <textarea
                  value={newFinding.description || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Related Complaint</label>
                <select
                  value={newFinding.complaintAuditItemId || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, complaintAuditItemId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">None</option>
                  {complaints.map((c: ComplaintItem, idx: number) => (
                    <option key={idx} value={c.id || idx.toString()}>
                      {c.complaintId || `Complaint ${idx + 1}`} - {c.complaintSummary.substring(0, 50)}...
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Reg Citation</label>
                <input
                  type="text"
                  value={newFinding.regCitation || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, regCitation: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="e.g., UDAAP standard, CFPB CMS – Complaint Response"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Policy Ref</label>
                <input
                  type="text"
                  value={newFinding.policyRef || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, policyRef: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="e.g., Complaint Policy §3.1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Control Impact</label>
                <textarea
                  value={newFinding.controlImpact || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, controlImpact: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Recommendation *</label>
                <textarea
                  value={newFinding.recommendation || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, recommendation: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Management Response</label>
                <textarea
                  value={newFinding.managementResponse || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, managementResponse: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={newFinding.resolved || false}
                  onChange={(e) => setNewFinding({ ...newFinding, resolved: e.target.checked })}
                  className="w-4 h-4"
                />
                <label className="text-sm font-medium">Resolved</label>
              </div>
              <div className="flex gap-2">
                <button onClick={handleAdd} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg">
                  {editingIndex !== null ? 'Update' : 'Add'}
                </button>
                <button onClick={() => { setShowAddModal(false); setEditingIndex(null) }} className="flex-1 px-4 py-2 border rounded-lg">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {findings.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No findings added yet. Click "Add Finding" to get started.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold">Category</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Severity</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Title</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Related Complaint</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Resolved</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {findings.map((finding: Finding, index: number) => (
                <tr key={index}>
                  <td className="px-4 py-3 text-sm">{finding.category.replace(/_/g, ' ')}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className={`px-2 py-1 rounded text-xs ${
                      finding.severity === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                      finding.severity === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                      finding.severity === 'MODERATE' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {finding.severity}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">{finding.title}</td>
                  <td className="px-4 py-3 text-sm">{finding.complaintAuditItemId ? 'Yes' : 'No'}</td>
                  <td className="px-4 py-3 text-sm">
                    {finding.resolved ? (
                      <span className="text-green-600">✓ Resolved</span>
                    ) : (
                      <span className="text-gray-400">Open</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(index)} className="text-blue-600 hover:text-blue-800">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(index)} className="text-red-600 hover:text-red-800">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// Step 7: Summary Step
function SummaryStep({ auditData, setAuditData, complaints, findings, documents, governance, clientId, clientName, onFinalize }: any) {
  const highRiskComplaints = complaints.filter((c: ComplaintItem) => 
    c.severity === 'HIGH' || c.severity === 'CRITICAL' || c.udaapFlag || c.fairLendingFlag
  ).length
  const resolvedComplaints = complaints.filter((c: ComplaintItem) => c.status === 'RESOLVED')
  const avgTimeToResolve = resolvedComplaints.length > 0
    ? resolvedComplaints.reduce((sum: number, c: ComplaintItem) => sum + (c.timeToResolveDays || 0), 0) / resolvedComplaints.length
    : 0
  const withinPolicy = resolvedComplaints.filter((c: ComplaintItem) => c.withinPolicyTimeline).length
  const percentWithinPolicy = resolvedComplaints.length > 0 ? (withinPolicy / resolvedComplaints.length) * 100 : 0
  const byCategory = complaints.reduce((acc: any, c: ComplaintItem) => {
    acc[c.issueCategory] = (acc[c.issueCategory] || 0) + 1
    return acc
  }, {})
  const topCategories = Object.entries(byCategory)
    .sort(([, a]: any, [, b]: any) => b - a)
    .slice(0, 3)
    .map(([cat]) => cat.replace(/_/g, ' '))
  const criticalHighFindings = findings.filter((f: Finding) => f.severity === 'CRITICAL' || f.severity === 'HIGH').length

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Summary & Finalize</h3>

      {/* Key Metrics Dashboard */}
      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6">
        <h4 className="font-semibold mb-4">Key Metrics</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Total Complaints</div>
            <div className="text-2xl font-bold">{complaints.length}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600 dark:text-gray-400">High-Risk Complaints</div>
            <div className="text-2xl font-bold text-red-600">{highRiskComplaints}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Avg Days to Resolve</div>
            <div className="text-2xl font-bold">{avgTimeToResolve.toFixed(1)}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600 dark:text-gray-400">% Within Policy</div>
            <div className="text-2xl font-bold">{percentWithinPolicy.toFixed(1)}%</div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Top 3 Issue Categories</div>
            <div className="text-sm font-semibold">{topCategories.join(', ')}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Critical/High Findings</div>
            <div className="text-sm font-semibold text-red-600">{criticalHighFindings}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Total Findings</div>
            <div className="text-sm font-semibold">{findings.length}</div>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Summary Conclusion
        </label>
        <textarea
          value={auditData.summaryConclusion}
          onChange={(e) => setAuditData({ ...auditData, summaryConclusion: e.target.value })}
          rows={6}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Key Recommendations
        </label>
        <textarea
          value={auditData.keyRecommendations}
          onChange={(e) => setAuditData({ ...auditData, keyRecommendations: e.target.value })}
          rows={6}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Risk Rating
          </label>
          <select
            value={auditData.riskRating}
            onChange={(e) => setAuditData({ ...auditData, riskRating: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="">Select...</option>
            <option value="Low">Low</option>
            <option value="Moderate">Moderate</option>
            <option value="High">High</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Risk Score
          </label>
          <input
            type="number"
            value={auditData.riskScore || ''}
            onChange={(e) => setAuditData({ ...auditData, riskScore: e.target.value ? parseInt(e.target.value) : null })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Internal Notes
        </label>
        <textarea
          value={auditData.internalNotes}
          onChange={(e) => setAuditData({ ...auditData, internalNotes: e.target.value })}
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Client Summary Notes
        </label>
        <textarea
          value={auditData.clientSummaryNotes}
          onChange={(e) => setAuditData({ ...auditData, clientSummaryNotes: e.target.value })}
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
        />
      </div>

      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
        <div className="flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
              Finalization Requirements
            </p>
            <ul className="text-sm text-yellow-700 dark:text-yellow-300 mt-2 list-disc list-inside space-y-1">
              <li>At least one complaint must be included</li>
              <li>Complaint Policy document must be uploaded</li>
              <li>Complaint Log Export or Regulator Export must be uploaded</li>
              <li>Governance review must be completed</li>
              <li>All metrics must be computed and stored</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}


