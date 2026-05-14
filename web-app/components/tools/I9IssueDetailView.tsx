'use client'

import React, { useState, useEffect } from 'react'
import { ArrowLeft, Save, CheckCircle, X, Plus, AlertCircle, FileText, Upload } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface I9IssueDetailViewProps {
  auditId: string
  issueId: string
  clientId: string
  onClose?: () => void
}

interface Issue {
  id: string
  item_id: string
  category: string
  severity: string
  issue_code: string
  section: string
  title: string
  description: string
  resolved: boolean
  resolved_at: string | null
  correction_id: string | null
  item: {
    id: string
    employee_name: string
    hire_date: string
  }
  correction: {
    id: string
    correction_type: string
    correction_date: string
    description: string
    document_url: string | null
    approved: boolean
    corrected_by_user: {
      first_name: string | null
      last_name: string | null
    } | null
    approved_by_user: {
      first_name: string | null
      last_name: string | null
    } | null
  } | null
}

export default function I9IssueDetailView({ auditId, issueId, clientId, onClose }: I9IssueDetailViewProps) {
  const router = useRouter()
  const [issue, setIssue] = useState<Issue | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showCorrectionModal, setShowCorrectionModal] = useState(false)
  const [availableUsers, setAvailableUsers] = useState<Array<{ id: string; first_name: string | null; last_name: string | null; email: string }>>([])

  const [correctionForm, setCorrectionForm] = useState({
    correctionType: 'LINE_CORRECTION',
    correctionDate: new Date().toISOString().split('T')[0],
    correctedByUserId: '',
    description: '',
    documentUrl: '',
  })

  useEffect(() => {
    loadIssue()
    loadUsers()
  }, [issueId])

  const loadIssue = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/i9-audits/${auditId}/issues/${issueId}`)
      if (response.ok) {
        const data = await response.json()
        setIssue(data.issue)
      }
    } catch (error) {
      console.error('Error loading issue:', error)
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

  const handleCreateCorrection = async () => {
    if (!correctionForm.description || !correctionForm.correctionDate) {
      alert('Please fill in all required fields')
      return
    }

    try {
      const response = await fetch(`/api/i9-audits/${auditId}/issues/${issueId}/corrections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          correctionType: correctionForm.correctionType,
          correctionDate: correctionForm.correctionDate,
          correctedByUserId: correctionForm.correctedByUserId || null,
          description: correctionForm.description,
          documentUrl: correctionForm.documentUrl || null,
        }),
      })

      if (response.ok) {
        setShowCorrectionModal(false)
        setCorrectionForm({
          correctionType: 'LINE_CORRECTION',
          correctionDate: new Date().toISOString().split('T')[0],
          correctedByUserId: '',
          description: '',
          documentUrl: '',
        })
        alert('Correction created successfully')
        loadIssue()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to create correction')
      }
    } catch (error) {
      console.error('Error creating correction:', error)
      alert('Failed to create correction')
    }
  }

  const handleApproveCorrection = async () => {
    if (!issue?.correction) return

    try {
      const response = await fetch(`/api/i9-audits/${auditId}/issues/${issueId}/corrections/${issue.correction.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          approved: true,
          approvedByUserId: availableUsers[0]?.id, // Should come from auth context
        }),
      })

      if (response.ok) {
        alert('Correction approved successfully')
        loadIssue()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to approve correction')
      }
    } catch (error) {
      console.error('Error approving correction:', error)
      alert('Failed to approve correction')
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#3b82f6] mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading issue...</p>
        </div>
      </div>
    )
  }

  if (!issue) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400">Issue not found</p>
        </div>
      </div>
    )
  }

  const severityColors = {
    CRITICAL: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
    HIGH: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
    MEDIUM: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
    LOW: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  }

  return (
    <div className="max-w-4xl mx-auto p-8">
      <div className="mb-6">
        <button
          onClick={() => onClose ? onClose() : router.push(`/clients/${clientId}/i9-audits/${auditId}`)}
          className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Issue Detail</h2>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 space-y-6">
        {/* Issue Info */}
        <div>
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">{issue.title}</h3>
              <div className="flex items-center gap-2 mt-2">
                <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${severityColors[issue.severity as keyof typeof severityColors]}`}>
                  {issue.severity}
                </span>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {issue.category} • {issue.section.replace('SECTION', 'Section ')}
                </span>
              </div>
            </div>
            {issue.resolved ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                <CheckCircle className="w-4 h-4" />
                Resolved
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
                <AlertCircle className="w-4 h-4" />
                Open
              </span>
            )}
          </div>

          <div className="mb-4">
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Employee</div>
            <div className="font-medium text-gray-900 dark:text-white">{issue.item.employee_name}</div>
          </div>

          <div className="mb-4">
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Description</div>
            <div className="text-gray-900 dark:text-white whitespace-pre-wrap">{issue.description}</div>
          </div>

          <div className="mb-4">
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Issue Code</div>
            <div className="font-mono text-sm text-gray-900 dark:text-white">{issue.issue_code}</div>
          </div>
        </div>

        {/* Correction Section */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Correction</h4>
            {!issue.correction && !issue.resolved && (
              <button
                onClick={() => setShowCorrectionModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg"
              >
                <Plus className="w-4 h-4" />
                Add Correction
              </button>
            )}
          </div>

          {issue.correction ? (
            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 space-y-3">
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Correction Type</div>
                <div className="font-medium text-gray-900 dark:text-white">
                  {issue.correction.correction_type.replace(/_/g, ' ')}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Correction Date</div>
                <div className="text-gray-900 dark:text-white">
                  {new Date(issue.correction.correction_date).toLocaleDateString()}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Description</div>
                <div className="text-gray-900 dark:text-white whitespace-pre-wrap">
                  {issue.correction.description}
                </div>
              </div>
              {issue.correction.document_url && (
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Correction Document</div>
                  <a
                    href={issue.correction.document_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#3b82f6] hover:underline"
                  >
                    View Document
                  </a>
                </div>
              )}
              {issue.correction.corrected_by_user && (
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Corrected By</div>
                  <div className="text-gray-900 dark:text-white">
                    {issue.correction.corrected_by_user.first_name} {issue.correction.corrected_by_user.last_name}
                  </div>
                </div>
              )}
              <div className="flex items-center gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                {issue.correction.approved ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                    <CheckCircle className="w-4 h-4" />
                    Approved
                    {issue.correction.approved_by_user && (
                      <span className="ml-1">
                        by {issue.correction.approved_by_user.first_name} {issue.correction.approved_by_user.last_name}
                      </span>
                    )}
                  </span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                      Pending Approval
                    </span>
                    <button
                      onClick={handleApproveCorrection}
                      className="ml-auto inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Approve Correction
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
              No correction has been created for this issue yet.
            </div>
          )}
        </div>
      </div>

      {/* Correction Modal */}
      {showCorrectionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Add Correction</h4>
              <button
                onClick={() => setShowCorrectionModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Correction Type <span className="text-red-500">*</span>
                </label>
                <select
                  value={correctionForm.correctionType}
                  onChange={(e) => setCorrectionForm({ ...correctionForm, correctionType: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="NEW_I9">New I-9</option>
                  <option value="LINE_CORRECTION">Line Correction</option>
                  <option value="SUPPLEMENT_A">Supplement A</option>
                  <option value="MEMORANDUM_OF_RECORD">Memorandum of Record</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Correction Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={correctionForm.correctionDate}
                  onChange={(e) => setCorrectionForm({ ...correctionForm, correctionDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Corrected By
                </label>
                <select
                  value={correctionForm.correctedByUserId}
                  onChange={(e) => setCorrectionForm({ ...correctionForm, correctedByUserId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Select user...</option>
                  {availableUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.first_name} {user.last_name} ({user.email})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={correctionForm.description}
                  onChange={(e) => setCorrectionForm({ ...correctionForm, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Describe the correction made..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Correction Document URL
                </label>
                <input
                  type="text"
                  value={correctionForm.documentUrl}
                  onChange={(e) => setCorrectionForm({ ...correctionForm, documentUrl: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="URL to corrected I-9 or correction memo"
                />
              </div>
              <div className="flex gap-2 pt-4">
                <button
                  onClick={handleCreateCorrection}
                  className="flex-1 px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg"
                >
                  Create Correction
                </button>
                <button
                  onClick={() => setShowCorrectionModal(false)}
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



