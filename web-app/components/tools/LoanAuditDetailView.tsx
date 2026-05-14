'use client'

import React, { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Download, Upload, CheckCircle, X, Edit, Trash2, Plus, FileText, AlertCircle, AlertTriangle, Info, Calendar, Clock, User, Building2, MapPin, Percent, Shield, TrendingUp, TrendingDown, FileCheck, AlertOctagon, CheckCircle2, XCircle, Minus, BarChart3, Target, Award, Zap } from 'lucide-react'
import { generateFindingFromTemplate } from '@/lib/loan-audits/finding-templates'
import { calculateAllScores } from '@/lib/loan-audits/scoring'
import { useAuth } from '@/context/AuthContext'
import LoanAuditAssignmentPanel from './LoanAuditAssignmentPanel'
import LoanAuditReviewPanel from './LoanAuditReviewPanel'
import LoanAuditActivityLog from './LoanAuditActivityLog'
import { getAvailableStatusTransitions, canReviewAudit } from '@/lib/loan-audits/permissions'

interface LoanAuditDetailViewProps {
  clientId: string
  auditId: string
  onClose?: () => void
}

interface ChecklistItem {
  id: string
  checkpoint_id: string
  category: string
  status: 'WAITING' | 'PASS' | 'FAIL' | 'N_A'
  document_verification?: any
  timing_compliance?: any
  notes?: string
}

interface Finding {
  id: string
  related_checkpoint_ids: string[]
  issue_summary: string
  explanation?: string
  recommendation: string
  severity: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL'
  internal_notes?: string
  evidence_files: string[]
  regulatory_citation?: string
}

interface Attachment {
  id: string
  file_name: string
  file_url: string
  file_type?: string
  category: 'WORKING_FILE' | 'FINAL_OUTPUT'
  uploaded_at: string
}

// Checklist configuration
const CHECKLIST_CONFIG = {
  'Application & Early Disclosures': [
    { id: 'intent_to_proceed', label: 'Intent to Proceed' },
    { id: 'initial_loan_application', label: 'Initial Loan Application' },
    { id: 'e_consent', label: 'E-Consent' },
    { id: 'borrower_cert_authorization', label: "Borrower's Cert and Authorization" },
    { id: 'privacy_notice', label: 'Privacy Notice' },
    { id: 'anti_steering_disclosure', label: 'Anti-Steering Disclosure' },
    { id: 'risk_based_pricing_notice', label: 'Risk-Based Pricing Notice' },
    { id: 'notice_to_home_applicant', label: 'Notice to Home Applicant' },
    { id: 'home_loan_toolkit', label: 'Home Loan Toolkit/CHARM/HELOC Booklet' },
    { id: 'homeownership_counseling_notice', label: 'Homeownership Counseling Notice' },
  ],
  'TRID & TILA': [
    { id: 'trid_disclosures', label: 'TRID Disclosures' },
    { id: 'trid_tolerances', label: 'TRID Tolerances' },
    { id: 'right_to_cancel', label: 'Right to Cancel' },
  ],
  'Government & State': [
    { id: 'safe_act', label: 'SAFE Act' },
    { id: 'lo_comp', label: 'LO Comp' },
    { id: 'us_patriot_act', label: 'US Patriot Act' },
    { id: 'state_disclosures', label: 'State Disclosures' },
    { id: 'government_disclosures', label: 'Government Disclosures' },
  ],
  'Collateral & Closing': [
    { id: 'initial_escrow_statement', label: 'Initial Escrow Statement' },
    { id: 'amortization_schedule', label: 'Amortization Schedule' },
    { id: 'mortgage_insurance', label: 'Mortgage Insurance' },
    { id: 'security_instrument', label: 'Security Instrument' },
    { id: 'note', label: 'Note' },
    { id: 'final_loan_application', label: 'Final Loan Application' },
  ],
}

const statusColors = {
  WAITING: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  PASS: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  FAIL: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  N_A: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
}

const auditStatusColors = {
  DRAFT: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
  IN_PROGRESS: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  READY_FOR_REVIEW: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  UNDER_REVIEW: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
  APPROVED: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  NEEDS_REVISION: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  COMPLETE: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  ON_HOLD: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
}

const severityColors = {
  LOW: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  MODERATE: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  HIGH: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
  CRITICAL: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
}

