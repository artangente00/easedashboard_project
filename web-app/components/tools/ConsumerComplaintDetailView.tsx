'use client'

import React, { useState, useEffect, useRef } from 'react'
import { X, Save, Upload, FileText, Clock, User, Calendar, AlertTriangle, Download, Trash2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useClients } from '@/context/ClientContext'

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

interface Document {
  id: string
  file_name: string
  file_url: string
  document_type: string | null
  uploaded_by_id: string
  uploaded_at: string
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

interface ConsumerComplaint {
  id: string
  client_id: string
  borrower_name: string
  relationship_to_company: string | null
  loan_number: string | null
  channel_received: string | null
  source_type: string | null
  date_received: string
  date_acknowledged: string | null
  date_resolved: string | null
  ack_deadline: string | null
  resolution_deadline: string | null
  product_type: string | null
  channel_type: string | null
  property_state: string | null
  issue_category: string | null
  issue_subcategory: string | null
  regulator: string | null
  cfpb_case_id: string | null
  assigned_to_id: string | null
  priority: string | null
  status: string
  monetary_relief_amount: number | null
  non_monetary_relief_description: string | null
  complaint_description: string | null
  root_cause: string | null
  corrective_action: string | null
  resolution_summary: string | null
  reported_to_management: boolean
  reported_to_board: boolean
  created_by_id: string
  created_at: string
  updated_at: string
  daysOpen?: number
  daysToDeadline?: string
  deadlineStatus?: 'normal' | 'warning' | 'overdue' | 'resolved'
  assigned_to?: {
    id: string
    full_name: string
    email: string | null
  }
  created_by?: {
    id: string
    first_name: string | null
    last_name: string | null
    email: string
  }
}

interface ConsumerComplaintDetailViewProps {
  complaint: ConsumerComplaint | null
  clientId: string
  onClose: () => void
  onNewComplaint?: () => void
  isReadOnly?: boolean
}

export default function ConsumerComplaintDetailView({
  complaint: initialComplaint,
  clientId,
  onClose,
  onNewComplaint,
  isReadOnly = false,
}: ConsumerComplaintDetailViewProps) {
  const { user } = useAuth()
  const { getClient } = useClients()
  const client = getClient(clientId)
  const [loading, setLoading] = useState(!initialComplaint)
  const [saving, setSaving] = useState(false)
  const [complaint, setComplaint] = useState<ConsumerComplaint | null>(initialComplaint)
  const [documents, setDocuments] = useState<Document[]>([])
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [people, setPeople] = useState<Array<{ id: string; full_name: string }>>([])
  
  const [userId, setUserId] = useState<string | null>(null)
  
  // Form state
  const [formData, setFormData] = useState({
    borrowerName: '',
    relationshipToCompany: '',
    loanNumber: '',
    channelReceived: '',
    sourceType: '',
    dateReceived: '',
    dateAcknowledged: '',
    dateResolved: '',
    productType: '',
    channelType: '',
    propertyState: '',
    issueCategory: '',
    issueSubcategory: '',
    regulator: '',
    cfpbCaseId: '',
    assignedToId: '',
    priority: '',
    status: 'Open',
    monetaryReliefAmount: '',
    nonMonetaryReliefDescription: '',
    complaintDescription: '',
    rootCause: '',
    correctiveAction: '',
    resolutionSummary: '',
    reportedToManagement: false,
    reportedToBoard: false,
  })

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [selectedDocumentType, setSelectedDocumentType] = useState('')

  const isNew = !initialComplaint

  // Load user UUID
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

  // Load people for assigned to dropdown
  useEffect(() => {
    const fetchPeople = async () => {
      try {
        const response = await fetch(`/api/clients/${clientId}/people`)
        if (response.ok) {
          const data = await response.json()
          // API returns array directly, transform to match our interface
          setPeople(
            (Array.isArray(data) ? data : data.people || []).map((p: any) => ({
              id: p.id,
              full_name: p.fullName || p.full_name || '',
            }))
          )
        }
      } catch (error) {
        console.error('Error fetching people:', error)
      }
    }
    fetchPeople()
  }, [clientId])

  // Load complaint details if editing
  useEffect(() => {
    if (!isNew && initialComplaint?.id) {
      const fetchComplaint = async () => {
        try {
          setLoading(true)
          const response = await fetch(`/api/clients/${clientId}/consumer-complaints/${initialComplaint.id}`)
          if (response.ok) {
            const data = await response.json()
            setComplaint(data.complaint)
            
            // Populate form
            const c = data.complaint
            setFormData({
              borrowerName: c.borrower_name || '',
              relationshipToCompany: c.relationship_to_company || '',
              loanNumber: c.loan_number || '',
              channelReceived: c.channel_received || '',
              sourceType: c.source_type || '',
              dateReceived: c.date_received ? (new Date(c.date_received).toISOString().split('T')[0] ?? '') : '',
              dateAcknowledged: c.date_acknowledged ? (new Date(c.date_acknowledged).toISOString().split('T')[0] ?? '') : '',
              dateResolved: c.date_resolved ? (new Date(c.date_resolved).toISOString().split('T')[0] ?? '') : '',
              productType: c.product_type || '',
              channelType: c.channel_type || '',
              propertyState: c.property_state || '',
              issueCategory: c.issue_category || '',
              issueSubcategory: c.issue_subcategory || '',
              regulator: c.regulator || '',
              cfpbCaseId: c.cfpb_case_id || '',
              assignedToId: c.assigned_to_id || '',
              priority: c.priority || '',
              status: c.status || 'Open',
              monetaryReliefAmount: c.monetary_relief_amount ? c.monetary_relief_amount.toString() : '',
              nonMonetaryReliefDescription: c.non_monetary_relief_description || '',
              complaintDescription: c.complaint_description || '',
              rootCause: c.root_cause || '',
              correctiveAction: c.corrective_action || '',
              resolutionSummary: c.resolution_summary || '',
              reportedToManagement: c.reported_to_management || false,
              reportedToBoard: c.reported_to_board || false,
            })
            
            // Load documents and logs
            const docsResponse = await fetch(`/api/clients/${clientId}/consumer-complaints/${initialComplaint.id}/documents`)
            if (docsResponse.ok) {
              const docsData = await docsResponse.json()
              setDocuments(docsData.documents || [])
            }
            
            // Logs are included in the complaint response
            setLogs(c.logs || [])
          }
        } catch (error) {
          console.error('Error fetching complaint:', error)
        } finally {
          setLoading(false)
        }
      }
      fetchComplaint()
    } else {
      setLoading(false)
    }
  }, [isNew, initialComplaint?.id, clientId])

  const handleSave = async () => {
    if (!formData.borrowerName || !formData.dateReceived) {
      alert('Borrower Name and Date Received are required.')
      return
    }

    // If no userId found, try to fetch it one more time
    let finalUserId = userId
    if (!finalUserId && (user?.username || user?.email)) {
      try {
        const response = await fetch(`/api/users?username=${user.username || user.email}`)
        if (response.ok) {
          const users = await response.json()
          if (users.length > 0 && users[0].id) {
            finalUserId = users[0].id
          }
        }
      } catch (error) {
        console.error('Error fetching user UUID:', error)
      }
    }

    // Fallback: check if user.id is already a UUID
    if (!finalUserId && user?.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id)) {
      finalUserId = user.id
    }

    // Allow null - API will find a default user if needed
    // if (!finalUserId) {
    //   alert('User ID not found. Please refresh the page and try again.')
    //   return
    // }

    try {
      setSaving(true)
      
      if (isNew) {
        // Create new complaint
        const response = await fetch(`/api/clients/${clientId}/consumer-complaints`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formData,
            createdById: finalUserId || null, // Allow null - API will find default user
          }),
        })
        
