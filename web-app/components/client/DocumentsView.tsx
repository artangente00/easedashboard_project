'use client'

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { FileText, Download, Trash2, Info, Upload, Search, X, ChevronRight, ChevronLeft, ArrowLeft, Plus, Filter, List, Grid, Folder, Eye } from 'lucide-react'
import ClientTabHeader, { clientPrimaryButtonStyle } from './ClientTabHeader'
import { useAuth } from '@/context/AuthContext'
import FolderIcon from '@/components/shared/FolderIcon'
import FileTypeIcon from '@/components/shared/FileTypeIcon'
import { getInitials } from '@/lib/project-utils'

interface DocumentsViewProps {
  clientId: string
}

interface Document {
  id: string
  file_name: string
  file_path: string
  file_size: number | null
  file_type: string | null
  category: string
  created_at: string
  uploaded_by: string | null
  uploadedBy?: string | null
  signedUrl?: string
  // MCR metadata (optional)
  mcrPeriodId?: string | null
  mcrYear?: number | null
  mcrQuarter?: string | null
  documentType?: string | null
}

type DocumentCategory = 
  | 'COMPANY_FORMATION'
  | 'LICENSING'
  | 'OLD_POLICIES_PROCEDURES'
  | 'COMPENSATION_PLANS'
  | 'HR_EMPLOYMENT'
  | 'FINANCIAL'
  | 'MCR_FINANCIAL'
  | 'CONTRACTS_AGREEMENTS'
  | 'MISCELLANEOUS'

type ViewMode = 'list' | 'grid' | 'folder'

interface CategoryConfig {
  label: string
  tooltip: string
  icon?: string
}

const CATEGORY_CONFIG: Record<DocumentCategory, CategoryConfig> = {
  COMPANY_FORMATION: {
    label: 'Company Formation & Corporate Documents',
    tooltip: 'Articles of Organization, Operating Agreement/Bylaws, EIN Letter, DBA Filings, Good Standing Certificates, Corporate Resolutions, Ownership Charts, Registered Agent Docs, W-9, Local Business Licenses.',
  },
  LICENSING: {
    label: 'Licensing Documents',
    tooltip: 'MU1 PDF, State License Certificates, Bond Certificates, Control Person Documentation, Qualifying Individual Résumé/Forms.',
  },
  OLD_POLICIES_PROCEDURES: {
    label: 'Old Policies & Procedures (Historical Copies)',
    tooltip: 'BSA Program, OFAC, GLBA Security, IT Security/Incident Response, QC Plan, TRID, Advertising, Fair Lending, Complaints, Record Retention, SAFE Act, Whistleblower, MERS, etc.',
  },
  COMPENSATION_PLANS: {
    label: 'Compensation Plans',
    tooltip: 'LO Compensation Plan, Lender-Paid & Borrower-Paid Schedules, Bonus/Incentive Plans, Broker Fee Policies, Comp Change Approvals, Historical Comp Versions.',
  },
  HR_EMPLOYMENT: {
    label: 'HR & Employment Documents',
    tooltip: 'Employment Agreements, Independent Contractor Agreements, Background Screenings, Compensation Acknowledgments, HR Handbook.',
  },
  FINANCIAL: {
    label: 'Financial Documents',
    tooltip: 'Financial Statements, Bank Statements, Net Worth Verification, CPA Letters, Tax Returns, Insurance (E&O, Cyber, GL), General Liability Certificates.',
  },
  MCR_FINANCIAL: {
    label: 'MCR Supporting Documents',
    tooltip: 'Loan Data, Balance Sheet, Profit & Loss Statement documents for MCR filings (may not be required in all cases).',
  },
  CONTRACTS_AGREEMENTS: {
    label: 'Contracts & Agreements',
    tooltip: 'Wholesale Lender Agreements, Broker Agreements, MSAs, Lead Source Contracts, Referral Agreements, Software Licenses, Vendor Contracts (LOS, CRM, Credit, VOE/VOI).',
  },
  MISCELLANEOUS: {
    label: 'Miscellaneous / Custom Client Documents',
    tooltip: 'Any additional client-specific documents not covered by other categories.',
  },
}

const CATEGORY_ORDER: DocumentCategory[] = [
  'COMPANY_FORMATION',
  'LICENSING',
  'OLD_POLICIES_PROCEDURES',
  'COMPENSATION_PLANS',
  'HR_EMPLOYMENT',
  'FINANCIAL',
  'MCR_FINANCIAL',
  'CONTRACTS_AGREEMENTS',
  'MISCELLANEOUS',
]

