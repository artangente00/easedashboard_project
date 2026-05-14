'use client'

import React, { useState, useEffect } from 'react'
import { X, ExternalLink, Upload, Calendar } from 'lucide-react'

interface FindingDetailDrawerProps {
  isOpen: boolean
  onClose: () => void
  clientId: string
  findingId: string
  isInternalUser?: boolean
  onUpdate?: () => void
}

export default function FindingDetailDrawer({ isOpen, onClose, clientId, findingId, isInternalUser = false, onUpdate }: FindingDetailDrawerProps) {
  const [finding, setFinding] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)
  const [formData, setFormData] = useState({
    status: '',
    remediationDueDate: '',
    remediationNotes: '',
  })

  useEffect(() => {
    if (isOpen && findingId) {
      loadFinding()
    }
  }, [isOpen, findingId])

  const loadFinding = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/clients/${clientId}/audit-hound/findings/${findingId}`)
      if (!response.ok) throw new Error('Failed to load finding')
      const data = await response.json()
      setFinding(data.finding)
      setFormData({
        status: data.finding.status,
        remediationDueDate: data.finding.remediation_due_date ? (new Date(data.finding.remediation_due_date).toISOString().split('T')[0] ?? '') : '',
        remediationNotes: data.finding.remediation_notes || '',
      })
    } catch (err: any) {
      console.error('Error loading finding:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdate = async () => {
    if (!isInternalUser) return

    setIsUpdating(true)
    try {
      const userId = 'current-user-id' // TODO: Get from auth context

      const response = await fetch(`/api/clients/${clientId}/audit-hound/findings/${findingId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: formData.status,
          remediationDueDate: formData.remediationDueDate || null,
          remediationNotes: formData.remediationNotes || null,
          performedByUserId: userId,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to update finding')
      }

      if (onUpdate) onUpdate()
      loadFinding()
    } catch (err: any) {
      console.error('Error updating finding:', err)
      alert(err.message || 'Failed to update finding')
    } finally {
      setIsUpdating(false)
    }
  }

  if (!isOpen) return null

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      case 'high':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400'
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
      case 'low':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'remediated':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'in_progress':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
      case 'awaiting_validation':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400'
      case 'waived':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
      default:
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-gray-500 bg-opacity-75 dark:bg-gray-900 dark:bg-opacity-75" onClick={onClose} />
      
      <div className="fixed inset-y-0 right-0 pl-10 max-w-full flex">
        <div className="relative w-screen max-w-2xl">
          <div className="h-full flex flex-col bg-white dark:bg-gray-800 shadow-xl">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Finding Details</h2>
                <button
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {isLoading ? (
                <div className="text-center py-12 text-gray-500 dark:text-gray-400">Loading...</div>
              ) : finding ? (
                <div className="space-y-6">
                  {/* Basic Info */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <span className={`px-3 py-1 text-sm font-medium rounded-full capitalize ${getSeverityColor(finding.severity)}`}>
                        {finding.severity}
                      </span>
                      <span className="px-3 py-1 text-sm font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                        {finding.category}
                      </span>
                      <span className={`px-3 py-1 text-sm font-medium rounded-full capitalize ${getStatusColor(finding.status)}`}>
                        {finding.status.replace('_', ' ')}
                      </span>
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                      {finding.type || finding.finding_type || 'Finding'}
                    </h3>
                    <p className="text-gray-700 dark:text-gray-300">{finding.description}</p>
                  </div>

                  {/* Entity & Cycle Info */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Entity</p>
                      <p className="text-sm text-gray-900 dark:text-white mt-1">
                        {finding.entity?.name || '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Cycle</p>
                      <p className="text-sm text-gray-900 dark:text-white mt-1">
                        {finding.cycle?.label || '—'}
                      </p>
                    </div>
                    {finding.platform && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Platform</p>
                        <p className="text-sm text-gray-900 dark:text-white mt-1 capitalize">
                          {finding.platform}
                        </p>
                      </div>
                    )}
                    {finding.content_url && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Content URL</p>
                        <a
                          href={finding.content_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 mt-1"
                        >
                          View <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Evidence */}
                  {finding.evidence_urls && Array.isArray(finding.evidence_urls) && finding.evidence_urls.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Evidence URLs</p>
                      <div className="space-y-1">
                        {finding.evidence_urls.map((url: string, idx: number) => (
                          <a
                            key={idx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-sm text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            {url}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Remediation Section */}
                  {isInternalUser && (
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                      <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Remediation</h4>
                      
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Status
                          </label>
                          <select
                            value={formData.status}
                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                          >
                            <option value="open">Open</option>
                            <option value="in_progress">In Progress</option>
                            <option value="awaiting_validation">Awaiting Validation</option>
                            <option value="remediated">Remediated</option>
                            <option value="waived">Waived</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Remediation Due Date
                          </label>
                          <input
                            type="date"
                            value={formData.remediationDueDate}
                            onChange={(e) => setFormData({ ...formData, remediationDueDate: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Remediation Notes
                          </label>
                          <textarea
                            value={formData.remediationNotes}
                            onChange={(e) => setFormData({ ...formData, remediationNotes: e.target.value })}
                            rows={4}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                            placeholder="Add notes about remediation..."
                          />
                        </div>

                        <button
                          onClick={handleUpdate}
                          disabled={isUpdating}
                          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isUpdating ? 'Updating...' : 'Update Finding'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Read-only remediation info for clients */}
                  {!isInternalUser && (
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                      <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Remediation Status</h4>
                      <div className="space-y-2">
                        {finding.remediation_due_date && (
                          <div>
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Due Date</p>
                            <p className="text-sm text-gray-900 dark:text-white">
                              {new Date(finding.remediation_due_date).toLocaleDateString()}
                            </p>
                          </div>
                        )}
                        {finding.remediation_notes && (
                          <div>
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Notes</p>
                            <p className="text-sm text-gray-900 dark:text-white">{finding.remediation_notes}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500 dark:text-gray-400">Finding not found</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}