export default function LoanAuditDetailView({ clientId, auditId, onClose }: LoanAuditDetailViewProps) {
  const router = useRouter()
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  
  const [audit, setAudit] = useState<any>(null)
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([])
  const [findings, setFindings] = useState<Finding[]>([])
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null)
  const [showFindingEditor, setShowFindingEditor] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadCategory, setUploadCategory] = useState<'WORKING_FILE' | 'FINAL_OUTPUT'>('WORKING_FILE')
  const [isEditingLoanInfo, setIsEditingLoanInfo] = useState(false)
  const [editedLoanInfo, setEditedLoanInfo] = useState<any>({})
  const [loanOfficers, setLoanOfficers] = useState<any[]>([])

  useEffect(() => {
    loadAudit()
    loadLoanOfficers()
  }, [clientId, auditId])

  const loadLoanOfficers = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}/people`)
      if (response.ok) {
        const data = await response.json()
        // Filter to only Loan Officers
        const officers = data.filter((person: any) => person.role === 'Loan Officer' && person.employmentStatus === 'Active')
        setLoanOfficers(officers)
      }
    } catch (error) {
      console.error('Error loading loan officers:', error)
    }
  }

  const loadAudit = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/clients/${clientId}/loan-audits/${auditId}`)
      if (response.ok) {
        const data = await response.json()
        setAudit(data.audit)
        setChecklistItems(data.audit.checklist_items || [])
        setFindings(data.audit.findings || [])
        // Initialize edited loan info with current values
        setEditedLoanInfo({
          broker_name: data.audit.broker_name || '',
          broker_nmls_id: data.audit.broker_nmls_id || '',
          lender: data.audit.lender || '',
          loan_officer_id: data.audit.loan_officer_id || '',
        })
      }
      
      // Load attachments separately
      const attachmentsResponse = await fetch(`/api/clients/${clientId}/loan-audits/${auditId}/attachments`)
      if (attachmentsResponse.ok) {
        const attachmentsData = await attachmentsResponse.json()
        setAttachments(attachmentsData.attachments || [])
      }
      
      // Load activity log after initial load
      window.dispatchEvent(new CustomEvent('loan-audit-activity-refresh'))
    } catch (error) {
      console.error('Error loading audit:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('category', uploadCategory)
      if (user?.id) {
        formData.append('uploadedById', user.id)
      }

      const response = await fetch(`/api/clients/${clientId}/loan-audits/${auditId}/attachments`, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        // Reload attachments to get updated list
        const attachmentsResponse = await fetch(`/api/clients/${clientId}/loan-audits/${auditId}/attachments`)
        if (attachmentsResponse.ok) {
          const attachmentsData = await attachmentsResponse.json()
          setAttachments(attachmentsData.attachments || [])
        }
        // Refresh activity log to show upload
        window.dispatchEvent(new CustomEvent('loan-audit-activity-refresh'))
      } else {
        const error = await response.json()
        alert(`Failed to upload file: ${error.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error uploading file:', error)
      alert('Failed to upload file')
    } finally {
      setUploading(false)
      // Reset input
      e.target.value = ''
    }
  }

  const handleChecklistChange = async (checkpointId: string, category: string, itemId: string | undefined, status: 'WAITING' | 'PASS' | 'FAIL' | 'N_A') => {
    // Optimistically update the UI immediately - NO DELAY
    const oldItem = itemId ? checklistItems.find(i => i.id === itemId) : undefined
    
    // Update local state IMMEDIATELY - this happens synchronously
    if (oldItem) {
      setChecklistItems(prev => prev.map(item => 
        item.id === itemId ? { ...item, status } : item
      ))
    } else {
      const newItem: ChecklistItem = {
        id: 'temp-' + Date.now(),
        checkpoint_id: checkpointId,
        category,
        status,
        document_verification: null,
        timing_compliance: null,
        notes: undefined,
      }
      setChecklistItems(prev => [...prev, newItem])
    }
    
    // Auto-create finding if status is FAIL (do this immediately, don't wait for API)
    if (status === 'FAIL') {
      const existingFinding = findings.find(f => 
        f.related_checkpoint_ids.includes(checkpointId)
      )
      
      if (!existingFinding) {
        const template = generateFindingFromTemplate(checkpointId)
        const newFinding: Finding = {
          id: 'draft',
          related_checkpoint_ids: [checkpointId],
          issue_summary: template?.defaultIssueSummary || `Issue with ${checkpointId}`,
          explanation: template?.defaultExplanation || undefined,
          recommendation: template?.defaultRecommendation || 'Please review and provide remediation plan.',
          severity: (template?.severityOverride as any) || 'MODERATE',
          evidence_files: [],
          regulatory_citation: template?.regulatoryCitation || undefined,
        }
        setSelectedFinding(newFinding)
        setShowFindingEditor(true)
      }
    }
    
    // Recalculate scores immediately with updated state
    const updatedItems = oldItem 
      ? checklistItems.map(item => item.id === itemId ? { ...item, status } : item)
      : [...checklistItems, { id: 'temp', checkpoint_id: checkpointId, category, status } as ChecklistItem]
    const scores = calculateAllScores(updatedItems, findings)
    
        // Update audit scores immediately (optimistic)
        setAudit((prev: any) => prev ? {
          ...prev,
          overall_result: scores.overallResult as any,
          compliance_score: scores.complianceScore,
          risk_score: scores.riskScore,
        } : prev)
        
        // Trigger activity log refresh
        window.dispatchEvent(new CustomEvent('loan-audit-activity-refresh'))
        
        // Now do API calls in background - don't await, don't block
        setIsSaving(true)
        
        // Fire and forget - don't block UI
        Promise.all([
      // Save checklist item
      !itemId 
        ? fetch(`/api/clients/${clientId}/loan-audits/${auditId}/checklist`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ checkpointId, category, status }),
          })
        : fetch(`/api/clients/${clientId}/loan-audits/${auditId}/checklist`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items: [{ id: itemId, status }] }),
          }),
      // Update scores
      fetch(`/api/clients/${clientId}/loan-audits/${auditId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          overallResult: scores.overallResult,
          complianceScore: scores.complianceScore,
          riskScore: scores.riskScore,
        }),
      })
    ]).then(async ([checklistResponse, scoreResponse]) => {
      if (checklistResponse.ok) {
        const data = await checklistResponse.json()
        // Update with real server data
        if (data.checklistItem) {
          setChecklistItems(prev => {
            const filtered = prev.filter(i => i.checkpoint_id !== checkpointId || !i.id.startsWith('temp-'))
            return [...filtered, data.checklistItem]
          })
        } else if (data.checklistItems) {
          setChecklistItems(data.checklistItems)
        }
      } else {
        // Revert on error
        if (oldItem) {
          setChecklistItems(prev => prev.map(item => 
            item.id === itemId ? oldItem : item
          ))
        } else {
          setChecklistItems(prev => prev.filter(item => 
            !item.id.startsWith('temp-') || item.checkpoint_id !== checkpointId
          ))
        }
        const error = await checklistResponse.json()
        console.error('Error updating checklist:', error)
      }
      
      setIsSaving(false)
    }).catch(error => {
      // Revert on error
      if (oldItem) {
        setChecklistItems(prev => prev.map(item => 
          item.id === itemId ? oldItem : item
        ))
      } else {
        setChecklistItems(prev => prev.filter(item => 
          !item.id.startsWith('temp-') || item.checkpoint_id !== checkpointId
        ))
      }
      console.error('Error updating checklist:', error)
      setIsSaving(false)
    })
  }

  const handleSaveFinding = async (finding: Finding) => {
    try {
      setIsSaving(true)
      const url = finding.id === 'draft' || !finding.id
        ? `/api/clients/${clientId}/loan-audits/${auditId}/findings`
        : `/api/clients/${clientId}/loan-audits/${auditId}/findings/${finding.id}`
      
      const method = finding.id === 'draft' || !finding.id ? 'POST' : 'PUT'
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          relatedCheckpointIds: finding.related_checkpoint_ids,
          issueSummary: finding.issue_summary,
          explanation: finding.explanation,
          recommendation: finding.recommendation,
          severity: finding.severity,
          internalNotes: finding.internal_notes,
          evidenceFiles: finding.evidence_files,
          regulatoryCitation: finding.regulatory_citation,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        const updatedFindings = method === 'POST'
          ? [...findings, data.finding]
          : findings.map(f => f.id === finding.id ? data.finding : f)
        
        setFindings(updatedFindings)
        
        // Recalculate scores after finding update
        const scores = calculateAllScores(checklistItems, updatedFindings)
        
        // Update audit with new scores
        await fetch(`/api/clients/${clientId}/loan-audits/${auditId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            overallResult: scores.overallResult,
            complianceScore: scores.complianceScore,
            riskScore: scores.riskScore,
          }),
        })
        
        // Refresh activity log to show new finding
        window.dispatchEvent(new CustomEvent('loan-audit-activity-refresh'))
        
        setShowFindingEditor(false)
        setSelectedFinding(null)
        await loadAudit() // Reload to get updated scores
      }
    } catch (error) {
      console.error('Error saving finding:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteFinding = async (findingId: string) => {
    if (!confirm('Are you sure you want to delete this finding?')) return

    try {
      const response = await fetch(`/api/clients/${clientId}/loan-audits/${auditId}/findings/${findingId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setFindings(findings.filter(f => f.id !== findingId))
      }
    } catch (error) {
      console.error('Error deleting finding:', error)
    }
  }

  const handleStartEditLoanInfo = () => {
    setEditedLoanInfo({
      borrower_names: audit.borrower_names || '',
      property_address: audit.property_address || '',
      occupancy: audit.occupancy || '',
      application_date: audit.application_date || '',
      closing_date: audit.closing_date || '',
      due_date: audit.due_date || '',
      broker_name: audit.broker_name || '',
      broker_nmls_id: audit.broker_nmls_id || '',
      lender: audit.lender || '',
      loan_officer_id: audit.loan_officer_id || '',
    })
    setIsEditingLoanInfo(true)
  }

  const handleCancelEditLoanInfo = () => {
    setIsEditingLoanInfo(false)
    setEditedLoanInfo({})
  }

  const handleSaveLoanInfo = async () => {
    try {
      setIsSaving(true)
      const response = await fetch(`/api/clients/${clientId}/loan-audits/${auditId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          borrowerNames: editedLoanInfo.borrower_names,
          propertyAddress: editedLoanInfo.property_address,
          occupancy: editedLoanInfo.occupancy,
          applicationDate: editedLoanInfo.application_date || null,
          closingDate: editedLoanInfo.closing_date || null,
          dueDate: editedLoanInfo.due_date || null,
          brokerName: editedLoanInfo.broker_name,
          brokerNmlsId: editedLoanInfo.broker_nmls_id,
          lender: editedLoanInfo.lender,
          loanOfficerId: editedLoanInfo.loan_officer_id || null,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setAudit(data.audit)
        setIsEditingLoanInfo(false)
        setEditedLoanInfo({})
        // Refresh activity log to show update
        window.dispatchEvent(new CustomEvent('loan-audit-activity-refresh'))
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to update loan information')
      }
    } catch (error) {
      console.error('Error saving loan information:', error)
      alert('Failed to save loan information')
    } finally {
      setIsSaving(false)
    }
  }

  const getChecklistItem = (checkpointId: string): ChecklistItem | undefined => {
    return checklistItems.find(item => item.checkpoint_id === checkpointId)
  }

  const getCheckpointFindings = (checkpointId: string): Finding[] => {
    return findings.filter(f => f.related_checkpoint_ids.includes(checkpointId))
  }

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#3b82f6] mx-auto mb-4"></div>
        <p className="text-gray-600 dark:text-gray-400">Loading audit...</p>
      </div>
    )
  }

  if (!audit) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 dark:text-gray-400">Audit not found</p>
      </div>
    )
  }

  const overallResultColor = audit.overall_result === 'PASS'
    ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
    : audit.overall_result === 'PASS_WITH_FINDINGS'
    ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
    : audit.overall_result === 'FAIL'
    ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'

  // Calculate completion metrics
  const totalCheckpoints = checklistItems.filter(item => item.status !== 'N_A').length
  const completedCheckpoints = checklistItems.filter(item => item.status === 'PASS' || item.status === 'FAIL').length
  const passedCheckpoints = checklistItems.filter(item => item.status === 'PASS').length
  const failedCheckpoints = checklistItems.filter(item => item.status === 'FAIL').length
  const completionPercentage = totalCheckpoints > 0 ? Math.round((completedCheckpoints / totalCheckpoints) * 100) : 0
  const passRate = completedCheckpoints > 0 ? Math.round((passedCheckpoints / completedCheckpoints) * 100) : 0

  // Calculate finding counts by severity
  const criticalFindings = findings.filter(f => f.severity === 'CRITICAL').length
  const highFindings = findings.filter(f => f.severity === 'HIGH').length
  const moderateFindings = findings.filter(f => f.severity === 'MODERATE').length
  const lowFindings = findings.filter(f => f.severity === 'LOW').length

  // Get assigned user name
  const assignedUserName = audit.assigned_user 
    ? `${audit.assigned_user.first_name || ''} ${audit.assigned_user.last_name || ''}`.trim() || audit.assigned_user.email
    : 'Unassigned'

  return (
    <div className="max-w-[1600px] mx-auto space-y-6 pb-8">
      {/* Professional Header with Key Metrics */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900 rounded-xl shadow-lg border border-blue-100 dark:border-gray-700 overflow-hidden">
        {/* Top Bar */}
        <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => onClose ? onClose() : router.push(`/clients/${clientId}/services/loan-audits`)}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <div className="h-6 w-px bg-gray-300 dark:bg-gray-600"></div>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                    Loan #{audit.loan_number}
                  </h1>
                  <span className={`px-3 py-1 text-xs font-semibold rounded-full uppercase tracking-wide ${auditStatusColors[audit.status as keyof typeof auditStatusColors] || statusColors.WAITING}`}>
                    {audit.status.replace(/_/g, ' ')}
                  </span>
                  {audit.overall_result && (
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full uppercase tracking-wide ${overallResultColor}`}>
                      {audit.overall_result.replace(/_/g, ' ')}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 mt-2 text-sm text-gray-600 dark:text-gray-400">
                  {audit.cycle && (
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4" />
                      {audit.cycle.cycle_label}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <User className="w-4 h-4" />
                    {assignedUserName}
                  </span>
                  {audit.due_date && (
                    <span className={`flex items-center gap-1.5 ${new Date(audit.due_date) < new Date() ? 'text-red-600 dark:text-red-400' : ''}`}>
                      <Clock className="w-4 h-4" />
                      Due: {new Date(audit.due_date).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => window.open(`/api/clients/${clientId}/loan-audits/${auditId}/pdf`, '_blank')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 rounded-lg font-medium text-sm shadow-sm transition-all hover:shadow-md"
              >
                <Download className="w-4 h-4" />
                PDF Report
              </button>
              {!isClientViewer && (
                <button
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg font-medium text-sm shadow-sm transition-all hover:shadow-md"
                >
                  <Upload className="w-4 h-4" />
                  Upload Documents
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Key Metrics Dashboard */}
        <div className="px-6 py-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Compliance Score */}
            <div className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                    <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Compliance</span>
                </div>
                {audit.compliance_score !== null && audit.compliance_score >= 90 && (
                  <Award className="w-4 h-4 text-green-500" />
                )}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-900 dark:text-white">
                  {audit.compliance_score !== null ? audit.compliance_score : '—'}
                </span>
                <span className="text-sm text-gray-500 dark:text-gray-400">/ 100</span>
              </div>
              {audit.compliance_score !== null && (
                <div className="mt-3 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all ${
                      audit.compliance_score >= 90 ? 'bg-green-500' :
                      audit.compliance_score >= 75 ? 'bg-yellow-500' :
                      'bg-red-500'
                    }`}
                    style={{ width: `${audit.compliance_score}%` }}
                  />
                </div>
              )}
            </div>

            {/* Risk Score */}
            <div className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
                    <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  </div>
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Risk Score</span>
                </div>
                {audit.risk_score !== null && audit.risk_score <= 10 && (
                  <TrendingDown className="w-4 h-4 text-green-500" />
                )}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-900 dark:text-white">
                  {audit.risk_score !== null ? audit.risk_score : '—'}
                </span>
                <span className="text-sm text-gray-500 dark:text-gray-400">/ 100</span>
              </div>
              {audit.risk_score !== null && (
                <div className="mt-3 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all ${
                      audit.risk_score <= 10 ? 'bg-green-500' :
                      audit.risk_score <= 25 ? 'bg-yellow-500' :
                      'bg-red-500'
                    }`}
                    style={{ width: `${audit.risk_score}%` }}
                  />
                </div>
              )}
            </div>

            {/* Completion Progress */}
            <div className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                    <Target className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Progress</span>
                </div>
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">{completionPercentage}%</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-900 dark:text-white">
                  {completedCheckpoints}
                </span>
                <span className="text-sm text-gray-500 dark:text-gray-400">/ {totalCheckpoints}</span>
              </div>
              <div className="mt-3 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-500 rounded-full transition-all"
                  style={{ width: `${completionPercentage}%` }}
                />
              </div>
            </div>

            {/* Findings Summary */}
            <div className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Findings</span>
                </div>
                {findings.length > 0 && (
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    criticalFindings > 0 ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' :
                    highFindings > 0 ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400' :
                    'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                  }`}>
                    {criticalFindings + highFindings} Critical
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-900 dark:text-white">
                  {findings.length}
                </span>
                <span className="text-sm text-gray-500 dark:text-gray-400">Total</span>
              </div>
              {findings.length > 0 && (
                <div className="mt-3 flex items-center gap-2 text-xs">
                  {criticalFindings > 0 && (
                    <span className="flex items-center gap-1 text-red-600 dark:text-red-400">
                      <AlertOctagon className="w-3 h-3" />
                      {criticalFindings}
                    </span>
                  )}
                  {highFindings > 0 && (
                    <span className="flex items-center gap-1 text-orange-600 dark:text-orange-400">
                      <AlertTriangle className="w-3 h-3" />
                      {highFindings}
                    </span>
                  )}
                  {moderateFindings > 0 && (
                    <span className="flex items-center gap-1 text-yellow-600 dark:text-yellow-400">
                      <AlertCircle className="w-3 h-3" />
                      {moderateFindings}
                    </span>
                  )}
                  {lowFindings > 0 && (
                    <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                      <Info className="w-3 h-3" />
                      {lowFindings}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Quick Stats Row */}
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm rounded-lg px-4 py-3 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                <span>Passed: {passedCheckpoints}</span>
              </div>
            </div>
            <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm rounded-lg px-4 py-3 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <XCircle className="w-4 h-4 text-red-500" />
                <span>Failed: {failedCheckpoints}</span>
              </div>
            </div>
            <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm rounded-lg px-4 py-3 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <Percent className="w-4 h-4 text-blue-500" />
                <span>Pass Rate: {passRate}%</span>
              </div>
            </div>
            <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm rounded-lg px-4 py-3 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <FileCheck className="w-4 h-4 text-purple-500" />
                <span>Attachments: {attachments.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Loan Details Card - Enhanced */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800 px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Loan Information</h2>
                </div>
                {!isClientViewer && (
                  !isEditingLoanInfo ? (
                    <button
                      onClick={handleStartEditLoanInfo}
                      className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                      <Edit className="w-4 h-4" />
                      Edit
                    </button>
                  ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCancelEditLoanInfo}
                      disabled={isSaving}
                      className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveLoanInfo}
                      disabled={isSaving}
                      className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-[#3b82f6] hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
                    >
                      {isSaving ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4" />
                          Save
                        </>
                      )}
                    </button>
                  </div>
                  )
                )}
              </div>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Key Loan Details */}
                <div className="space-y-4">
                  <div className="pb-4 border-b border-gray-200 dark:border-gray-700">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block">Borrower Information</label>
                    {isEditingLoanInfo ? (
                      <input
                        type="text"
                        value={editedLoanInfo.borrower_names || ''}
                        onChange={(e) => setEditedLoanInfo({ ...editedLoanInfo, borrower_names: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-base font-semibold"
                        placeholder="Enter borrower names"
                      />
                    ) : (
                      <p className="text-base font-semibold text-gray-900 dark:text-white">
                        {audit.borrower_names || 'N/A'}
                      </p>
                    )}
                  </div>
                  <div className="pb-4 border-b border-gray-200 dark:border-gray-700">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      Property Address
                    </label>
                    {isEditingLoanInfo ? (
                      <input
                        type="text"
                        value={editedLoanInfo.property_address || ''}
                        onChange={(e) => setEditedLoanInfo({ ...editedLoanInfo, property_address: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-base"
                        placeholder="Enter property address"
                      />
                    ) : (
                      <p className="text-base text-gray-900 dark:text-white">
                        {audit.property_address || 'N/A'}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block">Occupancy Type</label>
                    {isEditingLoanInfo ? (
                      <input
                        type="text"
                        value={editedLoanInfo.occupancy || ''}
                        onChange={(e) => setEditedLoanInfo({ ...editedLoanInfo, occupancy: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-base"
                        placeholder="Enter occupancy type"
                      />
                    ) : (
                      <p className="text-base text-gray-900 dark:text-white">
                        {audit.occupancy || 'N/A'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Dates & Timeline */}
                <div className="space-y-4">
                  <div className="pb-4 border-b border-gray-200 dark:border-gray-700">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      Application Date
                    </label>
                    {isEditingLoanInfo ? (
                      <input
                        type="date"
                        value={editedLoanInfo.application_date ? editedLoanInfo.application_date.split('T')[0] : ''}
                        onChange={(e) => setEditedLoanInfo({ ...editedLoanInfo, application_date: e.target.value ? new Date(e.target.value).toISOString() : '' })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-base font-medium"
                      />
                    ) : (
                      <p className="text-base font-medium text-gray-900 dark:text-white">
                        {audit.application_date ? new Date(audit.application_date).toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        }) : 'N/A'}
                      </p>
                    )}
                  </div>
                  <div className="pb-4 border-b border-gray-200 dark:border-gray-700">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      Closing Date
                    </label>
                    {isEditingLoanInfo ? (
                      <input
                        type="date"
                        value={editedLoanInfo.closing_date ? editedLoanInfo.closing_date.split('T')[0] : ''}
                        onChange={(e) => setEditedLoanInfo({ ...editedLoanInfo, closing_date: e.target.value ? new Date(e.target.value).toISOString() : '' })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-base font-medium"
                      />
                    ) : (
                      <p className="text-base font-medium text-gray-900 dark:text-white">
                        {audit.closing_date ? new Date(audit.closing_date).toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        }) : 'N/A'}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      Due Date
                    </label>
                    {isEditingLoanInfo ? (
                      <input
                        type="date"
                        value={editedLoanInfo.due_date ? editedLoanInfo.due_date.split('T')[0] : ''}
                        onChange={(e) => setEditedLoanInfo({ ...editedLoanInfo, due_date: e.target.value ? new Date(e.target.value).toISOString() : '' })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-base font-medium"
                      />
                    ) : (
                      <p className={`text-base font-medium ${
                        audit.due_date && new Date(audit.due_date) < new Date() 
                          ? 'text-red-600 dark:text-red-400' 
                          : 'text-gray-900 dark:text-white'
                      }`}>
                        {audit.due_date ? new Date(audit.due_date).toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        }) : 'N/A'}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Broker & Lender Information */}
              <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Broker & Lender Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block">Broker Name</label>
                    {isEditingLoanInfo ? (
                      <input
                        type="text"
                        value={editedLoanInfo.broker_name || ''}
                        onChange={(e) => setEditedLoanInfo({ ...editedLoanInfo, broker_name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                        placeholder="Enter broker name"
                      />
                    ) : (
                      <p className="text-sm text-gray-900 dark:text-white">
                        {audit.broker_name || 'N/A'}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block">Broker NMLS ID</label>
                    {isEditingLoanInfo ? (
                      <input
                        type="text"
                        value={editedLoanInfo.broker_nmls_id || ''}
                        onChange={(e) => setEditedLoanInfo({ ...editedLoanInfo, broker_nmls_id: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm font-mono"
                        placeholder="Enter broker NMLS ID"
                      />
                    ) : (
                      <p className="text-sm font-mono text-gray-900 dark:text-white">
                        {audit.broker_nmls_id || 'N/A'}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block">Lender</label>
                    {isEditingLoanInfo ? (
                      <input
                        type="text"
                        value={editedLoanInfo.lender || ''}
                        onChange={(e) => setEditedLoanInfo({ ...editedLoanInfo, lender: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                        placeholder="Enter lender name"
                      />
                    ) : (
                      <p className="text-sm text-gray-900 dark:text-white">
                        {audit.lender || 'N/A'}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block">Loan Officer</label>
                    {isEditingLoanInfo ? (
                      <select
                        value={editedLoanInfo.loan_officer_id || ''}
                        onChange={(e) => setEditedLoanInfo({ ...editedLoanInfo, loan_officer_id: e.target.value || null })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      >
                        <option value="">Select Loan Officer</option>
                        {loanOfficers.map((officer) => (
                          <option key={officer.id} value={officer.id}>
                            {officer.fullName} {officer.nmlsId ? `(${officer.nmlsId})` : ''}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className="text-sm text-gray-900 dark:text-white">
                        {audit.loan_officer?.full_name || audit.loan_officer?.fullName || 'N/A'}
                        {audit.loan_officer?.nmls_id && (
                          <span className="text-gray-500 dark:text-gray-400 ml-2">
                            ({audit.loan_officer.nmls_id})
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Audit Timeline & Meta */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800 px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Audit Timeline</h2>
              </div>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block">Completion Date</label>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {audit.audit_completion_date ? new Date(audit.audit_completion_date).toLocaleDateString() : 'Not completed'}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block">Reviewed by AM</label>
                  <div className="flex items-center gap-2">
                    {audit.reviewed_by_am ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-gray-400" />
                    )}
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {audit.reviewed_by_am ? 'Yes' : 'No'}
                    </p>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block">Audits Completed</label>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {audit.audits_completed_from_service_orders || 0}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block">Created</label>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {new Date(audit.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Checklist Sections - Enhanced Professional Design */}
          {Object.entries(CHECKLIST_CONFIG).map(([category, checkpoints]) => {
            // Count all checkpoints in the category (not just those in database)
            const categoryTotal = checkpoints.length
            
            // For each checkpoint, check if it exists and what its status is
            const categoryPassed = checkpoints.filter(cp => {
              const item = getChecklistItem(cp.id)
              return item?.status === 'PASS'
            }).length
            
            const categoryFailed = checkpoints.filter(cp => {
              const item = getChecklistItem(cp.id)
              return item?.status === 'FAIL'
            }).length
            
            const categoryCompleted = checkpoints.filter(cp => {
              const item = getChecklistItem(cp.id)
              return item && (item.status === 'PASS' || item.status === 'FAIL')
            }).length
            
            const categoryProgress = categoryTotal > 0 ? Math.round((categoryCompleted / categoryTotal) * 100) : 0
            
            return (
              <div key={category} className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                {/* Category Header with Progress */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-700 dark:to-gray-800 px-6 py-5 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                        <FileCheck className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">{category}</h2>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                          {categoryCompleted} of {categoryTotal} checkpoints completed
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <div className="text-3xl font-bold text-gray-900 dark:text-white">{categoryProgress}%</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Complete</div>
                      </div>
                      <div className="w-20 h-20 relative">
                        <svg className="transform -rotate-90 w-20 h-20">
                          <circle
                            cx="40"
                            cy="40"
                            r="36"
                            stroke="currentColor"
                            strokeWidth="6"
                            fill="transparent"
                            className="text-gray-200 dark:text-gray-700"
                          />
                          <circle
                            cx="40"
                            cy="40"
                            r="36"
                            stroke="currentColor"
                            strokeWidth="6"
                            fill="transparent"
                            strokeDasharray={`${2 * Math.PI * 36}`}
                            strokeDashoffset={`${2 * Math.PI * 36 * (1 - categoryProgress / 100)}`}
                            className={`transition-all ${
                              categoryProgress === 100 && categoryFailed === 0 ? 'text-green-500' :
                              categoryProgress === 100 ? 'text-yellow-500' :
                              'text-blue-500'
                            }`}
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-center">
                            <div className={`text-sm font-bold ${
                              categoryFailed > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'
                            }`}>
                              {categoryPassed}
                            </div>
                            <div className="text-[9px] text-gray-500 dark:text-gray-400">passed</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  {/* Progress Bar */}
                  <div className="mt-4 h-2.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div className="h-full flex">
                      <div 
                        className="bg-green-500 transition-all"
                        style={{ width: `${categoryTotal > 0 ? (categoryPassed / categoryTotal) * 100 : 0}%` }}
                      />
                      <div 
                        className="bg-red-500 transition-all"
                        style={{ width: `${categoryTotal > 0 ? (categoryFailed / categoryTotal) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Checklist Items */}
                <div className="p-6">
                  <div className="space-y-3">
                    {checkpoints.map((checkpoint) => {
                      const item = getChecklistItem(checkpoint.id)
                      const checkpointFindings = getCheckpointFindings(checkpoint.id)
                      const status = item?.status || 'WAITING'
                      
                      return (
                        <div 
                          key={checkpoint.id} 
                          className={`group flex items-center gap-4 p-4 border-2 rounded-xl transition-all ${
                            status === 'PASS' 
                              ? 'border-green-200 dark:border-green-900/30 bg-green-50/50 dark:bg-green-900/10' 
                              : status === 'FAIL'
                              ? 'border-red-200 dark:border-red-900/30 bg-red-50/50 dark:bg-red-900/10'
                              : status === 'N_A'
                              ? 'border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50'
                              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-md'
                          }`}
                        >
                          {/* Status Icon */}
                          <div className="flex-shrink-0">
                            {status === 'PASS' ? (
                              <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center ring-2 ring-green-200 dark:ring-green-900/50">
                                <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" />
                              </div>
                            ) : status === 'FAIL' ? (
                              <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center ring-2 ring-red-200 dark:ring-red-900/50">
                                <XCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
                              </div>
                            ) : status === 'N_A' ? (
                              <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center ring-2 ring-gray-200 dark:ring-gray-600">
                                <Minus className="w-6 h-6 text-gray-400 dark:text-gray-500" />
                              </div>
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center ring-2 ring-yellow-200 dark:ring-yellow-900/50">
                                <Clock className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
                              </div>
                            )}
                          </div>

                          {/* Checkpoint Label */}
                          <div className="flex-1 min-w-0">
                            <p className="text-base font-semibold text-gray-900 dark:text-white">
                              {checkpoint.label}
                            </p>
                            {checkpointFindings.length > 0 && (
                              <div className="flex items-center gap-2 mt-1.5">
                                <AlertCircle className="w-4 h-4 text-red-500" />
                                <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                                  {checkpointFindings.length} finding{checkpointFindings.length !== 1 ? 's' : ''} identified
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Status Dropdown */}
                          <div className="flex-shrink-0 relative">
                            {isClientViewer ? (
                              <div className={`px-4 py-2.5 border-2 rounded-lg font-semibold text-sm ${
                                status === 'PASS'
                                  ? 'border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300'
                                  : status === 'FAIL'
                                  ? 'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300'
                                  : status === 'N_A'
                                  ? 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                                  : 'border-yellow-300 dark:border-yellow-700 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300'
                              }`}>
                                {status === 'WAITING' ? '⏳ Waiting' :
                                 status === 'PASS' ? '✅ Pass' :
                                 status === 'FAIL' ? '❌ Fail' :
                                 '➖ N/A'}
                              </div>
                            ) : (
                              <select
                                value={status}
                                onChange={(e) => handleChecklistChange(checkpoint.id, category, item?.id, e.target.value as any)}
                                disabled={isSaving}
                                className={`px-4 py-2.5 border-2 rounded-lg font-semibold text-sm transition-all cursor-pointer ${
                                  isSaving ? 'opacity-50 cursor-not-allowed' : ''
                                } ${
                                  status === 'PASS'
                                    ? 'border-green-300 dark:border-green-700 bg-white dark:bg-gray-800 text-green-700 dark:text-green-300 hover:bg-green-50 dark:hover:bg-green-900/20'
                                    : status === 'FAIL'
                                    ? 'border-red-300 dark:border-red-700 bg-white dark:bg-gray-800 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20'
                                    : status === 'N_A'
                                    ? 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                                    : 'border-yellow-300 dark:border-yellow-700 bg-white dark:bg-gray-800 text-yellow-700 dark:text-yellow-300 hover:bg-yellow-50 dark:hover:bg-yellow-900/20'
                                }`}
                              >
                                <option value="WAITING">⏳ Waiting</option>
                                <option value="PASS">✅ Pass</option>
                                <option value="FAIL">❌ Fail</option>
                                <option value="N_A">➖ N/A</option>
                              </select>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            )
          })}

          {/* Findings Section - Enhanced Professional Design */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="bg-gradient-to-r from-orange-50 to-red-50 dark:from-gray-700 dark:to-gray-800 px-6 py-5 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                    <AlertTriangle className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">Compliance Findings</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                      {findings.length} finding{findings.length !== 1 ? 's' : ''} identified
                      {criticalFindings > 0 && ` • ${criticalFindings} critical`}
                      {highFindings > 0 && ` • ${highFindings} high priority`}
                    </p>
                  </div>
                </div>
                {!isClientViewer && (
                  <button
                    onClick={() => {
                      setSelectedFinding(null)
                      setShowFindingEditor(true)
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg font-semibold text-sm shadow-sm transition-all hover:shadow-md"
                  >
                    <Plus className="w-4 h-4" />
                    Add Finding
                  </button>
                )}
              </div>
            </div>
            <div className="p-6">
              {findings.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <CheckCircle2 className="w-8 h-8 text-green-600 dark:text-green-400" />
                  </div>
                  <p className="text-base font-medium text-gray-900 dark:text-white mb-1">No Findings</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">All checkpoints have passed compliance review</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Sort findings by severity (critical first) */}
                  {[...findings].sort((a, b) => {
                    const severityOrder = { CRITICAL: 0, HIGH: 1, MODERATE: 2, LOW: 3 }
                    return (severityOrder[a.severity] || 4) - (severityOrder[b.severity] || 4)
                  }).map((finding) => (
                    <div 
                      key={finding.id} 
                      className={`border-2 rounded-xl p-5 transition-all hover:shadow-lg ${
                        finding.severity === 'CRITICAL'
                          ? 'border-red-300 dark:border-red-900/50 bg-red-50/50 dark:bg-red-900/10'
                          : finding.severity === 'HIGH'
                          ? 'border-orange-300 dark:border-orange-900/50 bg-orange-50/50 dark:bg-orange-900/10'
                          : finding.severity === 'MODERATE'
                          ? 'border-yellow-300 dark:border-yellow-900/50 bg-yellow-50/50 dark:bg-yellow-900/10'
                          : 'border-blue-300 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-900/10'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-start gap-3 flex-1">
                          <div className={`p-2 rounded-lg ${
                            finding.severity === 'CRITICAL'
                              ? 'bg-red-100 dark:bg-red-900/30'
                              : finding.severity === 'HIGH'
                              ? 'bg-orange-100 dark:bg-orange-900/30'
                              : finding.severity === 'MODERATE'
                              ? 'bg-yellow-100 dark:bg-yellow-900/30'
                              : 'bg-blue-100 dark:bg-blue-900/30'
                          }`}>
                            {finding.severity === 'CRITICAL' ? (
                              <AlertOctagon className="w-5 h-5 text-red-600 dark:text-red-400" />
                            ) : finding.severity === 'HIGH' ? (
                              <AlertTriangle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                            ) : finding.severity === 'MODERATE' ? (
                              <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                            ) : (
                              <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className={`px-3 py-1 text-xs font-bold rounded-full uppercase tracking-wide ${severityColors[finding.severity]}`}>
                                {finding.severity}
                              </span>
                              {finding.related_checkpoint_ids.length > 0 && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  Related to {finding.related_checkpoint_ids.length} checkpoint{finding.related_checkpoint_ids.length !== 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2">
                              {finding.issue_summary}
                            </h3>
                            {finding.explanation && (
                              <p className="text-sm text-gray-700 dark:text-gray-300 mb-3 leading-relaxed">
                                {finding.explanation}
                              </p>
                            )}
                            <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700 mt-3">
                              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Recommendation</p>
                              <p className="text-sm text-gray-900 dark:text-white font-medium">
                                {finding.recommendation}
                              </p>
                            </div>
                            {finding.regulatory_citation && (
                              <div className="mt-3 flex items-center gap-2 text-xs">
                                <FileText className="w-3.5 h-3.5 text-gray-400" />
                                <span className="text-gray-600 dark:text-gray-400">
                                  <strong>Regulatory Citation:</strong> {finding.regulatory_citation}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                        {!isClientViewer && (
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <button
                              onClick={() => {
                                setSelectedFinding(finding)
                                setShowFindingEditor(true)
                              }}
                              className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                              title="Edit finding"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteFinding(finding.id)}
                              className="p-2 text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                              title="Delete finding"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Assignment, Review, Attachments & Comments */}
        <div className="space-y-6">
          {/* Assignment Panel */}
          <LoanAuditAssignmentPanel
            clientId={clientId}
            auditId={auditId}
            currentAssignee={audit.assigned_user}
            onAssignmentChange={loadAudit}
            isClientViewer={isClientViewer}
          />

          {/* Review Panel (Admin Only) */}
          {user && (user.isEaseTeam === true || (user.role && ['super_admin', 'admin', 'team_member'].includes(user.role))) && (
            <LoanAuditReviewPanel
              clientId={clientId}
              auditId={auditId}
              currentStatus={audit.status}
              reviewedBy={audit.reviewed_by_user}
              reviewedAt={audit.reviewed_at}
              reviewNotes={audit.review_notes}
              onReviewComplete={loadAudit}
            />
          )}

          {/* Status Transition Buttons */}
          {user && !isClientViewer && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Status Actions</h3>
              <div className="flex flex-wrap gap-2">
                {getAvailableStatusTransitions(user as any, audit.status as any).map((newStatus) => (
                  <button
                    key={newStatus}
                    onClick={async () => {
                      try {
                        const response = await fetch(`/api/clients/${clientId}/loan-audits/${auditId}/status`, {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ status: newStatus }),
                        })
                        if (response.ok) {
                          // Refresh activity log to show status change
                          window.dispatchEvent(new CustomEvent('loan-audit-activity-refresh'))
                          await loadAudit()
                        } else {
                          const error = await response.json()
                          alert(error.error || 'Failed to update status')
                        }
                      } catch (error) {
                        console.error('Error updating status:', error)
                        alert('Failed to update status')
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#3b82f6] text-white hover:bg-blue-700"
                  >
                    Mark as {newStatus.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Attachments */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Attachments</h2>
              {!isClientViewer && (
                <div className="flex items-center gap-2">
                  <select
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value as 'WORKING_FILE' | 'FINAL_OUTPUT')}
                    className="text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="WORKING_FILE">Working File</option>
                    <option value="FINAL_OUTPUT">Final Output</option>
                  </select>
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      className="hidden"
                      onChange={handleFileUpload}
                      disabled={uploading}
                    />
                    <span className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-[#3b82f6] rounded-lg hover:bg-[#2563eb] disabled:opacity-50 disabled:cursor-not-allowed">
                      {uploading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4" />
                          Upload
                        </>
                      )}
                    </span>
                  </label>
                </div>
              )}
            </div>
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Working Files</h3>
                <div className="space-y-2">
                  {attachments.filter(a => a.category === 'WORKING_FILE').length === 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400 italic">No working files uploaded</p>
                  ) : (
                    attachments.filter(a => a.category === 'WORKING_FILE').map((attachment) => (
                      <div key={attachment.id} className="flex items-center gap-2 p-2 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700/50">
                        <FileText className="w-4 h-4 text-gray-400" />
                        <a
                          href={attachment.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-gray-900 dark:text-white flex-1 hover:text-[#3b82f6]"
                        >
                          {attachment.file_name}
                        </a>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {new Date(attachment.uploaded_at).toLocaleDateString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Final Outputs</h3>
                <div className="space-y-2">
                  {attachments.filter(a => a.category === 'FINAL_OUTPUT').length === 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400 italic">No final outputs uploaded</p>
                  ) : (
                    attachments.filter(a => a.category === 'FINAL_OUTPUT').map((attachment) => (
                      <div key={attachment.id} className="flex items-center gap-2 p-2 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700/50">
                        <FileText className="w-4 h-4 text-gray-400" />
                        <a
                          href={attachment.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-gray-900 dark:text-white flex-1 hover:text-[#3b82f6]"
                        >
                          {attachment.file_name}
                        </a>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {new Date(attachment.uploaded_at).toLocaleDateString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Internal Comments */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Internal Comments</h2>
            {isClientViewer ? (
              <div className="px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900/50 text-sm text-gray-900 dark:text-white min-h-[100px]">
                {audit.internal_comments || '—'}
              </div>
            ) : (
              <textarea
                value={audit.internal_comments || ''}
                onChange={async (e) => {
                  try {
                    await fetch(`/api/clients/${clientId}/loan-audits/${auditId}`, {
                      method: 'PUT',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ internalComments: e.target.value }),
                    })
                  } catch (error) {
                    console.error('Error saving internal comments:', error)
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                rows={6}
                placeholder="Internal-only notes..."
              />
            )}
          </div>

          {/* Activity Log */}
          <LoanAuditActivityLog clientId={clientId} auditId={auditId} />
        </div>
      </div>

      {/* Finding Editor Modal */}
      {showFindingEditor && (
        <FindingEditorModal
          finding={selectedFinding}
          checklistItems={checklistItems}
          onSave={handleSaveFinding}
          onClose={() => {
            setShowFindingEditor(false)
            setSelectedFinding(null)
          }}
        />
      )}
    </div>
  )
}

// Finding Editor Modal Component
function FindingEditorModal({
  finding,
  checklistItems,
  onSave,
  onClose,
}: {
  finding: Finding | null
  checklistItems: ChecklistItem[]
  onSave: (finding: Finding) => void
  onClose: () => void
}) {
  const [formData, setFormData] = useState<Finding>(finding || {
    id: '',
    related_checkpoint_ids: [],
    issue_summary: '',
    explanation: '',
    recommendation: '',
    severity: 'MODERATE',
    internal_notes: '',
    evidence_files: [],
    regulatory_citation: '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {finding?.id ? 'Edit' : 'New'} Finding
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Related Checkpoints
              </label>
              <select
                multiple
                value={formData.related_checkpoint_ids}
                onChange={(e) => {
                  const selected = Array.from(e.target.selectedOptions, option => option.value)
                  setFormData({ ...formData, related_checkpoint_ids: selected })
                }}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                size={5}
              >
                {checklistItems.map(item => (
                  <option key={item.checkpoint_id} value={item.checkpoint_id}>
                    {item.checkpoint_id}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Issue Summary *
              </label>
              <input
                type="text"
                value={formData.issue_summary}
                onChange={(e) => setFormData({ ...formData, issue_summary: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Explanation
              </label>
              <textarea
                value={formData.explanation || ''}
                onChange={(e) => setFormData({ ...formData, explanation: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                rows={3}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Recommendation *
              </label>
              <textarea
                value={formData.recommendation}
                onChange={(e) => setFormData({ ...formData, recommendation: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                rows={3}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Severity
              </label>
              <select
                value={formData.severity}
                onChange={(e) => setFormData({ ...formData, severity: e.target.value as any })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="LOW">Low</option>
                <option value="MODERATE">Moderate</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Regulatory Citation
              </label>
              <input
                type="text"
                value={formData.regulatory_citation || ''}
                onChange={(e) => setFormData({ ...formData, regulatory_citation: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="e.g., 12 CFR 1026.19(e)"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Internal Notes
              </label>
              <textarea
                value={formData.internal_notes || ''}
                onChange={(e) => setFormData({ ...formData, internal_notes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                rows={2}
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg"
              >
                Save Finding
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