export default function DocumentsView({ clientId }: DocumentsViewProps) {
  const { user, isLoading: authLoading } = useAuth()
  const isClientViewer = !authLoading && user?.role === 'client_viewer'
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<DocumentCategory | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('documents_view_mode')
      return (saved as ViewMode) || 'list'
    }
    return 'list'
  })
  const [showFolderNav, setShowFolderNav] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 768
    }
    return true
  })
  const [draggingOver, setDraggingOver] = useState<DocumentCategory | null>(null)
  const [uploading, setUploading] = useState<DocumentCategory | null>(null)
  const [previewDocument, setPreviewDocument] = useState<Document | null>(null)
  const toolbarFileInputRef = useRef<HTMLInputElement>(null)

  // Handle window resize for responsive behavior
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setShowFolderNav(false)
      } else if (window.innerWidth >= 768 && !showFolderNav) {
        const wasHidden = localStorage.getItem('documents_folder_nav_hidden') === 'true'
        if (!wasHidden) {
          setShowFolderNav(true)
        }
      }
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [showFolderNav])

  // Save view mode preference
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('documents_view_mode', viewMode)
    }
  }, [viewMode])

  useEffect(() => {
    fetchDocuments()
  }, [clientId])

  const fetchDocuments = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch(`/api/clients/${clientId}/documents`)
      if (response.ok) {
        const data = await response.json()
        // API returns PaginatedResponse {items:[...], total:N} — extract the array
        setDocuments(Array.isArray(data) ? data : (data.items || []))
      } else {
        setError('Unable to load documents')
      }
    } catch (error) {
      console.error('Error fetching documents:', error)
      setError('Unable to load documents')
    } finally {
      setLoading(false)
    }
  }

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return 'Unknown size'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const getDocumentsByCategory = useCallback((category: DocumentCategory) => {
    // Map onboarding categories to Client Profile categories for display
    const categoryMapping: Record<string, DocumentCategory> = {
      'OPERATING_AGREEMENT_OR_BYLAWS': 'COMPANY_FORMATION',
      'EIN_LETTER_CP575': 'COMPANY_FORMATION',
      'POLICIES_AND_PROCEDURES': 'OLD_POLICIES_PROCEDURES',
      'COMPENSATION_PLAN': 'COMPENSATION_PLANS',
      'EMPLOYMENT_AGREEMENT_SAMPLE': 'HR_EMPLOYMENT',
      'INDEPENDENT_CONTRACTOR_AGREEMENT_SAMPLE': 'HR_EMPLOYMENT',
      'PAST_EXAM_REPORT': 'MISCELLANEOUS',
    }

    return documents.filter(doc => {
      // Check if document category matches directly
      if (doc.category === category) return true
      // Check if document category maps to this category
      const mappedCategory = categoryMapping[doc.category]
      return mappedCategory === category
    })
  }, [documents])

  // Get folder count
  const getFolderCount = useCallback((category: DocumentCategory) => {
    return getDocumentsByCategory(category).length
  }, [getDocumentsByCategory])

  // Get documents to display based on folder selection and search
  const displayDocuments = useMemo(() => {
    let docs = documents

    // Apply folder filtering if a folder is selected
    if (selectedCategory) {
      docs = getDocumentsByCategory(selectedCategory)
    }

    // Apply search filtering
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      docs = docs.filter(doc => {
        return doc.file_name?.toLowerCase().includes(query)
      })
    }

    // Sort by most recent first (by created_at date)
    return docs.sort((a, b) => {
      const dateA = new Date(a.created_at).getTime()
      const dateB = new Date(b.created_at).getTime()
      return dateB - dateA // Most recent first
    })
  }, [documents, selectedCategory, searchQuery, getDocumentsByCategory])

  const handleFileUpload = async (file: File, category: DocumentCategory) => {
    try {
      setUploading(category)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('category', category)
      
      // Get user ID from auth context if available
      const userId = localStorage.getItem('userId') || null
      if (userId) {
        formData.append('uploadedById', userId)
      }

      const response = await fetch(`/api/clients/${clientId}/documents/upload`, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        await fetchDocuments()
      } else {
        try {
          const error = await response.json()
          const errorMessage = error.error || error.message || 'Unknown error'
          const errorDetails = error.details ? `\n\n${error.details}` : ''
          alert(`Failed to upload document: ${errorMessage}${errorDetails}`)
        } catch (parseError) {
          // If JSON parsing fails, get text response
          const textError = await response.text()
          console.error('Upload error response:', textError)
          alert(`Failed to upload document: ${response.status} ${response.statusText}`)
        }
      }
    } catch (error: any) {
      console.error('Error uploading document:', error)
      const errorMessage = error?.message || error?.toString() || 'Unknown error'
      alert(`Failed to upload document: ${errorMessage}`)
    } finally {
      setUploading(null)
    }
  }

  const handleDragEnter = (e: React.DragEvent, category: DocumentCategory) => {
    e.preventDefault()
    e.stopPropagation()
    setDraggingOver(category)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setDraggingOver(null)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = async (e: React.DragEvent, category: DocumentCategory) => {
    e.preventDefault()
    e.stopPropagation()
    setDraggingOver(null)

    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      for (const file of files) {
        await handleFileUpload(file, category)
      }
    }
  }

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>, category: DocumentCategory) => {
    const files = e.target.files
    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        if (file) await handleFileUpload(file, category)
      }
      // Reset file input
      e.target.value = ''
    }
  }

  const handleDownload = async (document: Document) => {
    if (document.signedUrl) {
      window.open(document.signedUrl, '_blank')
    } else {
      // Fallback: try to generate URL
      try {
        const response = await fetch(`/api/clients/${clientId}/documents`)
        if (response.ok) {
          const docs = await response.json()
          const doc = docs.find((d: Document) => d.id === document.id)
          if (doc?.signedUrl) {
            window.open(doc.signedUrl, '_blank')
          }
        }
      } catch (error) {
        console.error('Error downloading document:', error)
        alert('Failed to download document')
      }
    }
  }

  const handleDelete = async (documentId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return

    try {
      const response = await fetch(`/api/clients/${clientId}/documents/${documentId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        await fetchDocuments()
      } else {
        alert('Failed to delete document')
      }
    } catch (error) {
      console.error('Error deleting document:', error)
      alert('Failed to delete document')
    }
  }

  // View Mode Toggle Component
  const ViewModeToggle = ({ viewMode, onViewModeChange }: { viewMode: ViewMode; onViewModeChange: (mode: ViewMode) => void }) => {
    const modes: { mode: ViewMode; icon: React.ReactNode; label: string }[] = [
      { mode: 'list', icon: <List size={16} />, label: 'List' },
      { mode: 'grid', icon: <Grid size={16} />, label: 'Grid' },
      { mode: 'folder', icon: <Folder size={16} />, label: 'Folder' },
    ]

    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: '#F3F4F6', borderRadius: 6, padding: 4 }}>
        {modes.map(({ mode, icon, label }) => (
          <button
            key={mode}
            onClick={() => onViewModeChange(mode)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 5,
              fontSize: 13,
              fontWeight: 500,
              border: 'none',
              cursor: 'pointer',
              background: viewMode === mode ? '#FFFFFF' : 'transparent',
              color: viewMode === mode ? '#035F9E' : '#4B5563',
              boxShadow: viewMode === mode ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
            }}
            title={label}
          >
            {icon}
            <span style={{ display: 'inline' }}>{label}</span>
          </button>
        ))}
      </div>
    )
  }

  // Document List View
  const DocumentListView = ({ documents }: { documents: Document[] }) => {
    if (documents.length === 0) {
      return (
        <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: 48, textAlign: 'center' }}>
          <p style={{ fontSize: 18, fontWeight: 500, color: '#111827', marginBottom: 8 }}>
            No documents found
          </p>
          <p style={{ fontSize: 13, color: '#6B7280' }}>
            {selectedCategory ? 'This folder is empty.' : 'No documents match your search.'}
          </p>
        </div>
      )
    }

    return (
      <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ minWidth: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ background: '#FAFBFC', borderBottom: '1px solid #E2E8F0' }}>
              <tr>
                <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Name
                </th>
                <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Size
                </th>
                <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Date
                </th>
                <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody style={{ background: '#FFFFFF' }}>
              {documents.map((doc) => (
                <tr
                  key={doc.id}
                  style={{ borderTop: '1px solid #F3F4F6' }}
                >
                  <td style={{ padding: '10px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ flexShrink: 0, width: 32, height: 32 }}>
                        <FileTypeIcon fileName={doc.file_name} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button
                            onClick={() => handleDownload(doc)}
                            style={{ fontSize: 13, fontWeight: 500, color: '#111827', textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                          >
                            {doc.file_name}
                          </button>
                          {doc.category === 'MCR_FINANCIAL' && doc.mcrYear && doc.mcrQuarter && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 500, background: '#DBEAFE', color: '#1E40AF' }}>
                              {doc.mcrYear} {doc.mcrQuarter}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '10px 16px', whiteSpace: 'nowrap', fontSize: 13, color: '#4B5563' }}>
                    {formatFileSize(doc.file_size)}
                  </td>
                  <td style={{ padding: '10px 16px', whiteSpace: 'nowrap', fontSize: 13, color: '#4B5563' }}>
                    {formatDate(doc.created_at)}
                  </td>
                  <td style={{ padding: '10px 16px', whiteSpace: 'nowrap', textAlign: 'right' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                      <button
                        onClick={() => setPreviewDocument(doc)}
                        style={{ padding: 6, color: '#4B5563', borderRadius: 4, background: 'none', border: 'none', cursor: 'pointer' }}
                        title="Preview"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => handleDownload(doc)}
                        style={{ padding: 6, color: '#4B5563', borderRadius: 4, background: 'none', border: 'none', cursor: 'pointer' }}
                        title="Download"
                      >
                        <Download size={16} />
                      </button>
                      {!isClientViewer && (
                        <button
                          onClick={() => handleDelete(doc.id)}
                          style={{ padding: 6, color: '#4B5563', borderRadius: 4, background: 'none', border: 'none', cursor: 'pointer' }}
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  // Document Grid View
  const DocumentGridView = ({ documents }: { documents: Document[] }) => {
    if (documents.length === 0) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingTop: 64, paddingBottom: 64, paddingLeft: 16, paddingRight: 16 }}>
          <FileText size={64} color="#9CA3AF" style={{ marginBottom: 16 }} />
          <p style={{ fontSize: 18, fontWeight: 500, color: '#111827', marginBottom: 8 }}>
            No documents found
          </p>
          <p style={{ fontSize: 13, color: '#6B7280', textAlign: 'center', maxWidth: 448 }}>
            {selectedCategory ? 'This folder is empty.' : 'No documents match your search.'}
          </p>
        </div>
      )
    }

    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, padding: 16 }}>
        {documents.map((doc) => (
          <div
            key={doc.id}
            style={{ background: '#FFFFFF', borderRadius: 6, border: '1px solid #E2E8F0', padding: 16, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
              <div style={{ marginBottom: 12, width: 64, height: 64 }}>
                <FileTypeIcon fileName={doc.file_name} />
              </div>
              <h3 style={{ fontSize: 13, fontWeight: 500, color: '#111827', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>
                {doc.file_name}
              </h3>
              {doc.category === 'MCR_FINANCIAL' && doc.mcrYear && doc.mcrQuarter && (
                <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 500, background: '#DBEAFE', color: '#1E40AF', marginBottom: 4 }}>
                  {doc.mcrYear} {doc.mcrQuarter}
                </span>
              )}
              <p style={{ fontSize: 11, color: '#6B7280', marginBottom: 8 }}>
                {formatFileSize(doc.file_size)} • {formatDate(doc.created_at)}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  onClick={() => setPreviewDocument(doc)}
                  style={{ padding: 6, color: '#4B5563', borderRadius: 4, background: 'none', border: 'none', cursor: 'pointer' }}
                  title="Preview"
                >
                  <Eye size={16} />
                </button>
                <button
                  onClick={() => handleDownload(doc)}
                  style={{ padding: 6, color: '#4B5563', borderRadius: 4, background: 'none', border: 'none', cursor: 'pointer' }}
                  title="Download"
                >
                  <Download size={16} />
                </button>
                {!isClientViewer && (
                  <button
                    onClick={() => handleDelete(doc.id)}
                    style={{ padding: 6, color: '#4B5563', borderRadius: 4, background: 'none', border: 'none', cursor: 'pointer' }}
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  // Folder View (when category is selected)
  const FolderView = ({ category, documents }: { category: DocumentCategory; documents: Document[] }) => {
    const config = CATEGORY_CONFIG[category]
    const categoryDocs = getDocumentsByCategory(category)
    const filteredDocs = searchQuery.trim()
      ? documents.filter(doc => doc.file_name?.toLowerCase().includes(searchQuery.toLowerCase()))
      : documents

    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Breadcrumb Header */}
        <div style={{ background: '#FFFFFF', borderBottom: '1px solid #E2E8F0', padding: '16px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button
              onClick={() => setSelectedCategory(null)}
              style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#4B5563', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <ArrowLeft size={16} />
              <span style={{ fontSize: 13, fontWeight: 500 }}>Back to Folders</span>
            </button>
            <div style={{ height: 16, width: 1, background: '#D1D5DB' }} />
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 600, color: '#111827' }}>
                {config.label}
              </h2>
              <p style={{ fontSize: 13, color: '#6B7280' }}>
                {filteredDocs.length} {filteredDocs.length === 1 ? 'document' : 'documents'}
              </p>
            </div>
          </div>
        </div>

        {/* Upload Drop Zone */}
        {filteredDocs.length === 0 && !searchQuery && !isClientViewer && (
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: draggingOver === category ? '2px dashed #93C5FD' : '2px dashed #D1D5DB',
              background: draggingOver === category ? '#EFF6FF' : 'transparent',
            }}
            onDragEnter={(e) => handleDragEnter(e, category)}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, category)}
          >
            <label style={{ display: 'block', padding: '48px 24px', textAlign: 'center', cursor: 'pointer' }}>
              <input
                type="file"
                onChange={(e) => handleFileInput(e, category)}
                disabled={uploading === category}
                style={{ display: 'none' }}
                multiple
              />
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                color: draggingOver === category ? '#035F9E' : '#6B7280',
              }}>
                {uploading === category ? (
                  <>
                    <div style={{ width: 48, height: 48, border: '4px solid #BFDBFE', borderTopColor: '#035F9E', borderRadius: 9999, animation: 'spin 1s linear infinite' }}></div>
                    <p style={{ fontWeight: 500 }}>Uploading...</p>
                  </>
                ) : draggingOver === category ? (
                  <>
                    <Upload size={48} />
                    <p style={{ fontWeight: 500, fontSize: 18 }}>Drop files here to upload</p>
                    <p style={{ fontSize: 13 }}>Or click to browse</p>
                  </>
                ) : (
                  <>
                    <Upload size={48} />
                    <p style={{ fontWeight: 500 }}>Drag and drop files here</p>
                    <p style={{ fontSize: 13 }}>Or click to browse</p>
                  </>
                )}
              </div>
            </label>
          </div>
        )}
        {/* Empty state for client_viewer when no documents */}
        {filteredDocs.length === 0 && !searchQuery && isClientViewer && (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ textAlign: 'center', color: '#6B7280' }}>
              <FileText size={48} style={{ marginLeft: 'auto', marginRight: 'auto', marginBottom: 12, opacity: 0.5 }} />
              <p style={{ fontWeight: 500 }}>No documents in this folder</p>
            </div>
          </div>
        )}

        {/* Folder Contents */}
        {filteredDocs.length > 0 && (
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {viewMode === 'list' || viewMode === 'folder' ? (
              <div style={{ padding: 24 }}>
                <DocumentListView documents={filteredDocs} />
                {/* Upload button at bottom */}
                {!isClientViewer && (
                  <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center' }}>
                    <label style={{ display: 'block', padding: '8px 16px', border: '1px solid #E2E8F0', borderRadius: 6, cursor: 'pointer' }}>
                      <input
                        type="file"
                        onChange={(e) => handleFileInput(e, category)}
                        disabled={uploading === category}
                        style={{ display: 'none' }}
                        multiple
                      />
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#4B5563' }}>
                        {uploading === category ? (
                          <>
                            <div style={{ width: 14, height: 14, border: '2px solid #BFDBFE', borderTopColor: '#035F9E', borderRadius: 9999, animation: 'spin 1s linear infinite' }}></div>
                            <span style={{ fontSize: 11, fontWeight: 500 }}>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <Upload size={14} />
                            <span style={{ fontSize: 11, fontWeight: 500 }}>Add more files</span>
                          </>
                        )}
                      </div>
                    </label>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ padding: 24 }}>
                <DocumentGridView documents={filteredDocs} />
                {/* Upload button at bottom */}
                {!isClientViewer && (
                  <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center' }}>
                    <label style={{ display: 'block', padding: '8px 16px', border: '1px solid #E2E8F0', borderRadius: 6, cursor: 'pointer' }}>
                      <input
                        type="file"
                        onChange={(e) => handleFileInput(e, category)}
                        disabled={uploading === category}
                        style={{ display: 'none' }}
                        multiple
                      />
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#4B5563' }}>
                        {uploading === category ? (
                          <>
                            <div style={{ width: 14, height: 14, border: '2px solid #BFDBFE', borderTopColor: '#035F9E', borderRadius: 9999, animation: 'spin 1s linear infinite' }}></div>
                            <span style={{ fontSize: 11, fontWeight: 500 }}>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <Upload size={14} />
                            <span style={{ fontSize: 11, fontWeight: 500 }}>Add more files</span>
                          </>
                        )}
                      </div>
                    </label>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
        <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ width: 48, height: 48, borderBottom: '2px solid #035F9E', borderRadius: 9999, animation: 'spin 1s linear infinite', marginBottom: 16 }}></div>
            <div style={{ color: '#4B5563' }}>Loading documents...</div>
          </div>
        </div>
      </>
    )
  }

  if (error) {
    return (
      <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <FileText size={48} color="#9CA3AF" style={{ marginBottom: 16 }} />
          <p style={{ color: '#4B5563', marginBottom: 16 }}>{error}</p>
          <button
            onClick={fetchDocuments}
            style={{ padding: '8px 16px', background: '#035F9E', color: '#FFFFFF', borderRadius: 6, border: 'none', cursor: 'pointer' }}
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
        {/* Folder Navigation Sidebar */}
        <div style={{ display: showFolderNav ? 'block' : 'none' }}>
          <div style={{ width: 256, background: '#FAFBFC', borderRight: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>
            {/* Header */}
            <div style={{ paddingLeft: 4, paddingRight: 16, paddingTop: 10, paddingBottom: 10, borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>Folders</h3>
              <button
                onClick={() => {
                  setShowFolderNav(false)
                  localStorage.setItem('documents_folder_nav_hidden', 'true')
                }}
                style={{ padding: 4, background: 'none', border: 'none', cursor: 'pointer', borderRadius: 4 }}
                title="Collapse folder navigation"
              >
                <ChevronLeft size={16} color="#4B5563" />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', paddingTop: 4, paddingBottom: 8 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {CATEGORY_ORDER.map((category) => {
                  const isSelected = selectedCategory === category
                  const count = getFolderCount(category)
                  const config = CATEGORY_CONFIG[category]
                  
                  return (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 12px',
                        borderRadius: 4,
                        fontSize: 13,
                        border: 'none',
                        cursor: 'pointer',
                        background: isSelected ? '#DBEAFE' : 'transparent',
                        color: isSelected ? '#1E3A8A' : '#374151',
                        fontWeight: isSelected ? 500 : 400,
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ width: 16, height: 16, flexShrink: 0 }}>
                        <FolderIcon isSelected={isSelected} />
                      </div>
                      <span style={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={config.label}>
                        {config.label}
                      </span>
                      {count > 0 && (
                        <span style={{
                          fontSize: 11,
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: isSelected ? '#BFDBFE' : '#E5E7EB',
                          color: isSelected ? '#1E3A8A' : '#4B5563',
                        }}>
                          {count}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile folder nav toggle button */}
        {!showFolderNav && (
          <button
            onClick={() => {
              setShowFolderNav(true)
              localStorage.setItem('documents_folder_nav_hidden', 'false')
            }}
            style={{ position: 'fixed', top: 16, left: 16, zIndex: 40, padding: 8, background: '#035F9E', color: '#FFFFFF', borderRadius: 6, boxShadow: '0 4px 6px rgba(0,0,0,0.1)', border: 'none', cursor: 'pointer' }}
            title="Show folders"
          >
            <Filter size={20} />
          </button>
        )}

        {/* Main Content Area */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <ClientTabHeader
            title="Documents"
            subtitle="Manage all documents for this client"
            actions={
              !isClientViewer ? (
                <>
                  <input
                    type="file"
                    ref={toolbarFileInputRef}
                    onChange={(e) => handleFileInput(e, selectedCategory || 'MISCELLANEOUS')}
                    disabled={uploading !== null}
                    style={{ display: 'none' }}
                    multiple
                  />
                  <button
                    onClick={() => toolbarFileInputRef.current?.click()}
                    disabled={uploading !== null}
                    style={{ ...clientPrimaryButtonStyle, opacity: uploading !== null ? 0.6 : 1 }}
                  >
                    <Upload size={15} />
                    Upload Document
                  </button>
                </>
              ) : undefined
            }
          />
          <div style={{ background: '#FFFFFF', borderBottom: '1px solid #E2E8F0', padding: '16px 24px' }}>
            {/* Search and View Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 0, position: 'relative' }}>
                <Search size={20} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by file name..."
                  style={{ width: '100%', paddingLeft: 40, paddingRight: 40, paddingTop: 8, paddingBottom: 8, border: '1px solid #E2E8F0', borderRadius: 6, background: '#FFFFFF', color: '#111827', fontSize: 13, boxSizing: 'border-box', outline: 'none' }}
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                    title="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ViewModeToggle viewMode={viewMode} onViewModeChange={setViewMode} />
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
            <main style={{ flex: 1, overflowY: 'auto' }}>
              {loading ? (
                <div style={{ padding: 32, textAlign: 'center', color: '#4B5563' }}>
                  <div style={{ width: 32, height: 32, borderBottom: '2px solid #035F9E', borderRadius: 9999, animation: 'spin 1s linear infinite', marginLeft: 'auto', marginRight: 'auto', marginBottom: 8 }}></div>
                  Loading documents...
                </div>
              ) : selectedCategory ? (
                // Folder View - Show when a folder is selected
                <FolderView category={selectedCategory} documents={displayDocuments} />
              ) : viewMode === 'list' ? (
                // List View
                <div style={{ padding: 24 }}>
                  <DocumentListView documents={displayDocuments} />
                </div>
              ) : viewMode === 'grid' ? (
                // Grid View
                <DocumentGridView documents={displayDocuments} />
              ) : (
                // Default: Show folder navigation or empty state
                <div style={{ padding: 32, textAlign: 'center', color: '#4B5563' }}>
                  <p style={{ marginBottom: 8 }}>Select a folder to view documents, or switch to List/Grid view.</p>
                </div>
              )}
            </main>
          </div>
        </div>

        {/* Document Preview Modal */}
        {previewDocument && (
          <DocumentPreviewModal
            document={previewDocument}
            isOpen={previewDocument !== null}
            onClose={() => setPreviewDocument(null)}
            onDownload={handleDownload}
            clientId={clientId}
          />
        )}
      </div>
    </>
  )
}

// Document Preview Modal Component
function DocumentPreviewModal({
  document,
  isOpen,
  onClose,
  onDownload,
  clientId,
}: {
  document: Document | null
  isOpen: boolean
  onClose: () => void
  onDownload: (doc: Document) => void
  clientId: string
}) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen && document) {
      setLoading(true)
      setError(null)
      
      // Check if document already has signedUrl
      if (document.signedUrl) {
        setSignedUrl(document.signedUrl)
        setLoading(false)
        return
      }

      // Fallback to file_path
      setSignedUrl(document.file_path)
      setLoading(false)
    } else {
      setSignedUrl(null)
      setError(null)
    }
  }, [isOpen, document])

  // Handle Escape key to close modal
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  if (!isOpen || !document) return null

  const getFileExtension = (fileName: string | null | undefined): string => {
    if (!fileName) return ''
    return fileName.split('.').pop()?.toLowerCase() || ''
  }

  const isPDF = (fileName: string | null | undefined): boolean => {
    return getFileExtension(fileName) === 'pdf'
  }

  const isImage = (fileName: string | null | undefined): boolean => {
    const ext = getFileExtension(fileName)
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)
  }

  const isExcel = (fileName: string | null | undefined): boolean => {
    const ext = getFileExtension(fileName)
    return ['xls', 'xlsx'].includes(ext)
  }

  const isWord = (fileName: string | null | undefined): boolean => {
    const ext = getFileExtension(fileName)
    return ['doc', 'docx'].includes(ext)
  }

  const isPowerPoint = (fileName: string | null | undefined): boolean => {
    const ext = getFileExtension(fileName)
    return ['ppt', 'pptx'].includes(ext)
  }

  const isOfficeDocument = (fileName: string | null | undefined): boolean => {
    return isExcel(fileName) || isWord(fileName) || isPowerPoint(fileName)
  }

  const getOfficeViewerUrl = (fileUrl: string): string => {
    // Microsoft Office Online viewer
    return `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(fileUrl)}`
  }

  const fileExtension = getFileExtension(document.file_name)
  const canPreview = isPDF(document.file_name) || isImage(document.file_name) || isOfficeDocument(document.file_name)

  const handleDownloadClick = () => {
    onDownload(document)
  }

  return (
    <>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 8 }}>
        <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', width: '100%', height: '100%', maxWidth: '98vw', maxHeight: '98vh', display: 'flex', flexDirection: 'column' }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottom: '1px solid #E2E8F0' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h2 style={{ fontSize: 18, fontWeight: 600, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {document.file_name}
              </h2>
              {document.file_type && (
                <p style={{ fontSize: 13, color: '#6B7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
                  {document.file_type}
                </p>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 16 }}>
              <button
                onClick={handleDownloadClick}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', fontSize: 13, fontWeight: 500, color: '#374151', background: '#F3F4F6', border: 'none', borderRadius: 6, cursor: 'pointer' }}
                title="Download"
              >
                <Download size={16} />
                <span>Download</span>
              </button>
              <button
                onClick={onClose}
                style={{ padding: 6, color: '#9CA3AF', background: 'none', border: 'none', borderRadius: 6, cursor: 'pointer' }}
                title="Close"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Preview Content */}
          <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
            {loading ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ width: 48, height: 48, borderBottom: '2px solid #035F9E', borderRadius: 9999, animation: 'spin 1s linear infinite', marginLeft: 'auto', marginRight: 'auto', marginBottom: 16 }}></div>
                  <p style={{ fontSize: 13, color: '#4B5563' }}>Loading preview...</p>
                </div>
              </div>
            ) : error && !signedUrl ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                <div style={{ textAlign: 'center', padding: 32 }}>
                  <FileText size={64} color="#9CA3AF" style={{ marginLeft: 'auto', marginRight: 'auto', marginBottom: 16 }} />
                  <p style={{ fontSize: 18, fontWeight: 500, color: '#111827', marginBottom: 8 }}>
                    Preview Unavailable
                  </p>
                  <p style={{ fontSize: 13, color: '#4B5563', marginBottom: 16 }}>
                    {error}
                  </p>
                  <button
                    onClick={handleDownloadClick}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: '#035F9E', color: '#FFFFFF', borderRadius: 6, border: 'none', cursor: 'pointer', marginLeft: 'auto', marginRight: 'auto' }}
                  >
                    <Download size={16} />
                    Download File
                  </button>
                </div>
              </div>
            ) : !canPreview ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                <div style={{ textAlign: 'center', padding: 32 }}>
                  <FileText size={64} color="#9CA3AF" style={{ marginLeft: 'auto', marginRight: 'auto', marginBottom: 16 }} />
                  <p style={{ fontSize: 18, fontWeight: 500, color: '#111827', marginBottom: 8 }}>
                    Preview Not Available
                  </p>
                  <p style={{ fontSize: 13, color: '#4B5563', marginBottom: 16 }}>
                    This file type ({fileExtension.toUpperCase()}) cannot be previewed in the browser.
                    Please download the file to view it.
                  </p>
                  <button
                    onClick={handleDownloadClick}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: '#035F9E', color: '#FFFFFF', borderRadius: 6, border: 'none', cursor: 'pointer', marginLeft: 'auto', marginRight: 'auto' }}
                  >
                    <Download size={16} />
                    Download File
                  </button>
                </div>
              </div>
            ) : isPDF(document.file_name) && signedUrl ? (
              <iframe
                src={signedUrl}
                style={{ width: '100%', height: '100%', border: 'none' }}
                title={document.file_name}
              />
            ) : isImage(document.file_name) && signedUrl ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: 16, background: '#FAFBFC' }}>
                <img
                  src={signedUrl}
                  alt={document.file_name}
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                />
              </div>
            ) : isOfficeDocument(document.file_name) && signedUrl ? (
              <iframe
                src={getOfficeViewerUrl(signedUrl)}
                style={{ width: '100%', height: '100%', border: 'none' }}
                title={document.file_name}
                allow="fullscreen"
              />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                <div style={{ textAlign: 'center', padding: 32 }}>
                  <FileText size={64} color="#9CA3AF" style={{ marginLeft: 'auto', marginRight: 'auto', marginBottom: 16 }} />
                  <p style={{ fontSize: 13, color: '#4B5563' }}>
                    Unable to load preview
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
