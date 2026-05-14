'use client'

import React, { useState, useEffect } from 'react'
import { ArrowLeft, Save, AlertCircle, CheckCircle, X, Plus, FileText, Upload } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface I9ReviewPageProps {
  auditId: string
  itemId: string
  clientId: string
}

interface ReviewData {
  employee_name: string
  employee_ssn_last4: string | null
  hire_date: string
  termination_date: string | null
  i9_document_url: string | null
  i9_location: string | null
  section1_completed_date: string | null
  section1_completed_by: string | null
  section1_timeliness: 'ON_TIME' | 'LATE' | 'NOT_COMPLETED' | null
  section2_completed_date: string | null
  section2_completed_by_user_id: string | null
  section2_timeliness: 'ON_TIME' | 'LATE' | 'NOT_COMPLETED' | null
  section2_remote_verification: boolean
  section2_remote_procedures_notes: string | null
  section3_required: boolean
  section3_completed_date: string | null
  section3_reason: 'REHIRE' | 'REVERIFICATION' | 'NAME_CHANGE' | null
  review_status: 'NOT_STARTED' | 'IN_REVIEW' | 'CLEAN' | 'ISSUES_FOUND' | 'CORRECTED'
}

interface ChecklistItem {
  id: string
  section: 'SECTION1' | 'SECTION2' | 'SECTION3' | 'RETENTION'
  check: string
  compliant: boolean | null
  notes: string
}

interface IssueForm {
  category: string
  severity: string
  issueCode: string
  section: string
  title: string
  description: string
}

