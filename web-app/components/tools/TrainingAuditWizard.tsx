'use client'

import React, { useState, useEffect } from 'react'
import { ArrowLeft, ArrowRight, Save, CheckCircle, AlertCircle, X, Plus, Trash2, Upload, FileText, Eye, Users, GraduationCap, Download } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import { useClients } from '@/context/ClientContext'

interface TrainingAuditWizardProps {
  clientId: string
  auditId?: string
}

type WizardStep = 'setup' | 'participants' | 'records' | 'governance' | 'documents' | 'findings' | 'summary'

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
  summaryConclusion: string
  keyRecommendations: string
  internalNotes: string
  clientSummaryNotes: string
}

interface Participant {
  id?: string
  personId?: string
  name: string
  role: string
  department?: string
  location?: string
  statesCovered?: string
  startDate?: string
  activeDuringPeriod: boolean
  requiredTrainingCount?: number
  completedTrainingCount?: number
  completionRate?: number
  hasHighRiskGaps?: boolean
  notes?: string
}

interface TrainingRecord {
  id?: string
  participantId: string
  trainingName: string
  trainingCategory: string
  requiredAudience?: string
  requiredFrequency: string
  isRequired: boolean
  assignedDate?: string
  dueDate?: string
  completedDate?: string
  status: string
  score?: number
  versionLabel?: string
  proofUrl?: string
  exceptionFlag: boolean
  exceptionReason?: string
  remediationDate?: string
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
  participantId?: string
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
  hasTrainingPolicy: boolean
  trainingPolicyAdequate?: boolean
  trainingPolicyComments?: string
  hasAnnualTrainingPlan: boolean
  planCoversRegRequirements?: boolean
  annualPlanComments?: string
  hasRoleBasedMatrix: boolean
  roleMatrixComments?: string
  usesLmsOrTrackingSystem: boolean
  trackingSystemComments?: string
  hasEscalationProcess: boolean
  escalationComments?: string
  programReviewedAnnually: boolean
  lastReviewDate?: string
  governanceOverallComments?: string
}