        if (response.ok) {
          const data = await response.json()
          onClose()
        } else {
          const error = await response.json()
          alert(error.error || 'Failed to create complaint')
        }
      } else {
        // Update existing complaint
        const response = await fetch(`/api/clients/${clientId}/consumer-complaints/${complaint?.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formData,
            updatedById: finalUserId || null, // Allow null - API will find default user
          }),
        })
        
        if (response.ok) {
          onClose()
        } else {
          const error = await response.json()
          alert(error.error || 'Failed to update complaint')
        }
      }
    } catch (error) {
      console.error('Error saving complaint:', error)
      alert('Failed to save complaint')
    } finally {
      setSaving(false)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !complaint?.id || !userId) return

    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('documentType', selectedDocumentType)
      formData.append('uploadedById', userId)

      const response = await fetch(`/api/clients/${clientId}/consumer-complaints/${complaint.id}/documents`, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        setDocuments([data.document, ...documents])
        setSelectedDocumentType('')
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
        
        // Refresh logs
        const complaintResponse = await fetch(`/api/clients/${clientId}/consumer-complaints/${complaint.id}`)
        if (complaintResponse.ok) {
          const complaintData = await complaintResponse.json()
          setLogs(complaintData.complaint.logs || [])
        }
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

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '—'
    return new Date(dateString).toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    })
  }

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return '—'
    return new Date(dateString).toLocaleString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getStatusChip = (status: string) => {
    const statusConfig: Record<string, { label: string; color: string }> = {
      Open: { label: 'Open', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400' },
      'Pending Info': { label: 'Pending Info', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' },
      'In Review': { label: 'In Review', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400' },
      Closed: { label: 'Closed', color: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' },
      Overdue: { label: 'Overdue', color: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' },
    }
    
    const config = statusConfig[status] || { label: status, color: 'bg-gray-100 text-gray-800' }
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    )
  }

  const getPriorityChip = (priority: string | null) => {
    if (!priority) return null
    
    const priorityConfig: Record<string, { label: string; color: string }> = {
      Low: { label: 'Low', color: 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400' },
      Medium: { label: 'Medium', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' },
      High: { label: 'High', color: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400' },
      Critical: { label: 'Critical', color: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' },
    }
    
    const config = priorityConfig[priority] || { label: priority, color: 'bg-gray-100 text-gray-800' }
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    )
  }

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-8">
          <div className="text-center">Loading...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] overflow-y-auto my-8">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              {isNew ? 'New Consumer Complaint' : `Consumer Complaint – ${complaint?.borrower_name} (Loan #${complaint?.loan_number || 'N/A'})`}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Client: {client?.name}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {!isNew && complaint && (
              <>
                {getStatusChip(complaint.status)}
                {getPriorityChip(complaint.priority)}
                {complaint.daysToDeadline && (
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    complaint.deadlineStatus === 'overdue' ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' :
                    complaint.deadlineStatus === 'warning' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' :
                    'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                  }`}>
                    {complaint.daysToDeadline}
                  </span>
                )}
                {complaint.daysOpen !== undefined && (
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {complaint.daysOpen} days open
                  </span>
                )}
              </>
            )}
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Section 1: Complaint Details */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left Column */}
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Date Received <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.dateReceived}
                  onChange={(e) => setFormData({ ...formData, dateReceived: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Channel Received
                </label>
                <select
                  value={formData.channelReceived}
                  onChange={(e) => setFormData({ ...formData, channelReceived: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Select...</option>
                  <option value="Phone">Phone</option>
                  <option value="Email">Email</option>
                  <option value="Web Form">Web Form</option>
                  <option value="CFPB Portal">CFPB Portal</option>
                  <option value="State Regulator">State Regulator</option>
                  <option value="Social Media">Social Media</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Source Type
                </label>
                <select
                  value={formData.sourceType}
                  onChange={(e) => setFormData({ ...formData, sourceType: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Select...</option>
                  <option value="Consumer">Consumer</option>
                  <option value="Regulator">Regulator</option>
                  <option value="Internal">Internal</option>
                  <option value="Broker/LO">Broker/LO</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Borrower Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.borrowerName}
                  onChange={(e) => setFormData({ ...formData, borrowerName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Relationship to Company
                </label>
                <select
                  value={formData.relationshipToCompany}
                  onChange={(e) => setFormData({ ...formData, relationshipToCompany: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Select...</option>
                  <option value="Borrower">Borrower</option>
                  <option value="Applicant">Applicant</option>
                  <option value="Co-Borrower">Co-Borrower</option>
                  <option value="Prospect">Prospect</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Loan Number
                </label>
                <input
                  type="text"
                  value={formData.loanNumber}
                  onChange={(e) => setFormData({ ...formData, loanNumber: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Product Type
                </label>
                <select
                  value={formData.productType}
                  onChange={(e) => setFormData({ ...formData, productType: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Select...</option>
                  <option value="Purchase">Purchase</option>
                  <option value="Refinance">Refinance</option>
                  <option value="HELOC">HELOC</option>
                  <option value="Servicing">Servicing</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Channel Type
                </label>
                <select
                  value={formData.channelType}
                  onChange={(e) => setFormData({ ...formData, channelType: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Select...</option>
                  <option value="Retail">Retail</option>
                  <option value="Wholesale">Wholesale</option>
                  <option value="Correspondent">Correspondent</option>
                  <option value="Brokered">Brokered</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Property State
                </label>
                <select
                  value={formData.propertyState}
                  onChange={(e) => setFormData({ ...formData, propertyState: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Select...</option>
                  {US_STATES.map((state) => (
                    <option key={state.code} value={state.code}>
                      {state.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Regulator
                </label>
                <select
                  value={formData.regulator}
                  onChange={(e) => setFormData({ ...formData, regulator: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Select...</option>
                  <option value="CFPB">CFPB</option>
                  <option value="State Regulator">State Regulator</option>
                  <option value="BBB">BBB</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  CFPB Case ID
                </label>
                <input
                  type="text"
                  value={formData.cfpbCaseId}
                  onChange={(e) => setFormData({ ...formData, cfpbCaseId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Assigned To
                </label>
                <select
                  value={formData.assignedToId}
                  onChange={(e) => setFormData({ ...formData, assignedToId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Unassigned</option>
                  {people.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Priority
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Select...</option>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="Open">Open</option>
                  <option value="Pending Info">Pending Info</option>
                  <option value="In Review">In Review</option>
                  <option value="Closed">Closed</option>
                  <option value="Overdue">Overdue</option>
                </select>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Issue Category
                </label>
                <input
                  type="text"
                  value={formData.issueCategory}
                  onChange={(e) => setFormData({ ...formData, issueCategory: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Enter issue category"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Issue Subcategory
                </label>
                <input
                  type="text"
                  value={formData.issueSubcategory}
                  onChange={(e) => setFormData({ ...formData, issueSubcategory: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Enter issue subcategory"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Date Acknowledged
                </label>
                <input
                  type="date"
                  value={formData.dateAcknowledged}
                  onChange={(e) => setFormData({ ...formData, dateAcknowledged: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              {!isNew && complaint && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Acknowledgment Deadline (read-only)
                    </label>
                    <input
                      type="text"
                      value={formatDate(complaint.ack_deadline)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400"
                      readOnly
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Resolution Deadline (read-only)
                    </label>
                    <input
                      type="text"
                      value={formatDate(complaint.resolution_deadline)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400"
                      readOnly
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Days Open (read-only)
                    </label>
                    <input
                      type="text"
                      value={complaint.daysOpen ?? '—'}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400"
                      readOnly
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Date Resolved
                </label>
                <input
                  type="date"
                  value={formData.dateResolved}
                  onChange={(e) => setFormData({ ...formData, dateResolved: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Narrative & Resolution */}
          <div className="space-y-3">
            <h4 className="text-base font-semibold text-gray-900 dark:text-white">Narrative & Resolution</h4>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Complaint Description
              </label>
              <textarea
                value={formData.complaintDescription}
                onChange={(e) => setFormData({ ...formData, complaintDescription: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="What the consumer complained about..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Root Cause
              </label>
              <textarea
                value={formData.rootCause}
                onChange={(e) => setFormData({ ...formData, rootCause: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Internal analysis of cause..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Corrective Action
              </label>
              <textarea
                value={formData.correctiveAction}
                onChange={(e) => setFormData({ ...formData, correctiveAction: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Steps taken to fix / prevent recurrence..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Resolution Summary
              </label>
              <textarea
                value={formData.resolutionSummary}
                onChange={(e) => setFormData({ ...formData, resolutionSummary: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="What we communicated to consumer/regulator..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Monetary Relief Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.monetaryReliefAmount}
                  onChange={(e) => setFormData({ ...formData, monetaryReliefAmount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Non-Monetary Relief Description
                </label>
                <textarea
                  value={formData.nonMonetaryReliefDescription}
                  onChange={(e) => setFormData({ ...formData, nonMonetaryReliefDescription: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Describe non-monetary relief..."
                />
              </div>
            </div>

            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.reportedToManagement}
                  onChange={(e) => setFormData({ ...formData, reportedToManagement: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">Reported to Management?</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.reportedToBoard}
                  onChange={(e) => setFormData({ ...formData, reportedToBoard: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">Reported to Board?</span>
              </label>
            </div>
          </div>

          {/* Section 3: Documents */}
          {!isNew && (
            <div className="space-y-3">
              <h4 className="text-base font-semibold text-gray-900 dark:text-white">Documents</h4>
              
              {/* Upload Area */}
              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4">
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Document Type
                    </label>
                    <select
                      value={selectedDocumentType}
                      onChange={(e) => setSelectedDocumentType(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="">Select document type...</option>
                      <option value="Complaint Letter">Complaint Letter</option>
                      <option value="Email">Email</option>
                      <option value="Call Notes">Call Notes</option>
                      <option value="Regulator Correspondence">Regulator Correspondence</option>
                      <option value="Response Letter">Response Letter</option>
                      <option value="Internal Memo">Internal Memo</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleFileUpload}
                      disabled={uploading || !selectedDocumentType}
                      className="hidden"
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading || !selectedDocumentType}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Upload className="w-4 h-4" />
                      {uploading ? 'Uploading...' : 'Upload Document'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Documents List */}
              {documents.length > 0 && (
                <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-gray-900">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">File Name</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Document Type</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Uploaded By</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Uploaded At</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {documents.map((doc) => (
                        <tr key={doc.id}>
                          <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{doc.file_name}</td>
                          <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">{doc.document_type || '—'}</td>
                          <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                            {doc.uploaded_by ? `${doc.uploaded_by.first_name || ''} ${doc.uploaded_by.last_name || ''}`.trim() || doc.uploaded_by.email : '—'}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">{formatDateTime(doc.uploaded_at)}</td>
                          <td className="px-4 py-3 text-sm">
                            <a
                              href={doc.file_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                            >
                              <Download className="w-4 h-4" />
                            </a>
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
          {!isNew && logs.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-base font-semibold text-gray-900 dark:text-white">Activity Log</h4>
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 space-y-3 max-h-96 overflow-y-auto">
                {logs.map((log) => (
                  <div key={log.id} className="flex items-start gap-3 pb-3 border-b border-gray-200 dark:border-gray-700 last:border-0">
                    <Clock className="w-4 h-4 text-gray-400 mt-1" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          {log.user ? `${log.user.first_name || ''} ${log.user.last_name || ''}`.trim() || log.user.email : 'Unknown User'}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {formatDateTime(log.timestamp)}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        <span className="font-medium">{log.action_type}</span>
                        {log.details && <span className="ml-2">{log.details}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : isNew ? 'Create Complaint' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