export default function I9ReviewPage({ auditId, itemId, clientId }: I9ReviewPageProps) {
  const router = useRouter()
  const [reviewData, setReviewData] = useState<ReviewData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [showIssueModal, setShowIssueModal] = useState(false)
  const [currentSection, setCurrentSection] = useState<'SECTION1' | 'SECTION2' | 'SECTION3' | 'RETENTION' | null>(null)
  const [availableUsers, setAvailableUsers] = useState<Array<{ id: string; first_name: string | null; last_name: string | null; email: string }>>([])
  
  const [issueForm, setIssueForm] = useState<IssueForm>({
    category: 'TECHNICAL',
    severity: 'MEDIUM',
    issueCode: '',
    section: 'SECTION1',
    title: '',
    description: '',
  })

  const [checklist, setChecklist] = useState<ChecklistItem[]>([])
  const [issues, setIssues] = useState<any[]>([])

  useEffect(() => {
    loadReviewData()
    loadUsers()
    loadIssues()
  }, [itemId])

  const loadReviewData = async () => {
    try {
      setIsLoading(true)
      const [itemResponse, reviewResponse] = await Promise.all([
        fetch(`/api/i9-audits/${auditId}/items/${itemId}`),
        fetch(`/api/i9-audits/${auditId}/items/${itemId}/review`),
      ])

      if (itemResponse.ok && reviewResponse.ok) {
        const itemData = await itemResponse.json()
        const reviewDataRes = await reviewResponse.json()
        
        const item = itemData.item
        setReviewData({
          employee_name: item.employee_name,
          employee_ssn_last4: item.employee_ssn_last4,
          hire_date: item.hire_date,
          termination_date: item.termination_date,
          i9_document_url: item.i9_document_url,
          i9_location: item.i9_location,
          section1_completed_date: item.section1_completed_date,
          section1_completed_by: item.section1_completed_by,
          section1_timeliness: item.section1_timeliness,
          section2_completed_date: item.section2_completed_date,
          section2_completed_by_user_id: item.section2_completed_by_user_id,
          section2_timeliness: item.section2_timeliness,
          section2_remote_verification: item.section2_remote_verification,
          section2_remote_procedures_notes: item.section2_remote_procedures_notes,
          section3_required: item.section3_required,
          section3_completed_date: item.section3_completed_date,
          section3_reason: item.section3_reason,
          review_status: item.review_status,
        })

        // Initialize checklist based on item data
        initializeChecklist(item)
      }
    } catch (error) {
      console.error('Error loading review data:', error)
    } finally {
      setIsLoading(false)
    }
  }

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

  const loadIssues = async () => {
    try {
      const response = await fetch(`/api/i9-audits/${auditId}/issues`)
      if (response.ok) {
        const data = await response.json()
        const itemIssues = data.issues.filter((issue: any) => issue.item_id === itemId)
        setIssues(itemIssues)
      }
    } catch (error) {
      console.error('Error loading issues:', error)
    }
  }

  const initializeChecklist = (item: any) => {
    const checks: ChecklistItem[] = [
      // Section 1
      { id: 's1_name', section: 'SECTION1', check: 'Employee name matches supporting documents', compliant: null, notes: '' },
      { id: 's1_ssn', section: 'SECTION1', check: 'Social Security Number format correct (XXX-XX-XXXX)', compliant: null, notes: '' },
      { id: 's1_address', section: 'SECTION1', check: 'Address is complete (street, city, state, ZIP)', compliant: null, notes: '' },
      { id: 's1_dob', section: 'SECTION1', check: 'Date of birth provided', compliant: null, notes: '' },
      { id: 's1_citizenship', section: 'SECTION1', check: 'Citizenship/immigration status selected', compliant: null, notes: '' },
      { id: 's1_signature', section: 'SECTION1', check: 'Employee signature present', compliant: null, notes: '' },
      { id: 's1_date', section: 'SECTION1', check: 'Signature date is on or before first day of work', compliant: null, notes: '' },
      // Section 2
      { id: 's2_documents', section: 'SECTION2', check: 'List A OR (List B + List C) documents provided', compliant: null, notes: '' },
      { id: 's2_titles', section: 'SECTION2', check: 'Document title(s) entered correctly', compliant: null, notes: '' },
      { id: 's2_authority', section: 'SECTION2', check: 'Issuing authority entered', compliant: null, notes: '' },
      { id: 's2_numbers', section: 'SECTION2', check: 'Document numbers entered', compliant: null, notes: '' },
      { id: 's2_expiration', section: 'SECTION2', check: 'Expiration dates entered (if applicable)', compliant: null, notes: '' },
      { id: 's2_firstday', section: 'SECTION2', check: 'Employee first day of employment entered', compliant: null, notes: '' },
      { id: 's2_timeliness', section: 'SECTION2', check: 'Section 2 completed within 3 business days', compliant: null, notes: '' },
      { id: 's2_employer_sig', section: 'SECTION2', check: 'Employer signature present', compliant: null, notes: '' },
      { id: 's2_employer_info', section: 'SECTION2', check: 'Employer title/name/address entered', compliant: null, notes: '' },
      // Section 3
      { id: 's3_completed', section: 'SECTION3', check: 'Section 3 completed if required (rehire/reverification/name change)', compliant: null, notes: '' },
      { id: 's3_reason', section: 'SECTION3', check: 'Correct reverification reason selected', compliant: null, notes: '' },
      { id: 's3_docs', section: 'SECTION3', check: 'New document information entered (if reverification)', compliant: null, notes: '' },
      // Retention
      { id: 'ret_storage', section: 'RETENTION', check: 'I-9 stored separately from personnel file', compliant: null, notes: '' },
      { id: 'ret_period', section: 'RETENTION', check: 'Retention period calculated correctly', compliant: null, notes: '' },
      { id: 'ret_location', section: 'RETENTION', check: 'Storage location documented', compliant: null, notes: '' },
    ]

    setChecklist(checks)
  }

  const handleChecklistChange = (id: string, compliant: boolean | null) => {
    setChecklist(checklist.map(item => 
      item.id === id ? { ...item, compliant } : item
    ))
  }

  const handleSaveReview = async () => {
    try {
      setIsSaving(true)

      // Determine review status based on checklist
      const hasIssues = checklist.some(item => item.compliant === false)
      const allCompliant = checklist.every(item => item.compliant === true)
      const someChecked = checklist.some(item => item.compliant !== null)

      let reviewStatus = reviewData?.review_status || 'NOT_STARTED'
      if (someChecked && !hasIssues && allCompliant) {
        reviewStatus = 'CLEAN'
      } else if (hasIssues) {
        reviewStatus = 'ISSUES_FOUND'
      } else if (someChecked) {
        reviewStatus = 'IN_REVIEW'
      }

      const response = await fetch(`/api/i9-audits/${auditId}/items/${itemId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section1CompletedDate: reviewData?.section1_completed_date,
          section1CompletedBy: reviewData?.section1_completed_by,
          section1Timeliness: reviewData?.section1_timeliness,
          section2CompletedDate: reviewData?.section2_completed_date,
          section2CompletedByUserId: reviewData?.section2_completed_by_user_id,
          section2Timeliness: reviewData?.section2_timeliness,
          section2RemoteVerification: reviewData?.section2_remote_verification,
          section2RemoteProceduresNotes: reviewData?.section2_remote_procedures_notes,
          section3Required: reviewData?.section3_required,
          section3CompletedDate: reviewData?.section3_completed_date,
          section3Reason: reviewData?.section3_reason,
          reviewStatus,
          reviewStartedAt: reviewData?.review_status === 'NOT_STARTED' ? new Date().toISOString() : null,
          reviewCompletedAt: (reviewStatus === 'CLEAN' || reviewStatus === 'ISSUES_FOUND') ? new Date().toISOString() : null,
        }),
      })

      if (response.ok) {
        alert('Review saved successfully')
        router.push(`/clients/${clientId}/i9-audits/${auditId}`)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to save review')
      }
    } catch (error) {
      console.error('Error saving review:', error)
      alert('Failed to save review')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCreateIssue = async () => {
    if (!issueForm.title || !issueForm.description || !issueForm.issueCode) {
      alert('Please fill in all required fields')
      return
    }

    try {
      const response = await fetch(`/api/i9-audits/${auditId}/issues`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId,
          category: issueForm.category,
          severity: issueForm.severity,
          issueCode: issueForm.issueCode,
          section: issueForm.section,
          title: issueForm.title,
          description: issueForm.description,
        }),
      })

      if (response.ok) {
        setShowIssueModal(false)
        setIssueForm({
          category: 'TECHNICAL',
          severity: 'MEDIUM',
          issueCode: '',
          section: currentSection || 'SECTION1',
          title: '',
          description: '',
        })
        alert('Issue created successfully')
        loadReviewData()
        loadIssues()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to create issue')
      }
    } catch (error) {
      console.error('Error creating issue:', error)
      alert('Failed to create issue')
    }
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString()
  }

  const issueCodes = {
    SECTION1: [
      { code: 'MISSING_SIGNATURE_SECTION1', label: 'Missing Signature' },
      { code: 'INVALID_SSN_FORMAT', label: 'Invalid SSN Format' },
      { code: 'INCOMPLETE_ADDRESS', label: 'Incomplete Address' },
      { code: 'MISSING_EMPLOYEE_SIGNATURE_DATE', label: 'Missing Signature Date' },
      { code: 'LATE_SECTION1_COMPLETION', label: 'Late Completion' },
    ],
    SECTION2: [
      { code: 'MISSING_SIGNATURE_SECTION2', label: 'Missing Signature' },
      { code: 'LATE_SECTION2_COMPLETION', label: 'Late Completion' },
      { code: 'INVALID_DOCUMENT_COMBINATION', label: 'Invalid Document Combination' },
      { code: 'EXPIRED_DOCUMENT_ACCEPTED', label: 'Expired Document Accepted' },
      { code: 'REMOTE_VERIFICATION_NOT_DOCUMENTED', label: 'Remote Verification Not Documented' },
    ],
    SECTION3: [
      { code: 'MISSING_REVERIFICATION', label: 'Missing Reverification' },
      { code: 'INCOMPLETE_SECTION3', label: 'Incomplete Section 3' },
    ],
    RETENTION: [
      { code: 'RETENTION_PERIOD_VIOLATION', label: 'Retention Period Violation' },
      { code: 'STORAGE_LOCATION_NOT_DOCUMENTED', label: 'Storage Location Not Documented' },
    ],
  }

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#035F9E] mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading review...</p>
        </div>
      </div>
    )
  }

  if (!reviewData) {
    return (
      <div className="max-w-7xl mx-auto p-8">
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400">I-9 item not found</p>
        </div>
      </div>
    )
  }

  const section1Checks = checklist.filter(c => c.section === 'SECTION1')
  const section2Checks = checklist.filter(c => c.section === 'SECTION2')
  const section3Checks = checklist.filter(c => c.section === 'SECTION3')
  const retentionChecks = checklist.filter(c => c.section === 'RETENTION')

  return (
    <div className="max-w-7xl mx-auto p-8">
      <div className="mb-6">
        <button
          onClick={() => router.push(`/clients/${clientId}/i9-audits/${auditId}`)}
          className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Audit Items
        </button>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">I-9 Review</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Employee Info */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 sticky top-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Employee Information</h3>
            <div className="space-y-3 text-sm">
              <div>
                <span className="text-gray-600 dark:text-gray-400">Name:</span>
                <div className="font-medium text-gray-900 dark:text-white">{reviewData.employee_name}</div>
              </div>
              {reviewData.employee_ssn_last4 && (
                <div>
                  <span className="text-gray-600 dark:text-gray-400">SSN Last 4:</span>
                  <div className="font-medium text-gray-900 dark:text-white">••••{reviewData.employee_ssn_last4}</div>
                </div>
              )}
              <div>
                <span className="text-gray-600 dark:text-gray-400">Hire Date:</span>
                <div className="font-medium text-gray-900 dark:text-white">{formatDate(reviewData.hire_date)}</div>
              </div>
              {reviewData.termination_date && (
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Termination Date:</span>
                  <div className="font-medium text-gray-900 dark:text-white">{formatDate(reviewData.termination_date)}</div>
                </div>
              )}
              {reviewData.i9_location && (
                <div>
                  <span className="text-gray-600 dark:text-gray-400">I-9 Location:</span>
                  <div className="font-medium text-gray-900 dark:text-white">{reviewData.i9_location}</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Center Column - I-9 Document Viewer */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">I-9 Form</h3>
            {reviewData.i9_document_url ? (
              <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-4 bg-gray-50 dark:bg-gray-900/50 min-h-[400px]">
                <iframe
                  src={reviewData.i9_document_url}
                  className="w-full h-[600px] rounded"
                  title="I-9 Form"
                />
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-12 text-center">
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-400 mb-4">No I-9 document uploaded</p>
                <button className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg">
                  Upload I-9 Form
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Checklist */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Review Checklist</h3>
              <button
                onClick={() => {
                  setCurrentSection('SECTION1')
                  setIssueForm({ ...issueForm, section: 'SECTION1' })
                  setShowIssueModal(true)
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg"
              >
                <AlertCircle className="w-4 h-4" />
                Log Issue
              </button>
            </div>

            {/* Existing Issues */}
            {issues.length > 0 && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <h4 className="text-sm font-semibold text-red-900 dark:text-red-200 mb-2">
                  Issues Found ({issues.length})
                </h4>
                <div className="space-y-2">
                  {issues.map((issue) => (
                    <div key={issue.id} className="text-xs text-red-800 dark:text-red-300">
                      <div className="font-medium">{issue.title}</div>
                      <div className="text-red-600 dark:text-red-400">
                        {issue.severity} • {issue.category} • {issue.section}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-6 max-h-[700px] overflow-y-auto">
              {/* Section 1 */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Section 1 - Employee Information</h4>
                <div className="space-y-2">
                  {section1Checks.map((item) => (
                    <div key={item.id} className="flex items-start gap-2 p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <select
                        value={item.compliant === null ? '' : item.compliant ? 'true' : 'false'}
                        onChange={(e) => handleChecklistChange(item.id, e.target.value === '' ? null : e.target.value === 'true')}
                        className="flex-shrink-0 px-2 py-1 text-xs border rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        onClick={() => setCurrentSection('SECTION1')}
                      >
                        <option value="">-</option>
                        <option value="true">✓</option>
                        <option value="false">✗</option>
                      </select>
                      <label className="flex-1 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                        {item.check}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 2 */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Section 2 - Employer Review</h4>
                <div className="space-y-2">
                  {section2Checks.map((item) => (
                    <div key={item.id} className="flex items-start gap-2 p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <select
                        value={item.compliant === null ? '' : item.compliant ? 'true' : 'false'}
                        onChange={(e) => handleChecklistChange(item.id, e.target.value === '' ? null : e.target.value === 'true')}
                        className="flex-shrink-0 px-2 py-1 text-xs border rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        onClick={() => setCurrentSection('SECTION2')}
                      >
                        <option value="">-</option>
                        <option value="true">✓</option>
                        <option value="false">✗</option>
                      </select>
                      <label className="flex-1 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                        {item.check}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 3 */}
              {reviewData.section3_required && (
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Section 3 - Reverification/Rehire</h4>
                  <div className="space-y-2">
                    {section3Checks.map((item) => (
                      <div key={item.id} className="flex items-start gap-2 p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700/50">
                        <select
                          value={item.compliant === null ? '' : item.compliant ? 'true' : 'false'}
                          onChange={(e) => handleChecklistChange(item.id, e.target.value === '' ? null : e.target.value === 'true')}
                          className="flex-shrink-0 px-2 py-1 text-xs border rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                          onClick={() => setCurrentSection('SECTION3')}
                        >
                          <option value="">-</option>
                          <option value="true">✓</option>
                          <option value="false">✗</option>
                        </select>
                        <label className="flex-1 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                          {item.check}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Retention */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Retention & Storage</h4>
                <div className="space-y-2">
                  {retentionChecks.map((item) => (
                    <div key={item.id} className="flex items-start gap-2 p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <select
                        value={item.compliant === null ? '' : item.compliant ? 'true' : 'false'}
                        onChange={(e) => handleChecklistChange(item.id, e.target.value === '' ? null : e.target.value === 'true')}
                        className="flex-shrink-0 px-2 py-1 text-xs border rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        onClick={() => setCurrentSection('RETENTION')}
                      >
                        <option value="">-</option>
                        <option value="true">✓</option>
                        <option value="false">✗</option>
                      </select>
                      <label className="flex-1 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                        {item.check}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={handleSaveReview}
                disabled={isSaving}
                className="w-full px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
              >
                <Save className="w-4 h-4 inline mr-2" />
                {isSaving ? 'Saving...' : 'Save Review'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Issue Modal */}
      {showIssueModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Log Issue</h4>
              <button
                onClick={() => setShowIssueModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Section
                  </label>
                  <select
                    value={issueForm.section}
                    onChange={(e) => setIssueForm({ ...issueForm, section: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="SECTION1">Section 1</option>
                    <option value="SECTION2">Section 2</option>
                    <option value="SECTION3">Section 3</option>
                    <option value="RETENTION">Retention</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Issue Code
                  </label>
                  <select
                    value={issueForm.issueCode}
                    onChange={(e) => setIssueForm({ ...issueForm, issueCode: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="">Select issue code...</option>
                    {issueCodes[issueForm.section as keyof typeof issueCodes]?.map((code) => (
                      <option key={code.code} value={code.code}>
                        {code.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Category
                  </label>
                  <select
                    value={issueForm.category}
                    onChange={(e) => setIssueForm({ ...issueForm, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="TECHNICAL">Technical</option>
                    <option value="SUBSTANTIVE">Substantive</option>
                    <option value="TIMELINESS">Timeliness</option>
                    <option value="DOCUMENTATION">Documentation</option>
                    <option value="RETENTION">Retention</option>
                    <option value="REVERIFICATION">Reverification</option>
                    <option value="EVERIFY">E-Verify</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Severity
                  </label>
                  <select
                    value={issueForm.severity}
                    onChange={(e) => setIssueForm({ ...issueForm, severity: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="CRITICAL">Critical</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={issueForm.title}
                  onChange={(e) => setIssueForm({ ...issueForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., Missing Employee Signature"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={issueForm.description}
                  onChange={(e) => setIssueForm({ ...issueForm, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Describe the issue in detail..."
                />
              </div>
              <div className="flex gap-2 pt-4">
                <button
                  onClick={handleCreateIssue}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg"
                >
                  Create Issue
                </button>
                <button
                  onClick={() => setShowIssueModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

