'use client'

import React, { useState, useEffect, useRef } from 'react'
import { X, Save, Upload, FileText, Clock, User, Calendar, AlertTriangle, Download, Trash2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

// US States data
const US_STATES = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'DC', name: 'District of Columbia' },
  { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' },
  { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' },
]

const ACTIVITY_TYPES = [
  'Income Misrepresentation',
  'Occupancy Misrepresentation',
  'Asset Misrepresentation',
  'Employment Misrepresentation',
  'Identity Theft',
  'Fraudulent Documents',
  'Straw Buyer',
  'Loan Flipping',
  'Excessive Fees',
  'Predatory Lending',
  'Money Laundering',
  'Terrorist Financing',
  'Other',
]

interface Document {
  id: string
  file_name: string
  file_url: string
  document_type: string | null
  uploaded_by_id: string
  uploaded_at: string
  signedUrl?: string
  uploaded_by?: {
    id: string
    first_name: string | null
    last_name: string | null
    email: string
  }
}

interface LogEntry {
  id: string
  timestamp: string
  user_id: string
  action_type: string
  details: string | null
  user?: {
    id: string
    first_name: string | null
    last_name: string | null
    email: string
  }
}

interface Report {
  id: string
  client_id: string
  loan_number: string | null
  date_of_suspicious_activity: string
  suspect_names: string | null
  property_state: string | null
  reported_by_id: string | null
  type_of_activity: string[]
  amount_involved: number | null
  narrative_summary: string
  sar_filed: boolean
  sar_required: boolean | null
  date_sar_filed: string | null
  sar_id_number: string | null
  sar_filing_confirmation_number: string | null
  sar_deadline: string
  sar_status: string
  created_by_id: string
  created_at: string
  updated_at: string
  daysToDeadline?: string
  deadlineStatus?: 'normal' | 'warning' | 'overdue' | 'filed'
  filedAfterDeadline?: boolean
  created_by?: {
    id: string
    first_name: string | null
    last_name: string | null
    email: string
  }
  reported_by?: {
    id: string
    full_name: string
    email: string | null
  }
}

interface SuspiciousActivityDetailViewProps {
  clientId: string
  reportId: string | null
  onClose: () => void
  isReadOnly?: boolean
}

export default function SuspiciousActivityDetailView({
  clientId,
  reportId,
  onClose,
  isReadOnly = false,
}: SuspiciousActivityDetailViewProps) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [report, setReport] = useState<Report | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [people, setPeople] = useState<Array<{ id: string; full_name: string }>>([])
  
  // Get user ID - try to find actual UUID from users table, fallback to null
  const [userId, setUserId] = useState<string | null>(null)
  
  // Form state
  const [formData, setFormData] = useState({
    dateOfSuspiciousActivity: '',
    suspectNames: '',
    loanNumber: '',
    propertyState: '',
    reportedById: '',
    typeOfActivity: [] as string[],
    typeOfActivityOther: '',
    amountInvolved: '',
    narrativeSummary: '',
    sarRequired: null as boolean | null,
    sarFiled: false,
    dateSarFiled: '',
    sarIdNumber: '',
    sarFilingConfirmationNumber: '',
  })

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const isNew = !reportId

  // Load user UUID from database
  useEffect(() => {
    const fetchUserUuid = async () => {
      if (user?.username || user?.email) {
        try {
          const response = await fetch(`/api/users?username=${user.username || user.email}`)
          if (response.ok) {
            const users = await response.json()
            if (users.length > 0 && users[0].id) {
              setUserId(users[0].id)
              return
            }
          }
        } catch (error) {
          console.error('Error fetching user UUID:', error)
        }
      }
      // Fallback: try to use user.id if it looks like a UUID
      if (user?.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id)) {
        setUserId(user.id)
      } else {
        // Set to null if no valid user ID found - API will handle this
        setUserId(null)
      }
    }
    fetchUserUuid()
  }, [user])

  // Load data
  useEffect(() => {
    if (reportId) {
      fetchReport()
      fetchDocuments()
      fetchLogs()
    }
    fetchPeople()
  }, [reportId, clientId])

  const fetchReport = async () => {
    if (!reportId) return
    
    try {
      setLoading(true)
      const response = await fetch(`/api/clients/${clientId}/suspicious-activity/${reportId}`)
      if (response.ok) {
        const data = await response.json()
        const reportData = data.report
        
        setReport(reportData)
        
        // Populate form
        setFormData({
          dateOfSuspiciousActivity: reportData.date_of_suspicious_activity
            ? (new Date(reportData.date_of_suspicious_activity).toISOString().split('T')[0] ?? '')
            : '',
          suspectNames: reportData.suspect_names || '',
          loanNumber: reportData.loan_number || '',
          propertyState: reportData.property_state || '',
          reportedById: reportData.reported_by_id || '',
          typeOfActivity: reportData.type_of_activity || [],
          typeOfActivityOther: '',
          amountInvolved: reportData.amount_involved
            ? reportData.amount_involved.toString()
            : '',
          narrativeSummary: reportData.narrative_summary || '',
          sarRequired: reportData.sar_required,
          sarFiled: reportData.sar_filed || false,
          dateSarFiled: reportData.date_sar_filed
            ? (new Date(reportData.date_sar_filed).toISOString().split('T')[0] ?? '')
            : '',
          sarIdNumber: reportData.sar_id_number || '',
          sarFilingConfirmationNumber: reportData.sar_filing_confirmation_number || '',
        })
      }
    } catch (error) {
      console.error('Error fetching report:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchDocuments = async () => {
    if (!reportId) return
    
    try {
      const response = await fetch(`/api/clients/${clientId}/suspicious-activity/${reportId}/documents`)
      if (response.ok) {
        const data = await response.json()
        setDocuments(data.documents || [])
      }
    } catch (error) {
      console.error('Error fetching documents:', error)
    }
  }

  const fetchLogs = async () => {
    if (!reportId) return
    
    try {
      const response = await fetch(`/api/clients/${clientId}/suspicious-activity/${reportId}/logs`)
      if (response.ok) {
        const data = await response.json()
        setLogs(data.logs || [])
      }
    } catch (error) {
      console.error('Error fetching logs:', error)
    }
  }

  const fetchPeople = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}/people`)
      if (response.ok) {
        const data = await response.json()
        setPeople(
          data.map((p: any) => ({
            id: p.id,
            full_name: p.fullName || p.full_name || '',
          }))
        )
      }
    } catch (error) {
      console.error('Error fetching people:', error)
    }
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      
      const payload = {
        ...formData,
        createdById: userId || null, // Use null if no user ID available
        updatedById: userId || null,
      }

      if (isNew) {
        // Create new report
        const response = await fetch(`/api/clients/${clientId}/suspicious-activity`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        
        if (response.ok) {
          const data = await response.json()
          onClose()
        } else {
          const error = await response.json()
          alert(`Error: ${error.error || 'Failed to create report'}`)
        }
      } else {
        // Update existing report
        const response = await fetch(`/api/clients/${clientId}/suspicious-activity/${reportId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        
        if (response.ok) {
          onClose()
        } else {
          const error = await response.json()
          alert(`Error: ${error.error || 'Failed to update report'}`)
        }
      }
    } catch (error) {
      console.error('Error saving report:', error)
      alert('Failed to save report')
    } finally {
      setSaving(false)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !reportId) return

    try {
      setUploading(true)
      
      const formData = new FormData()
      formData.append('file', file)
      if (userId) {
        formData.append('uploadedById', userId)
      }
      
      const response = await fetch(`/api/clients/${clientId}/suspicious-activity/${reportId}/documents`, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        fetchDocuments()
        fetchLogs()
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
      } else {
        const error = await response.json()
        alert(`Error: ${error.error || 'Failed to upload document'}`)
      }
    } catch (error) {
      console.error('Error uploading file:', error)
      alert('Failed to upload document')
    } finally {
      setUploading(false)
    }
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '—'
    return new Date(dateString).toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    })
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getUserName = (user: any) => {
    if (!user) return 'System'
    if (user.first_name || user.last_name) {
      return `${user.first_name || ''} ${user.last_name || ''}`.trim()
    }
    return user.email || 'Unknown'
  }

  if (loading && !isNew) {
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-8">
          <div className="text-center">Loading...</div>
        </div>
      </div>
    )
  }

  const displayTitle = report
    ? `Suspicious Activity - ${report.loan_number || report.suspect_names || 'Report'}`
    : 'New Suspicious Activity Report'

  // Calculate SAR deadline
  let sarDeadline = ''
  if (formData.dateOfSuspiciousActivity) {
    const deadline = new Date(formData.dateOfSuspiciousActivity)
    deadline.setDate(deadline.getDate() + 30)
    sarDeadline = deadline.toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    })
  }

  const getStatusChip = (status: string) => {
    const statusConfig: Record<string, { label: string; color: string }> = {
      OPEN: { label: 'OPEN', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400' },
      SAR_REQUIRED: { label: 'SAR REQUIRED', color: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400' },
      SAR_FILED: { label: 'SAR FILED', color: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' },
      OVERDUE: { label: 'OVERDUE', color: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' },
      NO_SAR_REQUIRED: { label: 'NO SAR REQUIRED', color: 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400' },
      CLOSED: { label: 'CLOSED', color: 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400' },
    }
    
    const config = statusConfig[status] || { label: status, color: 'bg-gray-100 text-gray-800' }
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    )
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 overflow-y-auto">
      <div className="min-h-screen p-8">
        <div className="max-w-6xl mx-auto bg-white dark:bg-gray-800 rounded-lg shadow-xl">
          {/* Header */}
          <div className="border-b border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{displayTitle}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Client: {/* TODO: Get client name */}
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            {report && (
              <div className="flex items-center gap-4">
                {getStatusChip(report.sar_status)}
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  <strong>SAR Deadline:</strong> {formatDate(report.sar_deadline)}
                </div>
                {report.daysToDeadline && (
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      report.deadlineStatus === 'overdue'
                        ? 'bg-red-100 text-red-800'
                        : report.deadlineStatus === 'warning'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-green-100 text-green-800'
                    }`}
                  >
                    {report.daysToDeadline}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="p-6 space-y-6 max-h-[calc(100vh-200px)] overflow-y-auto">
            {/* Section 1: Core Details */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">1. Core Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Date of Suspicious Activity <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.dateOfSuspiciousActivity}
                    onChange={(e) => setFormData({ ...formData, dateOfSuspiciousActivity: e.target.value })}
                    disabled={isReadOnly}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Suspect Name(s)
                  </label>
                  <input
                    type="text"
                    value={formData.suspectNames}
                    onChange={(e) => setFormData({ ...formData, suspectNames: e.target.value })}
                    disabled={isReadOnly}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Loan Number
                  </label>
                  <input
                    type="text"
                    value={formData.loanNumber}
                    onChange={(e) => setFormData({ ...formData, loanNumber: e.target.value })}
                    disabled={isReadOnly}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Property State
                  </label>
                  <select
                    value={formData.propertyState}
                    onChange={(e) => setFormData({ ...formData, propertyState: e.target.value })}
                    disabled={isReadOnly}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                  >
                    <option value="">Select State</option>
                    {US_STATES.map((state) => (
                      <option key={state.code} value={state.code}>
                        {state.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Reported By
                  </label>
                  <select
                    value={formData.reportedById}
                    onChange={(e) => setFormData({ ...formData, reportedById: e.target.value })}
                    disabled={isReadOnly}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                  >
                    <option value="">Select Person</option>
                    {people.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Type of Activity
                  </label>
                  <div className="space-y-2 max-h-32 overflow-y-auto border border-gray-300 dark:border-gray-600 rounded-lg p-2">
                    {ACTIVITY_TYPES.map((type) => (
                      <label key={type} className="flex items-center space-x-2 text-sm">
                        <input
                          type="checkbox"
                          checked={formData.typeOfActivity.includes(type)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({
                                ...formData,
                                typeOfActivity: [...formData.typeOfActivity, type],
                              })
                            } else {
                              setFormData({
                                ...formData,
                                typeOfActivity: formData.typeOfActivity.filter((t) => t !== type),
                              })
                            }
                          }}
                          disabled={isReadOnly}
                          className="rounded border-gray-300 disabled:cursor-not-allowed disabled:opacity-50"
                        />
                        <span className="text-gray-700 dark:text-gray-300">{type}</span>
                      </label>
                    ))}
                  </div>
                  {formData.typeOfActivity.includes('Other') && (
                    <input
                      type="text"
                      placeholder="Specify other activity type"
                      value={formData.typeOfActivityOther}
                      onChange={(e) => setFormData({ ...formData, typeOfActivityOther: e.target.value })}
                      disabled={isReadOnly}
                      className="w-full mt-2 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Amount Involved
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.amountInvolved}
                    onChange={(e) => setFormData({ ...formData, amountInvolved: e.target.value })}
                    disabled={isReadOnly}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Narrative Summary <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.narrativeSummary}
                  onChange={(e) => setFormData({ ...formData, narrativeSummary: e.target.value })}
                  disabled={isReadOnly}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                  required
                />
              </div>
            </div>

            {/* Section 2: SAR Filing */}
            <div className="space-y-4 border-t border-gray-200 dark:border-gray-700 pt-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">2. SAR Filing</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    SAR Required?
                  </label>
                  <select
                    value={formData.sarRequired === null ? '' : formData.sarRequired ? 'true' : 'false'}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        sarRequired: e.target.value === '' ? null : e.target.value === 'true',
                      })
                    }
                    disabled={isReadOnly}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                  >
                    <option value="">Select</option>
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    SAR Filed?
                  </label>
                  <select
                    value={formData.sarFiled ? 'true' : 'false'}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        sarFiled: e.target.value === 'true',
                      })
                    }
                    disabled={isReadOnly}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                  >
                    <option value="false">No</option>
                    <option value="true">Yes</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    SAR Filing Deadline (read-only)
                  </label>
                  <input
                    type="text"
                    value={sarDeadline || '—'}
                    readOnly
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-600 dark:text-gray-400"
                  />
                </div>

                {formData.sarFiled && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Date SAR Filed <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={formData.dateSarFiled}
                        onChange={(e) => setFormData({ ...formData, dateSarFiled: e.target.value })}
                        disabled={isReadOnly}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                        required={formData.sarFiled}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        SAR ID Number
                      </label>
                      <input
                        type="text"
                        value={formData.sarIdNumber}
                        onChange={(e) => setFormData({ ...formData, sarIdNumber: e.target.value })}
                        disabled={isReadOnly}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        SAR Filing Confirmation Number
                      </label>
                      <input
                        type="text"
                        value={formData.sarFilingConfirmationNumber}
                        onChange={(e) =>
                          setFormData({ ...formData, sarFilingConfirmationNumber: e.target.value })
                        }
                        disabled={isReadOnly}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                      />
                    </div>
                  </>
                )}
              </div>

              {report?.filedAfterDeadline && formData.sarFiled && (
                <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg">
                  <AlertTriangle className="w-5 h-5" />
                  <span className="text-sm">
                    SAR filed after 30-day deadline.
                  </span>
                </div>
              )}
            </div>

            {/* Section 3: Documents */}
            {reportId && (
              <div className="space-y-4 border-t border-gray-200 dark:border-gray-700 pt-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">3. Documents</h3>
                  {!isReadOnly && (
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                      >
                        <Upload className="w-4 h-4" />
                        {uploading ? 'Uploading...' : 'Upload Document'}
                      </button>
                    </div>
                  )}
                </div>

                {documents.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No documents uploaded yet.</p>
                    <p className="text-sm mt-1">Drag and drop files here or click Upload Document</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 dark:bg-gray-900">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                            File Name
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                            Type
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                            Uploaded By
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                            Uploaded At
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {documents.map((doc) => (
                          <tr key={doc.id}>
                            <td className="px-4 py-2 text-sm text-gray-900 dark:text-white">
                              {doc.file_name}
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                              {doc.document_type || '—'}
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                              {doc.uploaded_by
                                ? getUserName(doc.uploaded_by)
                                : 'Unknown'}
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                              {formatDate(doc.uploaded_at)}
                            </td>
                            <td className="px-4 py-2 text-sm">
                              {doc.signedUrl && (
                                <a
                                  href={doc.signedUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 dark:text-blue-400 hover:underline"
                                >
                                  View
                                </a>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Section 4: Activity Log */}
            {reportId && logs.length > 0 && (
              <div className="space-y-4 border-t border-gray-200 dark:border-gray-700 pt-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">4. Activity Log</h3>
                <div className="space-y-3">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex gap-4 p-3 bg-gray-50 dark:bg-gray-900 rounded-lg"
                    >
                      <div className="flex-shrink-0 w-2 h-2 bg-blue-500 rounded-full mt-2" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-medium text-gray-900 dark:text-white">
                            {getUserName(log.user)}
                          </span>
                          <span className="text-gray-500 dark:text-gray-400">
                            {formatDateTime(log.timestamp)}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {log.details || log.action_type}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-gray-200 dark:border-gray-700 p-6 flex items-center justify-end gap-4">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              {isReadOnly ? 'Close' : 'Cancel'}
            </button>
            {!isReadOnly && (
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