export default function TrainingAuditWizard({ clientId, auditId }: TrainingAuditWizardProps) {
  const router = useRouter()
  const { user } = useAuth()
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
    objective: 'This audit evaluates the adequacy of the regulatory compliance training program, including AML/BSA, GLBA, Fair Lending, TRID, SAFE Act, LO Comp, and other required trainings to ensure they are examinable and defensible.',
    scopeSummary: '',
    leadAuditorId: '',
    status: 'DRAFT',
    riskRating: '',
    riskScore: null,
    summaryConclusion: '',
    keyRecommendations: '',
    internalNotes: '',
    clientSummaryNotes: '',
  })

  const [participants, setParticipants] = useState<Participant[]>([])
  const [records, setRecords] = useState<TrainingRecord[]>([])
  const [findings, setFindings] = useState<Finding[]>([])
  const [documents, setDocuments] = useState<Document[]>([])
  const [governance, setGovernance] = useState<Governance>({
    hasTrainingPolicy: false,
    hasAnnualTrainingPlan: false,
    hasRoleBasedMatrix: false,
    usesLmsOrTrackingSystem: false,
    hasEscalationProcess: false,
    programReviewedAnnually: false,
  })
  const [availableUsers, setAvailableUsers] = useState<Array<{ id: string; first_name: string | null; last_name: string | null; email: string }>>([])
  const [availablePeople, setAvailablePeople] = useState<Array<{ id: string; name: string; role?: string }>>([])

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
      const response = await fetch(`/api/training-audits/${auditId}`)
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
          summaryConclusion: audit.summary_conclusion || '',
          keyRecommendations: audit.key_recommendations || '',
          internalNotes: audit.internal_notes || '',
          clientSummaryNotes: audit.client_summary_notes || '',
        })

        setParticipants(audit.participants?.map((p: any) => ({
          id: p.id,
          personId: p.person_id,
          name: p.name,
          role: p.role,
          department: p.department,
          location: p.location,
          statesCovered: p.states_covered,
          startDate: p.start_date ? new Date(p.start_date).toISOString().split('T')[0] : undefined,
          activeDuringPeriod: p.active_during_period,
          requiredTrainingCount: p.required_training_count,
          completedTrainingCount: p.completed_training_count,
          completionRate: p.completion_rate,
          hasHighRiskGaps: p.has_high_risk_gaps,
          notes: p.notes,
        })) || [])

        setRecords(audit.records?.map((r: any) => ({
          id: r.id,
          participantId: r.participant_id,
          trainingName: r.training_name,
          trainingCategory: r.training_category,
          requiredAudience: r.required_audience,
          requiredFrequency: r.required_frequency,
          isRequired: r.is_required,
          assignedDate: r.assigned_date ? new Date(r.assigned_date).toISOString().split('T')[0] : undefined,
          dueDate: r.due_date ? new Date(r.due_date).toISOString().split('T')[0] : undefined,
          completedDate: r.completed_date ? new Date(r.completed_date).toISOString().split('T')[0] : undefined,
          status: r.status,
          score: r.score,
          versionLabel: r.version_label,
          proofUrl: r.proof_url,
          exceptionFlag: r.exception_flag,
          exceptionReason: r.exception_reason,
          remediationDate: r.remediation_date ? new Date(r.remediation_date).toISOString().split('T')[0] : undefined,
          notes: r.notes,
        })) || [])

        setFindings(audit.findings?.map((f: any) => ({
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
          participantId: f.participant_id,
          resolved: f.resolved,
        })) || [])

        setDocuments(audit.documents?.map((d: any) => ({
          id: d.id,
          type: d.type,
          label: d.label,
          url: d.url,
          notes: d.notes,
        })) || [])

        if (audit.governance_review) {
          setGovernance({
            hasTrainingPolicy: audit.governance_review.has_training_policy || false,
            trainingPolicyAdequate: audit.governance_review.training_policy_adequate,
            trainingPolicyComments: audit.governance_review.training_policy_comments,
            hasAnnualTrainingPlan: audit.governance_review.has_annual_training_plan || false,
            planCoversRegRequirements: audit.governance_review.plan_covers_reg_requirements,
            annualPlanComments: audit.governance_review.annual_plan_comments,
            hasRoleBasedMatrix: audit.governance_review.has_role_based_matrix || false,
            roleMatrixComments: audit.governance_review.role_matrix_comments,
            usesLmsOrTrackingSystem: audit.governance_review.uses_lms_or_tracking_system || false,
            trackingSystemComments: audit.governance_review.tracking_system_comments,
            hasEscalationProcess: audit.governance_review.has_escalation_process || false,
            escalationComments: audit.governance_review.escalation_comments,
            programReviewedAnnually: audit.governance_review.program_reviewed_annually || false,
            lastReviewDate: audit.governance_review.last_review_date ? new Date(audit.governance_review.last_review_date).toISOString().split('T')[0] : undefined,
            governanceOverallComments: audit.governance_review.governance_overall_comments,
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

  const saveAudit = async (finalize: boolean = false) => {
    try {
      setIsSaving(true)
      setError(null)

      // Calculate metrics
      const totalParticipants = participants.length
      const totalTrainingRecords = records.length
      const requiredRecords = records.filter(r => r.isRequired)
      const completedRecords = requiredRecords.filter(r => r.status === 'COMPLETE')
      const overallCompletionRate = requiredRecords.length > 0 
        ? (completedRecords.length / requiredRecords.length) * 100 
        : null

      // Calculate high-risk exceptions
      const highRiskCategories = ['AML_BSA', 'GLBA_PRIVACY', 'FAIR_LENDING', 'SAFE_ACT', 'TRID']
      const highRiskExceptions = records.filter(r => 
        r.isRequired && 
        highRiskCategories.includes(r.trainingCategory) &&
        (r.status === 'INCOMPLETE' || r.status === 'OVERDUE')
      ).length

      const updateData = {
        ...auditData,
        totalParticipants,
        totalTrainingRecords,
        overallCompletionRate,
        highRiskExceptionCount: highRiskExceptions,
        status: finalize ? 'FINALIZED' : auditData.status,
      }

      let response
      let auditIdToUse = savedAuditId
      
      if (savedAuditId) {
        response = await fetch(`/api/training-audits/${savedAuditId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updateData),
        })
      } else {
        response = await fetch(`/api/clients/${clientId}/training-audits`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: auditData.name,
            periodStart: auditData.periodStart,
            periodEnd: auditData.periodEnd,
            periodLabel: auditData.periodLabel,
            objective: auditData.objective,
            scopeSummary: auditData.scopeSummary,
            leadAuditorId: auditData.leadAuditorId,
          }),
        })
        if (response.ok) {
          const data = await response.json()
          auditIdToUse = data.audit.id
          setSavedAuditId(auditIdToUse)
        }
      }

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || errorData.details?.join(', ') || 'Failed to save audit')
      }

      if (!auditIdToUse) {
        // If we still don't have an ID, try to get it from the response
        if (savedAuditId) {
          auditIdToUse = savedAuditId
        } else {
          const data = await response.json()
          auditIdToUse = data.audit?.id
          if (auditIdToUse) {
            setSavedAuditId(auditIdToUse)
          }
        }
      }

      if (!auditIdToUse) {
        throw new Error('Failed to get audit ID')
      }

      // Save participants (only if audit ID is available)
      for (const participant of participants) {
        try {
          if (participant.id) {
            await fetch(`/api/training-audits/${auditIdToUse}/participants/${participant.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: participant.name,
                role: participant.role,
                department: participant.department,
                location: participant.location,
                statesCovered: participant.statesCovered,
                startDate: participant.startDate,
                activeDuringPeriod: participant.activeDuringPeriod,
                notes: participant.notes,
              }),
            })
          } else {
            const resp = await fetch(`/api/training-audits/${auditIdToUse}/participants`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                personId: participant.personId,
                name: participant.name,
                role: participant.role,
                department: participant.department,
                location: participant.location,
                statesCovered: participant.statesCovered,
                startDate: participant.startDate,
                activeDuringPeriod: participant.activeDuringPeriod,
                notes: participant.notes,
              }),
            })
            if (resp.ok) {
              const data = await resp.json()
              participant.id = data.participant.id
            }
          }
        } catch (err) {
          console.error('Error saving participant:', err)
        }
      }

      // Save records (only if audit ID is available)
      for (const record of records) {
        try {
          if (record.id) {
            await fetch(`/api/training-audits/${auditIdToUse}/records/${record.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(record),
            })
          } else {
            // Need to find participant ID
            const participant = participants.find((p: Participant) => (p.id || p.name) === record.participantId)
            if (participant?.id) {
              const resp = await fetch(`/api/training-audits/${auditIdToUse}/records`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  ...record,
                  participantId: participant.id,
                }),
              })
              if (resp.ok) {
                const data = await resp.json()
                record.id = data.record.id
              }
            }
          }
        } catch (err) {
          console.error('Error saving record:', err)
        }
      }

      // Save findings (only if audit ID is available)
      for (const finding of findings) {
        try {
          if (finding.id) {
            await fetch(`/api/training-audits/${auditIdToUse}/findings/${finding.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(finding),
            })
          } else {
            const resp = await fetch(`/api/training-audits/${auditIdToUse}/findings`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(finding),
            })
            if (resp.ok) {
              const data = await resp.json()
              finding.id = data.finding.id
            }
          }
        } catch (err) {
          console.error('Error saving finding:', err)
        }
      }

      // Save governance (only if audit ID is available)
      try {
        await fetch(`/api/training-audits/${auditIdToUse}/governance`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(governance),
        })
      } catch (err) {
        console.error('Error saving governance:', err)
      }

      if (finalize) {
        router.push(`/clients/${clientId}/training-audits`)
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
    { id: 'participants', label: 'Participants' },
    { id: 'records', label: 'Training Records' },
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
      case 'participants':
        return <ParticipantsStep participants={participants} setParticipants={setParticipants} availablePeople={availablePeople} />
      case 'records':
        return <RecordsStep records={records} setRecords={setRecords} participants={participants} />
      case 'governance':
        return <GovernanceStep governance={governance} setGovernance={setGovernance} />
      case 'documents':
        return <DocumentsStep documents={documents} setDocuments={setDocuments} auditId={savedAuditId} />
      case 'findings':
        return <FindingsStep findings={findings} setFindings={setFindings} participants={participants} />
      case 'summary':
        return <SummaryStep auditData={auditData} setAuditData={setAuditData} participants={participants} records={records} findings={findings} documents={documents} clientId={clientId} />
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
          onClick={() => router.push(`/clients/${clientId}/training-audits`)}
          className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Training Audits
        </button>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          {auditId ? 'Edit' : 'New'} Training Audit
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
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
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

// Step Components - I'll create simplified versions that can be expanded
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
            placeholder="e.g., 2025 Annual Training Audit"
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
            placeholder="e.g., Calendar Year 2025"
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
            placeholder="Full population vs sample, which roles, states, etc."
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

function ParticipantsStep({ participants, setParticipants, availablePeople }: any) {
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [newParticipant, setNewParticipant] = useState<Partial<Participant>>({
    name: '',
    role: '',
    activeDuringPeriod: true,
  })

  const handleAdd = () => {
    if (!newParticipant.name || !newParticipant.role) return
    if (editingIndex !== null) {
      const updated = [...participants]
      updated[editingIndex] = newParticipant as Participant
      setParticipants(updated)
      setEditingIndex(null)
    } else {
      setParticipants([...participants, newParticipant as Participant])
    }
    setNewParticipant({ name: '', role: '', activeDuringPeriod: true })
    setShowAddModal(false)
  }

  const handleDelete = (index: number) => {
    setParticipants(participants.filter((_: any, i: number) => i !== index))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Participants in Training Audit</h3>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Participant
        </button>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full">
            <h4 className="text-lg font-semibold mb-4">Add Participant</h4>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Name *</label>
                <input
                  type="text"
                  value={newParticipant.name || ''}
                  onChange={(e) => setNewParticipant({ ...newParticipant, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Role *</label>
                <input
                  type="text"
                  value={newParticipant.role || ''}
                  onChange={(e) => setNewParticipant({ ...newParticipant, role: e.target.value })}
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

      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 mb-4">
        <div className="grid grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-600 dark:text-gray-400">Total Participants:</span>
            <span className="ml-2 font-semibold">{participants.length}</span>
          </div>
          <div>
            <span className="text-gray-600 dark:text-gray-400">Active During Period:</span>
            <span className="ml-2 font-semibold">{participants.filter((p: Participant) => p.activeDuringPeriod).length}</span>
          </div>
        </div>
      </div>

      {participants.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No participants added yet. Click "Add Participant" to get started.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold">Name</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Role</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Department</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {participants.map((p: Participant, index: number) => (
                <tr key={index}>
                  <td className="px-4 py-3">{p.name}</td>
                  <td className="px-4 py-3">{p.role}</td>
                  <td className="px-4 py-3">{p.department || 'N/A'}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => handleDelete(index)} className="text-red-600 hover:text-red-800">
                      <Trash2 className="w-4 h-4" />
                    </button>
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

function RecordsStep({ records, setRecords, participants }: any) {
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [filterParticipant, setFilterParticipant] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [newRecord, setNewRecord] = useState<Partial<TrainingRecord>>({
    participantId: '',
    trainingName: '',
    trainingCategory: '',
    requiredFrequency: 'ANNUAL',
    isRequired: true,
    status: 'INCOMPLETE',
    exceptionFlag: false,
  })

  const trainingCategories = [
    'AML_BSA', 'GLBA_PRIVACY', 'CYBERSECURITY', 'CODE_OF_CONDUCT', 'SAFE_ACT',
    'TILA_REG_Z', 'LO_COMP_RULE', 'RESPA_REG_X', 'TRID', 'FAIR_LENDING',
    'ECOA_REG_B', 'HMDA', 'UDAAP', 'RED_FLAGS_FRAUD', 'QC_QA',
    'STATE_SPECIFIC', 'GENERAL_COMPLIANCE', 'OTHER'
  ]

  const frequencies = ['ONBOARDING', 'ANNUAL', 'BIENNIAL', 'AD_HOC']
  const statuses = ['COMPLETE', 'INCOMPLETE', 'OVERDUE', 'EXEMPT', 'NOT_APPLICABLE']
  const audiences = ['ALL_STAFF', 'LO_ONLY', 'OPERATIONS_ONLY', 'COMPLIANCE_ONLY', 'MANAGEMENT_ONLY', 'IT_ONLY', 'OTHER']

  const handleAdd = () => {
    if (!newRecord.participantId || !newRecord.trainingName || !newRecord.trainingCategory) return
    if (editingIndex !== null) {
      const updated = [...records]
      updated[editingIndex] = newRecord as TrainingRecord
      setRecords(updated)
      setEditingIndex(null)
    } else {
      setRecords([...records, newRecord as TrainingRecord])
    }
    setNewRecord({
      participantId: '',
      trainingName: '',
      trainingCategory: '',
      requiredFrequency: 'ANNUAL',
      isRequired: true,
      status: 'INCOMPLETE',
      exceptionFlag: false,
    })
    setShowAddModal(false)
  }

  const handleDelete = (index: number) => {
    setRecords(records.filter((_: any, i: number) => i !== index))
  }

  const handleEdit = (index: number) => {
    setEditingIndex(index)
    setNewRecord(records[index])
    setShowAddModal(true)
  }

  const filteredRecords = records.filter((r: TrainingRecord) => {
    if (filterParticipant && r.participantId !== filterParticipant) return false
    if (filterCategory && r.trainingCategory !== filterCategory) return false
    if (filterStatus && r.status !== filterStatus) return false
    return true
  })

  // Calculate completion rate by category
  const completionByCategory: Record<string, { total: number; completed: number }> = {}
  records.forEach((r: TrainingRecord) => {
    if (!completionByCategory[r.trainingCategory]) {
      completionByCategory[r.trainingCategory] = { total: 0, completed: 0 }
    }
    completionByCategory[r.trainingCategory]!.total++
    if (r.status === 'COMPLETE') {
      completionByCategory[r.trainingCategory]!.completed++
    }
  })

  const requiredRecords = records.filter((r: TrainingRecord) => r.isRequired)
  const completedRecords = requiredRecords.filter((r: TrainingRecord) => r.status === 'COMPLETE')
  const overallCompletionRate = requiredRecords.length > 0 
    ? (completedRecords.length / requiredRecords.length) * 100 
    : 0

  const highRiskCategories = ['AML_BSA', 'GLBA_PRIVACY', 'FAIR_LENDING', 'SAFE_ACT', 'TRID']
  const highRiskExceptions = records.filter((r: TrainingRecord) => 
    r.isRequired && 
    highRiskCategories.includes(r.trainingCategory) &&
    (r.status === 'INCOMPLETE' || r.status === 'OVERDUE')
  ).length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Training Records</h3>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Training Record
        </button>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
        <div>
          <div className="text-sm text-gray-600 dark:text-gray-400">Overall Completion Rate</div>
          <div className="text-2xl font-bold">{overallCompletionRate.toFixed(1)}%</div>
        </div>
        <div>
          <div className="text-sm text-gray-600 dark:text-gray-400">Total Records</div>
          <div className="text-2xl font-bold">{records.length}</div>
        </div>
        <div>
          <div className="text-sm text-gray-600 dark:text-gray-400">Required Records</div>
          <div className="text-2xl font-bold">{requiredRecords.length}</div>
        </div>
        <div>
          <div className="text-sm text-gray-600 dark:text-gray-400">High-Risk Exceptions</div>
          <div className="text-2xl font-bold text-red-600">{highRiskExceptions}</div>
        </div>
      </div>

      {/* Completion by Category */}
      {Object.keys(completionByCategory).length > 0 && (
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
          <h4 className="text-sm font-semibold mb-2">Completion Rate by Category</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {Object.entries(completionByCategory).map(([category, stats]) => {
              const rate = stats.total > 0 ? (stats.completed / stats.total) * 100 : 0
              return (
                <div key={category} className="text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">{category.replace('_', ' ')}:</span>
                    <span className="font-semibold">{rate.toFixed(1)}%</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">Filter by Participant</label>
          <select
            value={filterParticipant}
            onChange={(e) => setFilterParticipant(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg"
          >
            <option value="">All Participants</option>
            {participants.map((p: Participant) => (
              <option key={p.id || p.name} value={p.id || p.name}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Filter by Category</label>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg"
          >
            <option value="">All Categories</option>
            {trainingCategories.map(cat => (
              <option key={cat} value={cat}>{cat.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Filter by Status</label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg"
          >
            <option value="">All Statuses</option>
            {statuses.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h4 className="text-lg font-semibold mb-4">{editingIndex !== null ? 'Edit' : 'Add'} Training Record</h4>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Participant *</label>
                <select
                  value={newRecord.participantId || ''}
                  onChange={(e) => setNewRecord({ ...newRecord, participantId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">Select participant...</option>
                  {participants.map((p: Participant) => (
                    <option key={p.id || p.name} value={p.id || p.name}>{p.name} ({p.role})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Training Name *</label>
                <input
                  type="text"
                  value={newRecord.trainingName || ''}
                  onChange={(e) => setNewRecord({ ...newRecord, trainingName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="e.g., AML/BSA Annual Training 2025"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Category *</label>
                  <select
                    value={newRecord.trainingCategory || ''}
                    onChange={(e) => setNewRecord({ ...newRecord, trainingCategory: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="">Select...</option>
                    {trainingCategories.map(cat => (
                      <option key={cat} value={cat}>{cat.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Required Frequency *</label>
                  <select
                    value={newRecord.requiredFrequency || 'ANNUAL'}
                    onChange={(e) => setNewRecord({ ...newRecord, requiredFrequency: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    {frequencies.map(freq => (
                      <option key={freq} value={freq}>{freq}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Assigned Date</label>
                  <input
                    type="date"
                    value={newRecord.assignedDate || ''}
                    onChange={(e) => setNewRecord({ ...newRecord, assignedDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Due Date</label>
                  <input
                    type="date"
                    value={newRecord.dueDate || ''}
                    onChange={(e) => setNewRecord({ ...newRecord, dueDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Completed Date</label>
                  <input
                    type="date"
                    value={newRecord.completedDate || ''}
                    onChange={(e) => setNewRecord({ ...newRecord, completedDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Status</label>
                  <select
                    value={newRecord.status || 'INCOMPLETE'}
                    onChange={(e) => setNewRecord({ ...newRecord, status: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    {statuses.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Score</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newRecord.score || ''}
                    onChange={(e) => setNewRecord({ ...newRecord, score: e.target.value ? parseFloat(e.target.value) : undefined })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newRecord.isRequired || false}
                    onChange={(e) => setNewRecord({ ...newRecord, isRequired: e.target.checked })}
                  />
                  <span className="text-sm">Required</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newRecord.exceptionFlag || false}
                    onChange={(e) => setNewRecord({ ...newRecord, exceptionFlag: e.target.checked })}
                  />
                  <span className="text-sm">Exception Flag</span>
                </label>
              </div>
              {newRecord.exceptionFlag && (
                <div>
                  <label className="block text-sm font-medium mb-2">Exception Reason</label>
                  <textarea
                    value={newRecord.exceptionReason || ''}
                    onChange={(e) => setNewRecord({ ...newRecord, exceptionReason: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              )}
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

      {/* Records Table */}
      {filteredRecords.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          {records.length === 0 
            ? 'No training records added yet. Click "Add Training Record" to get started.'
            : 'No records match the current filters.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold">Participant</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Training</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Category</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Due Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Completed</th>
                <th className="px-4 py-3 text-left text-xs font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredRecords.map((r: TrainingRecord, index: number) => {
                const participant = participants.find((p: Participant) => (p.id || p.name) === r.participantId)
                const isOverdue = r.dueDate && new Date(r.dueDate) < new Date() && r.status !== 'COMPLETE'
                return (
                  <tr key={index} className={isOverdue ? 'bg-red-50 dark:bg-red-900/10' : ''}>
                    <td className="px-4 py-3">{participant?.name || 'N/A'}</td>
                    <td className="px-4 py-3">{r.trainingName}</td>
                    <td className="px-4 py-3">{r.trainingCategory.replace('_', ' ')}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs ${
                        r.status === 'COMPLETE' ? 'bg-green-100 text-green-800' :
                        r.status === 'OVERDUE' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">{r.dueDate || 'N/A'}</td>
                    <td className="px-4 py-3">{r.completedDate || 'N/A'}</td>
                    <td className="px-4 py-3">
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
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function GovernanceStep({ governance, setGovernance }: any) {
  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Governance & Program Review</h3>
      
      {/* Training Policy */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium">Has Training Policy</label>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={governance.hasTrainingPolicy}
              onChange={(e) => setGovernance({ ...governance, hasTrainingPolicy: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>
        {governance.hasTrainingPolicy && (
          <div className="mt-3 space-y-2">
            <div>
              <label className="block text-sm font-medium mb-1">Training Policy Adequate</label>
              <select
                value={governance.trainingPolicyAdequate === undefined ? '' : governance.trainingPolicyAdequate ? 'yes' : 'no'}
                onChange={(e) => setGovernance({ 
                  ...governance, 
                  trainingPolicyAdequate: e.target.value === '' ? undefined : e.target.value === 'yes' 
                })}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="">Unknown</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Comments</label>
              <textarea
                value={governance.trainingPolicyComments || ''}
                onChange={(e) => setGovernance({ ...governance, trainingPolicyComments: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          </div>
        )}
      </div>

      {/* Annual Training Plan */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium">Has Annual Training Plan</label>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={governance.hasAnnualTrainingPlan}
              onChange={(e) => setGovernance({ ...governance, hasAnnualTrainingPlan: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>
        {governance.hasAnnualTrainingPlan && (
          <div className="mt-3 space-y-2">
            <div>
              <label className="block text-sm font-medium mb-1">Plan Covers Regulatory Requirements</label>
              <select
                value={governance.planCoversRegRequirements === undefined ? '' : governance.planCoversRegRequirements ? 'yes' : 'no'}
                onChange={(e) => setGovernance({ 
                  ...governance, 
                  planCoversRegRequirements: e.target.value === '' ? undefined : e.target.value === 'yes' 
                })}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="">Unknown</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Comments</label>
              <textarea
                value={governance.annualPlanComments || ''}
                onChange={(e) => setGovernance({ ...governance, annualPlanComments: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          </div>
        )}
      </div>

      {/* Role-Based Matrix */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium">Has Role-Based Training Matrix</label>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={governance.hasRoleBasedMatrix}
              onChange={(e) => setGovernance({ ...governance, hasRoleBasedMatrix: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>
        {governance.hasRoleBasedMatrix && (
          <div className="mt-3">
            <label className="block text-sm font-medium mb-1">Comments</label>
            <textarea
              value={governance.roleMatrixComments || ''}
              onChange={(e) => setGovernance({ ...governance, roleMatrixComments: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
        )}
      </div>

      {/* LMS/Tracking System */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium">Uses LMS or Tracking System</label>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={governance.usesLmsOrTrackingSystem}
              onChange={(e) => setGovernance({ ...governance, usesLmsOrTrackingSystem: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>
        {governance.usesLmsOrTrackingSystem && (
          <div className="mt-3">
            <label className="block text-sm font-medium mb-1">Comments</label>
            <textarea
              value={governance.trackingSystemComments || ''}
              onChange={(e) => setGovernance({ ...governance, trackingSystemComments: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
        )}
      </div>

      {/* Escalation Process */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium">Has Escalation Process</label>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={governance.hasEscalationProcess}
              onChange={(e) => setGovernance({ ...governance, hasEscalationProcess: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>
        {governance.hasEscalationProcess && (
          <div className="mt-3">
            <label className="block text-sm font-medium mb-1">Comments</label>
            <textarea
              value={governance.escalationComments || ''}
              onChange={(e) => setGovernance({ ...governance, escalationComments: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
        )}
      </div>

      {/* Annual Review */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium">Program Reviewed Annually</label>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={governance.programReviewedAnnually}
              onChange={(e) => setGovernance({ ...governance, programReviewedAnnually: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>
        {governance.programReviewedAnnually && (
          <div className="mt-3">
            <label className="block text-sm font-medium mb-1">Last Review Date</label>
            <input
              type="date"
              value={governance.lastReviewDate || ''}
              onChange={(e) => setGovernance({ ...governance, lastReviewDate: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
        )}
      </div>

      {/* Overall Comments */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <label className="block text-sm font-medium mb-2">Overall Governance Comments</label>
        <textarea
          value={governance.governanceOverallComments || ''}
          onChange={(e) => setGovernance({ ...governance, governanceOverallComments: e.target.value })}
          rows={4}
          className="w-full px-3 py-2 border rounded-lg"
          placeholder="Overall assessment of training program governance..."
        />
      </div>
    </div>
  )
}

function DocumentsStep({ documents, setDocuments, auditId }: any) {
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [newDocument, setNewDocument] = useState({
    type: '',
    label: '',
    file: null as File | null,
    notes: '',
  })

  const documentTypes = [
    'TRAINING_POLICY',
    'ANNUAL_TRAINING_PLAN',
    'ROLE_TRAINING_MATRIX',
    'LMS_EXPORT',
    'SIGN_IN_SHEET',
    'TRAINING_CONTENT',
    'ATTESTATION_FORM',
    'OTHER_SUPPORT'
  ]

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setNewDocument({ ...newDocument, file: e.target.files[0] })
    }
  }

  const handleUpload = async () => {
    if (!newDocument.type || !newDocument.label || !newDocument.file || !auditId) return

    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('file', newDocument.file)
      formData.append('type', newDocument.type)
      formData.append('label', newDocument.label)
      if (newDocument.notes) formData.append('notes', newDocument.notes)

      const response = await fetch(`/api/training-audits/${auditId}/documents/upload`, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        setDocuments([...documents, data.document])
        setNewDocument({ type: '', label: '', file: null, notes: '' })
        setShowUploadModal(false)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to upload document')
      }
    } catch (error) {
      console.error('Error uploading document:', error)
      alert('Failed to upload document')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (docId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return
    try {
      const response = await fetch(`/api/training-audits/${auditId}/documents/${docId}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        setDocuments(documents.filter((d: Document) => d.id !== docId))
      }
    } catch (error) {
      console.error('Error deleting document:', error)
    }
  }

  const documentsByType = documents.reduce((acc: Record<string, Document[]>, doc: Document) => {
    if (!acc[doc.type]) acc[doc.type] = []
    acc[doc.type]!.push(doc)
    return acc
  }, {})

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Documents & Evidence</h3>
        <button
          onClick={() => setShowUploadModal(true)}
          disabled={!auditId}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
        >
          <Upload className="w-4 h-4" />
          Upload Document
        </button>
      </div>

      {!auditId && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
          <p className="text-sm text-yellow-800 dark:text-yellow-200">
            Please save the audit first before uploading documents.
          </p>
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full">
            <h4 className="text-lg font-semibold mb-4">Upload Document</h4>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Document Type *</label>
                <select
                  value={newDocument.type}
                  onChange={(e) => setNewDocument({ ...newDocument, type: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">Select type...</option>
                  {documentTypes.map(type => (
                    <option key={type} value={type}>{type.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Label *</label>
                <input
                  type="text"
                  value={newDocument.label}
                  onChange={(e) => setNewDocument({ ...newDocument, label: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="e.g., Annual Training Plan 2025"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">File *</label>
                <input
                  type="file"
                  onChange={handleFileChange}
                  className="w-full px-3 py-2 border rounded-lg"
                />
                {newDocument.file && (
                  <p className="text-sm text-gray-600 mt-1">{newDocument.file.name}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Notes</label>
                <textarea
                  value={newDocument.notes}
                  onChange={(e) => setNewDocument({ ...newDocument, notes: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleUpload}
                  disabled={uploading || !newDocument.type || !newDocument.label || !newDocument.file}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
                >
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
                <button
                  onClick={() => { setShowUploadModal(false); setNewDocument({ type: '', label: '', file: null, notes: '' }) }}
                  className="flex-1 px-4 py-2 border rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Documents by Type */}
      {documents.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No documents uploaded yet. Click "Upload Document" to get started.
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(documentsByType).map(([type, docs]) => (
            <div key={type} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <h4 className="font-semibold mb-3">{type.replace(/_/g, ' ')}</h4>
              <div className="space-y-2">
                {(docs as Document[]).map((doc: Document) => (
                  <div key={doc.id} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-900/50 rounded">
                    <div className="flex-1">
                      <div className="font-medium">{doc.label}</div>
                      {doc.notes && <div className="text-sm text-gray-600">{doc.notes}</div>}
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <Eye className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => doc.id && handleDelete(doc.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function FindingsStep({ findings, setFindings, participants }: any) {
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [newFinding, setNewFinding] = useState<Partial<Finding>>({
    category: '',
    severity: '',
    title: '',
    description: '',
    recommendation: '',
    resolved: false,
  })

  const categories = ['DOCUMENTATION_GAP', 'GOVERNANCE_ISSUE', 'NONCOMPLIANCE', 'SYSTEM_ISSUE', 'OTHER']
  const severities = ['LOW', 'MODERATE', 'HIGH', 'CRITICAL']

  const handleAdd = () => {
    if (!newFinding.category || !newFinding.severity || !newFinding.title || !newFinding.description || !newFinding.recommendation) return
    if (editingIndex !== null) {
      const updated = [...findings]
      updated[editingIndex] = newFinding as Finding
      setFindings(updated)
      setEditingIndex(null)
    } else {
      setFindings([...findings, newFinding as Finding])
    }
    setNewFinding({
      category: '',
      severity: '',
      title: '',
      description: '',
      recommendation: '',
      resolved: false,
    })
    setShowAddModal(false)
  }

  const handleDelete = (index: number) => {
    setFindings(findings.filter((_: any, i: number) => i !== index))
  }

  const handleEdit = (index: number) => {
    setEditingIndex(index)
    setNewFinding(findings[index])
    setShowAddModal(true)
  }

  const handleToggleResolved = (index: number) => {
    const updated = [...findings]
    updated[index].resolved = !updated[index].resolved
    setFindings(updated)
  }

  const findingsBySeverity = findings.reduce((acc: Record<string, number>, f: Finding) => {
    acc[f.severity] = (acc[f.severity] || 0) + 1
    return acc
  }, {})

  const findingsByCategory = findings.reduce((acc: Record<string, number>, f: Finding) => {
    acc[f.category] = (acc[f.category] || 0) + 1
    return acc
  }, {})

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Findings & Recommendations</h3>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Finding
        </button>
      </div>

      {/* Summary Chips */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
          <div className="text-sm text-gray-600 dark:text-gray-400">Total Findings</div>
          <div className="text-2xl font-bold">{findings.length}</div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
          <div className="text-sm text-gray-600 dark:text-gray-400">Critical/High</div>
          <div className="text-2xl font-bold text-red-600">
            {(findingsBySeverity['CRITICAL'] || 0) + (findingsBySeverity['HIGH'] || 0)}
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
          <div className="text-sm text-gray-600 dark:text-gray-400">Resolved</div>
          <div className="text-2xl font-bold text-green-600">
            {findings.filter((f: Finding) => f.resolved).length}
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
          <div className="text-sm text-gray-600 dark:text-gray-400">Open</div>
          <div className="text-2xl font-bold">
            {findings.filter((f: Finding) => !f.resolved).length}
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h4 className="text-lg font-semibold mb-4">{editingIndex !== null ? 'Edit' : 'Add'} Finding</h4>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Category *</label>
                  <select
                    value={newFinding.category || ''}
                    onChange={(e) => setNewFinding({ ...newFinding, category: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="">Select...</option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Severity *</label>
                  <select
                    value={newFinding.severity || ''}
                    onChange={(e) => setNewFinding({ ...newFinding, severity: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="">Select...</option>
                    {severities.map(sev => (
                      <option key={sev} value={sev}>{sev}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Title *</label>
                <input
                  type="text"
                  value={newFinding.title || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, title: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Description *</label>
                <textarea
                  value={newFinding.description || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Regulatory Citation</label>
                <input
                  type="text"
                  value={newFinding.regCitation || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, regCitation: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="e.g., CFPB Supervision & Examination Manual"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Policy Reference</label>
                <input
                  type="text"
                  value={newFinding.policyRef || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, policyRef: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="e.g., Training Policy §4.1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Control Impact</label>
                <textarea
                  value={newFinding.controlImpact || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, controlImpact: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Recommendation *</label>
                <textarea
                  value={newFinding.recommendation || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, recommendation: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Participant (Optional)</label>
                <select
                  value={newFinding.participantId || ''}
                  onChange={(e) => setNewFinding({ ...newFinding, participantId: e.target.value || undefined })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">None</option>
                  {participants.map((p: Participant) => (
                    <option key={p.id || p.name} value={p.id || p.name}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleAdd}
                  disabled={!newFinding.category || !newFinding.severity || !newFinding.title || !newFinding.description || !newFinding.recommendation}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
                >
                  {editingIndex !== null ? 'Update' : 'Add'}
                </button>
                <button
                  onClick={() => { setShowAddModal(false); setEditingIndex(null) }}
                  className="flex-1 px-4 py-2 border rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Findings List */}
      {findings.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No findings added yet. Click "Add Finding" to get started.
        </div>
      ) : (
        <div className="space-y-4">
          {findings.map((f: Finding, index: number) => {
            const severityColors = {
              LOW: 'bg-green-100 text-green-800',
              MODERATE: 'bg-yellow-100 text-yellow-800',
              HIGH: 'bg-orange-100 text-orange-800',
              CRITICAL: 'bg-red-100 text-red-800',
            }
            return (
              <div
                key={index}
                className={`border rounded-lg p-4 ${f.resolved ? 'bg-gray-50 dark:bg-gray-900/50 opacity-75' : ''}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${severityColors[f.severity as keyof typeof severityColors]}`}>
                        {f.severity}
                      </span>
                      <span className="px-2 py-1 rounded text-xs bg-gray-100 text-gray-800">
                        {f.category.replace(/_/g, ' ')}
                      </span>
                      {f.resolved && (
                        <span className="px-2 py-1 rounded text-xs bg-green-100 text-green-800">
                          Resolved
                        </span>
                      )}
                    </div>
                    <h4 className="font-semibold">{f.title}</h4>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleToggleResolved(index)}
                      className={`px-3 py-1 rounded text-sm ${
                        f.resolved
                          ? 'bg-green-100 text-green-800 hover:bg-green-200'
                          : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                      }`}
                    >
                      {f.resolved ? 'Mark Open' : 'Mark Resolved'}
                    </button>
                    <button onClick={() => handleEdit(index)} className="text-blue-600 hover:text-blue-800">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(index)} className="text-red-600 hover:text-red-800">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{f.description}</p>
                <div className="text-sm">
                  <div className="font-medium mb-1">Recommendation:</div>
                  <p className="text-gray-700 dark:text-gray-300">{f.recommendation}</p>
                </div>
                {f.managementResponse && (
                  <div className="mt-2 text-sm bg-blue-50 dark:bg-blue-900/20 rounded p-2">
                    <div className="font-medium mb-1">Management Response:</div>
                    <p>{f.managementResponse}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function SummaryStep({ auditData, setAuditData, participants, records, findings, documents, clientId }: any) {
  const { getClient } = useClients()
  const client = getClient(clientId)
  const requiredRecords = records.filter((r: any) => r.isRequired)
  const completedRecords = requiredRecords.filter((r: any) => r.status === 'COMPLETE')
  const overallCompletionRate = requiredRecords.length > 0 
    ? (completedRecords.length / requiredRecords.length) * 100 
    : null

  // Calculate completion by category
  const completionByCategory: Record<string, { total: number; completed: number }> = {}
  records.forEach((r: any) => {
    if (!completionByCategory[r.trainingCategory]) {
      completionByCategory[r.trainingCategory] = { total: 0, completed: 0 }
    }
    completionByCategory[r.trainingCategory]!.total++
    if (r.status === 'COMPLETE') {
      completionByCategory[r.trainingCategory]!.completed++
    }
  })

  const highRiskCategories = ['AML_BSA', 'GLBA_PRIVACY', 'FAIR_LENDING', 'SAFE_ACT', 'TRID']
  const highRiskExceptions = records.filter((r: any) => 
    r.isRequired && 
    highRiskCategories.includes(r.trainingCategory) &&
    (r.status === 'INCOMPLETE' || r.status === 'OVERDUE')
  ).length

  const findingsBySeverity = findings.reduce((acc: Record<string, number>, f: any) => {
    acc[f.severity] = (acc[f.severity] || 0) + 1
    return acc
  }, {})

  const generatePDF = async () => {
    try {
      const reportDate = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })

      const reportContainer = document.createElement('div')
      reportContainer.style.position = 'absolute'
      reportContainer.style.left = '-9999px'
      reportContainer.style.width = '8.5in'
      reportContainer.style.padding = '0.75in'
      reportContainer.style.fontFamily = 'Times New Roman, serif'
      reportContainer.style.fontSize = '11pt'
      reportContainer.style.lineHeight = '1.6'
      reportContainer.style.color = '#000'
      reportContainer.style.backgroundColor = '#fff'

      const htmlContent = `
        <div style="margin-bottom: 30px;">
          <div style="text-align: center; border-bottom: 3px solid #000; padding-bottom: 15px; margin-bottom: 30px;">
            <h1 style="font-size: 24pt; font-weight: bold; margin: 0 0 10px 0; text-transform: uppercase;">Training Audit Report</h1>
            <div style="font-size: 14pt; font-weight: normal; margin: 0;">${client?.name || 'Company Name'}</div>
            <div style="font-size: 12pt; margin-top: 5px;">${auditData.name}</div>
          </div>

          <div style="text-align: right; font-size: 10pt; margin-bottom: 30px; color: #333;">
            <div><strong>Report Generated:</strong> ${reportDate}</div>
            ${auditData.periodLabel ? `<div><strong>Period:</strong> ${auditData.periodLabel}</div>` : ''}
            ${auditData.periodStart && auditData.periodEnd ? `<div><strong>Period Dates:</strong> ${new Date(auditData.periodStart).toLocaleDateString()} - ${new Date(auditData.periodEnd).toLocaleDateString()}</div>` : ''}
          </div>

          <!-- Executive Summary -->
          <div style="margin-bottom: 30px;">
            <div style="font-size: 16pt; font-weight: bold; text-transform: uppercase; border-bottom: 2px solid #000; padding-bottom: 5px; margin-bottom: 15px;">Executive Summary</div>
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 20px;">
              <div style="text-align: center; padding: 15px; border: 2px solid #3b82f6; background: #eff6ff;">
                <div style="font-size: 24pt; font-weight: bold; color: #3b82f6; margin-bottom: 5px;">${participants.length}</div>
                <div style="font-size: 10pt; color: #1e40af;">Participants</div>
              </div>
              <div style="text-align: center; padding: 15px; border: 2px solid #22c55e; background: #f0fdf4;">
                <div style="font-size: 24pt; font-weight: bold; color: #22c55e; margin-bottom: 5px;">${overallCompletionRate ? overallCompletionRate.toFixed(1) : '0'}%</div>
                <div style="font-size: 10pt; color: #15803d;">Completion Rate</div>
              </div>
              <div style="text-align: center; padding: 15px; border: 2px solid #f59e0b; background: #fffbeb;">
                <div style="font-size: 24pt; font-weight: bold; color: #f59e0b; margin-bottom: 5px;">${records.length}</div>
                <div style="font-size: 10pt; color: #d97706;">Training Records</div>
              </div>
              <div style="text-align: center; padding: 15px; border: 2px solid #ef4444; background: #fef2f2;">
                <div style="font-size: 24pt; font-weight: bold; color: #ef4444; margin-bottom: 5px;">${highRiskExceptions}</div>
                <div style="font-size: 10pt; color: #dc2626;">High-Risk Exceptions</div>
              </div>
            </div>
          </div>

          <!-- Summary Conclusion -->
          ${auditData.summaryConclusion ? `
          <div style="margin-bottom: 30px;">
            <div style="font-size: 14pt; font-weight: bold; margin-bottom: 10px;">Summary Conclusion</div>
            <div style="text-align: justify; white-space: pre-wrap;">${auditData.summaryConclusion}</div>
          </div>
          ` : ''}

          <!-- Key Recommendations -->
          ${auditData.keyRecommendations ? `
          <div style="margin-bottom: 30px;">
            <div style="font-size: 14pt; font-weight: bold; margin-bottom: 10px;">Key Recommendations</div>
            <div style="text-align: justify; white-space: pre-wrap;">${auditData.keyRecommendations}</div>
          </div>
          ` : ''}

          <!-- Completion Metrics -->
          <div style="margin-bottom: 30px;">
            <div style="font-size: 14pt; font-weight: bold; margin-bottom: 10px;">Completion Metrics by Category</div>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 15px;">
              <thead>
                <tr style="background: #f3f4f6; border-bottom: 2px solid #000;">
                  <th style="padding: 8px; text-align: left; font-weight: bold;">Training Category</th>
                  <th style="padding: 8px; text-align: center; font-weight: bold;">Total</th>
                  <th style="padding: 8px; text-align: center; font-weight: bold;">Completed</th>
                  <th style="padding: 8px; text-align: center; font-weight: bold;">Completion Rate</th>
                </tr>
              </thead>
              <tbody>
                ${Object.entries(completionByCategory).map(([category, stats]) => {
                  const rate = stats.total > 0 ? (stats.completed / stats.total) * 100 : 0
                  return `
                    <tr style="border-bottom: 1px solid #e5e7eb;">
                      <td style="padding: 8px;">${category.replace(/_/g, ' ')}</td>
                      <td style="padding: 8px; text-align: center;">${stats.total}</td>
                      <td style="padding: 8px; text-align: center;">${stats.completed}</td>
                      <td style="padding: 8px; text-align: center;">${rate.toFixed(1)}%</td>
                    </tr>
                  `
                }).join('')}
              </tbody>
            </table>
          </div>

          <!-- Findings -->
          ${findings.length > 0 ? `
          <div style="margin-bottom: 30px;">
            <div style="font-size: 14pt; font-weight: bold; margin-bottom: 10px;">Findings & Recommendations</div>
            ${findings.map((f: any, idx: number) => `
              <div style="margin-bottom: 20px; padding: 15px; border: 1px solid #e5e7eb; border-left: 4px solid ${
                f.severity === 'CRITICAL' ? '#dc2626' :
                f.severity === 'HIGH' ? '#ea580c' :
                f.severity === 'MODERATE' ? '#f59e0b' : '#22c55e'
              };">
                <div style="font-weight: bold; margin-bottom: 5px;">${idx + 1}. ${f.title}</div>
                <div style="font-size: 9pt; color: #6b7280; margin-bottom: 10px;">
                  <span style="background: ${
                    f.severity === 'CRITICAL' ? '#fee2e2' :
                    f.severity === 'HIGH' ? '#fed7aa' :
                    f.severity === 'MODERATE' ? '#fef3c7' : '#dcfce7'
                  }; padding: 2px 6px; border-radius: 3px; margin-right: 8px;">${f.severity}</span>
                  <span style="background: #f3f4f6; padding: 2px 6px; border-radius: 3px;">${f.category.replace(/_/g, ' ')}</span>
                </div>
                <div style="margin-bottom: 8px;"><strong>Description:</strong> ${f.description}</div>
                ${f.regCitation ? `<div style="margin-bottom: 8px;"><strong>Regulatory Citation:</strong> ${f.regCitation}</div>` : ''}
                ${f.policyRef ? `<div style="margin-bottom: 8px;"><strong>Policy Reference:</strong> ${f.policyRef}</div>` : ''}
                <div style="margin-bottom: 8px;"><strong>Recommendation:</strong> ${f.recommendation}</div>
                ${f.managementResponse ? `<div style="margin-top: 8px; padding: 8px; background: #eff6ff; border-left: 3px solid #3b82f6;"><strong>Management Response:</strong> ${f.managementResponse}</div>` : ''}
              </div>
            `).join('')}
          </div>
          ` : ''}

          <!-- Participants Summary -->
          <div style="margin-bottom: 30px;">
            <div style="font-size: 14pt; font-weight: bold; margin-bottom: 10px;">Participants Summary</div>
            <table style="width: 100%; border-collapse: collapse;">
              <thead>
                <tr style="background: #f3f4f6; border-bottom: 2px solid #000;">
                  <th style="padding: 8px; text-align: left; font-weight: bold;">Name</th>
                  <th style="padding: 8px; text-align: left; font-weight: bold;">Role</th>
                  <th style="padding: 8px; text-align: center; font-weight: bold;">Required</th>
                  <th style="padding: 8px; text-align: center; font-weight: bold;">Completed</th>
                  <th style="padding: 8px; text-align: center; font-weight: bold;">Rate</th>
                </tr>
              </thead>
              <tbody>
                ${participants.map((p: any) => `
                  <tr style="border-bottom: 1px solid #e5e7eb;">
                    <td style="padding: 8px;">${p.name}</td>
                    <td style="padding: 8px;">${p.role}</td>
                    <td style="padding: 8px; text-align: center;">${p.requiredTrainingCount || 0}</td>
                    <td style="padding: 8px; text-align: center;">${p.completedTrainingCount || 0}</td>
                    <td style="padding: 8px; text-align: center;">${p.completionRate ? p.completionRate.toFixed(1) : '0'}%</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `

      reportContainer.innerHTML = htmlContent
      document.body.appendChild(reportContainer)

      const canvas = await html2canvas(reportContainer, {
        scale: 2,
        useCORS: true,
        logging: false,
      })

      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF('p', 'mm', 'letter')
      const imgWidth = 210
      const pageHeight = 297
      const imgHeight = (canvas.height * imgWidth) / canvas.width
      let heightLeft = imgHeight
      let position = 0

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
      heightLeft -= pageHeight

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight
        pdf.addPage()
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
        heightLeft -= pageHeight
      }

      const fileName = `Training_Audit_${(client?.name || 'Report').replace(/\s+/g, '_')}_${auditData.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`
      pdf.save(fileName)

      document.body.removeChild(reportContainer)
    } catch (error) {
      console.error('Error generating PDF:', error)
      alert('Error generating PDF. Please try again.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Summary & Finalize</h3>
        <button
          onClick={generatePDF}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg"
        >
          <Download className="w-4 h-4" />
          Download Report (PDF)
        </button>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
          <div className="text-sm text-gray-600 dark:text-gray-400">Total Participants</div>
          <div className="text-2xl font-bold">{participants.length}</div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
          <div className="text-sm text-gray-600 dark:text-gray-400">Completion Rate</div>
          <div className="text-2xl font-bold">{overallCompletionRate ? `${overallCompletionRate.toFixed(1)}%` : 'N/A'}</div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
          <div className="text-sm text-gray-600 dark:text-gray-400">Training Records</div>
          <div className="text-2xl font-bold">{records.length}</div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
          <div className="text-sm text-gray-600 dark:text-gray-400">Findings</div>
          <div className="text-2xl font-bold">{findings.length}</div>
        </div>
      </div>

      {/* Completion by Category */}
      {Object.keys(completionByCategory).length > 0 && (
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 mb-6">
          <h4 className="text-sm font-semibold mb-3">Completion Rate by Category</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {Object.entries(completionByCategory).map(([category, stats]) => {
              const rate = stats.total > 0 ? (stats.completed / stats.total) * 100 : 0
              return (
                <div key={category} className="text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">{category.replace(/_/g, ' ')}:</span>
                    <span className="font-semibold">{rate.toFixed(1)}%</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">Summary Conclusion</label>
          <textarea
            value={auditData.summaryConclusion}
            onChange={(e) => setAuditData({ ...auditData, summaryConclusion: e.target.value })}
            rows={4}
            className="w-full px-3 py-2 border rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Key Recommendations</label>
          <textarea
            value={auditData.keyRecommendations}
            onChange={(e) => setAuditData({ ...auditData, keyRecommendations: e.target.value })}
            rows={4}
            className="w-full px-3 py-2 border rounded-lg"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Risk Rating</label>
            <select
              value={auditData.riskRating}
              onChange={(e) => setAuditData({ ...auditData, riskRating: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="">Select...</option>
              <option value="Low">Low</option>
              <option value="Moderate">Moderate</option>
              <option value="High">High</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Risk Score</label>
            <input
              type="number"
              value={auditData.riskScore || ''}
              onChange={(e) => setAuditData({ ...auditData, riskScore: e.target.value ? parseInt(e.target.value) : null })}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Internal Notes</label>
          <textarea
            value={auditData.internalNotes}
            onChange={(e) => setAuditData({ ...auditData, internalNotes: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Client Summary Notes</label>
          <textarea
            value={auditData.clientSummaryNotes}
            onChange={(e) => setAuditData({ ...auditData, clientSummaryNotes: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border rounded-lg"
          />
        </div>
      </div>
    </div>
  )
}

