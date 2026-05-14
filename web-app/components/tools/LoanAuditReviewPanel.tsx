'use client'

import React, { useState } from 'react'
import { CheckCircle, XCircle, AlertCircle, Clock } from 'lucide-react'

interface LoanAuditReviewPanelProps {
  clientId: string
  auditId: string
  currentStatus: string
  reviewedBy?: {
    id: string
    first_name: string | null
    last_name: string | null
    email: string
  } | null
  reviewedAt?: string
  reviewNotes?: string
  onReviewComplete?: () => void
}

export default function LoanAuditReviewPanel({
  clientId,
  auditId,
  currentStatus,
  reviewedBy,
  reviewedAt,
  reviewNotes,
  onReviewComplete,
}: LoanAuditReviewPanelProps) {
  const [reviewNotesInput, setReviewNotesInput] = useState(reviewNotes || '')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [action, setAction] = useState<'APPROVE' | 'REQUEST_REVISION' | null>(null)

  // Only show panel if status is READY_FOR_REVIEW or UNDER_REVIEW
  if (currentStatus !== 'READY_FOR_REVIEW' && currentStatus !== 'UNDER_REVIEW') {
    return null
  }

  const handleReview = async (reviewAction: 'APPROVE' | 'REQUEST_REVISION') => {
    if (!reviewAction) return

    setIsSubmitting(true)
    setAction(reviewAction)

    try {
      const response = await fetch(`/api/clients/${clientId}/loan-audits/${auditId}/review`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: reviewAction,
          reviewNotes: reviewNotesInput || null,
        }),
      })

      if (response.ok) {
        // Refresh activity log to show review action
        window.dispatchEvent(new CustomEvent('loan-audit-activity-refresh'))
        onReviewComplete?.()
        // Reset form
        setReviewNotesInput('')
        setAction(null)
      } else {
        const error = await response.json()
        alert(`Failed to ${reviewAction === 'APPROVE' ? 'approve' : 'request revision'}: ${error.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error reviewing audit:', error)
      alert('Failed to submit review')
    } finally {
      setIsSubmitting(false)
      setAction(null)
    }
  }

  const formatReviewerName = () => {
    if (!reviewedBy) return 'N/A'
    if (reviewedBy.first_name || reviewedBy.last_name) {
      return `${reviewedBy.first_name || ''} ${reviewedBy.last_name || ''}`.trim()
    }
    return reviewedBy.email
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <div className="flex items-center gap-2 mb-4">
        <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Admin Review</h3>
      </div>

      {reviewedBy && reviewedAt && (
        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <div className="flex items-center gap-2 text-sm text-blue-800 dark:text-blue-300">
            <Clock className="w-4 h-4" />
            <span>
              Under review by {formatReviewerName()} since {new Date(reviewedAt).toLocaleDateString()}
            </span>
          </div>
          {reviewNotes && (
            <div className="mt-2 text-sm text-blue-700 dark:text-blue-400">
              <strong>Previous notes:</strong> {reviewNotes}
            </div>
          )}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Review Notes
          </label>
          <textarea
            value={reviewNotesInput}
            onChange={(e) => setReviewNotesInput(e.target.value)}
            placeholder="Add notes about your review..."
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleReview('APPROVE')}
            disabled={isSubmitting}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CheckCircle className="w-4 h-4" />
            {isSubmitting && action === 'APPROVE' ? 'Approving...' : 'Approve'}
          </button>

          <button
            onClick={() => handleReview('REQUEST_REVISION')}
            disabled={isSubmitting}
            className="flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <XCircle className="w-4 h-4" />
            {isSubmitting && action === 'REQUEST_REVISION' ? 'Requesting...' : 'Request Revision'}
          </button>
        </div>

        <div className="text-xs text-gray-500 dark:text-gray-400">
          <p>
            <strong>Approve:</strong> Marks the audit as approved and complete.
          </p>
          <p>
            <strong>Request Revision:</strong> Returns the audit to the assignee with your notes for revision.
          </p>
        </div>
      </div>
    </div>
  )
}

