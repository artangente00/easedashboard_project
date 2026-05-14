'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, Filter, MoreVertical, FileText, Calendar, User, AlertCircle, CheckCircle, Clock, X, Edit, Upload, Download, Eye, ArrowUpDown, CheckSquare, Square } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { policyTemplates, getPolicyCategories, type PolicyTemplate } from './policyTemplates'

// Type definitions matching Phase 2 spec
export type PolicyStatus = "drafting" | "in_review" | "approved" | "archived"
export type ReviewFrequency = "annual" | "semiannual" | "custom"
export type RiskLevel = "low" | "medium" | "high"

export interface Policy {
  id: string
  clientId: string
  name: string
  category: string
  status: PolicyStatus
  importance: RiskLevel
  currentVersion: number
  lastReviewAt: string | null  // ISO date
  nextReviewDueAt: string | null  // ISO date
  internalOwnerId: string | null
  internalOwnerName?: string
  clientOwnerName?: string | null
  complianceRisk: RiskLevel
  attachmentsCount: number
  notes?: string | null
  createdAt: string
  updatedAt: string
  reviewFrequency: ReviewFrequency
  effectiveDate: string | null  // ISO date
  versions: PolicyVersion[]
  linkedTasks?: string[]
  linkedTrainings?: string[]
  linkedExams?: string[]
}

export interface PolicyVersion {
  id: string
  policyId: string
  version: number
  fileName: string
  fileUrl: string
  uploadedAt: string  // ISO date
  uploadedByUserId: string
  uploadedByName?: string
  changeSummary?: string | null
}

export interface PolicyServiceNotes {
  id: string
  clientId: string
  notes: string
  updatedAt: string
}

interface PolicyManagementViewProps {
  clientId?: string
}

type TabType = 'policies' | 'version-history' | 'notes'

export default function PolicyManagementView({ clientId }: PolicyManagementViewProps) {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<TabType>('policies')
  const [policies, setPolicies] = useState<Policy[]>([])
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showDetailDrawer, setShowDetailDrawer] = useState(false)
  const [showUploadVersionModal, setShowUploadVersionModal] = useState(false)
  const [showBulkActions, setShowBulkActions] = useState(false)
  
  // Check if user is client_viewer (read-only)
  const isClientViewer = user?.role === 'client_viewer'
  
  // Bulk selection
  const [selectedPolicyIds, setSelectedPolicyIds] = useState<Set<string>>(new Set())
  
  // Inline editing
  const [editingCell, setEditingCell] = useState<{ policyId: string; field: string } | null>(null)
  
  // Sorting
  const [sortField, setSortField] = useState<string>('name')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  
  // Filters
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [ownerFilter, setOwnerFilter] = useState<string>('all')
  const [reviewDueFilter, setReviewDueFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  
  // Notes
  const [notes, setNotes] = useState('')
  const [notesSaved, setNotesSaved] = useState(false)

  // Load policies from localStorage (will be replaced with API later)
  useEffect(() => {
    if (typeof window === 'undefined') return
    
    const stored = localStorage.getItem(`policies_${clientId}`)
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        // Policies should already be in the correct format (ISO date strings)
        // Just ensure they have all required fields
        const policiesWithDefaults = parsed.map((p: any) => ({
          ...p,
          clientId: p.clientId || clientId,
          status: p.status || 'drafting',
          importance: p.importance || 'medium',
          complianceRisk: p.complianceRisk || 'medium',
          currentVersion: p.currentVersion || 1,
          attachmentsCount: p.attachmentsCount || 0,
          versions: p.versions || [],
          createdAt: p.createdAt || new Date().toISOString(),
          updatedAt: p.updatedAt || new Date().toISOString(),
        }))
        setPolicies(policiesWithDefaults)
      } catch (e) {
        console.error('Error loading policies:', e)
      }
    }
    
    const storedNotes = localStorage.getItem(`policies_notes_${clientId}`)
    if (storedNotes) {
      setNotes(storedNotes)
    }
  }, [clientId])

  // Save policies to localStorage
  const savePolicies = (newPolicies: Policy[]) => {
    setPolicies(newPolicies)
    if (typeof window !== 'undefined') {
      // Policies are already in correct format (ISO date strings)
      localStorage.setItem(`policies_${clientId}`, JSON.stringify(newPolicies))
    }
  }

  // Save notes
  const saveNotes = () => {
    localStorage.setItem(`policies_notes_${clientId}`, notes)
    setNotesSaved(true)
    setTimeout(() => setNotesSaved(false), 2000)
  }

  // Get unique categories
  const categories = Array.from(new Set(policies.map(p => p.category))).filter(Boolean)

  // Filter and sort policies
  let filteredPolicies = policies.filter(policy => {
    // Hide archived by default unless filter includes it
    if (policy.status === 'archived' && statusFilter !== 'archived' && statusFilter !== 'all') return false
    
    if (categoryFilter !== 'all' && policy.category !== categoryFilter) return false
    if (statusFilter !== 'all' && policy.status !== statusFilter) return false
    if (ownerFilter !== 'all') {
      if (ownerFilter === 'internal' && !policy.internalOwnerId) return false
      if (ownerFilter === 'client' && !policy.clientOwnerName) return false
    }
    if (reviewDueFilter !== 'all' && policy.nextReviewDueAt) {
      const now = new Date()
      const nextReview = new Date(policy.nextReviewDueAt)
      const daysUntil = Math.ceil((nextReview.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      
      if (reviewDueFilter === 'overdue' && daysUntil >= 0) return false
      if (reviewDueFilter === 'due-soon' && (daysUntil < 0 || daysUntil > 30)) return false
      if (reviewDueFilter === 'ok' && daysUntil <= 30) return false
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      const matchesName = policy.name.toLowerCase().includes(query)
      const matchesNotes = policy.notes?.toLowerCase().includes(query) || false
      if (!matchesName && !matchesNotes) return false
    }
    return true
  })

  // Sort policies
  filteredPolicies = [...filteredPolicies].sort((a, b) => {
    let aVal: any, bVal: any
    
    switch (sortField) {
      case 'name':
        aVal = a.name.toLowerCase()
        bVal = b.name.toLowerCase()
        break
      case 'status':
        aVal = a.status
        bVal = b.status
        break
      case 'nextReviewDue':
        aVal = a.nextReviewDueAt ? new Date(a.nextReviewDueAt).getTime() : 0
        bVal = b.nextReviewDueAt ? new Date(b.nextReviewDueAt).getTime() : 0
        break
      case 'lastReview':
        aVal = a.lastReviewAt ? new Date(a.lastReviewAt).getTime() : 0
        bVal = b.lastReviewAt ? new Date(b.lastReviewAt).getTime() : 0
        break
      default:
        aVal = a.name.toLowerCase()
        bVal = b.name.toLowerCase()
    }
    
    if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
    if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
    return 0
  })

  // Handle column sort
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  // Get review status
  const getReviewStatus = (nextReviewDueAt: string | null) => {
    if (!nextReviewDueAt) {
      return { label: 'Not Set', color: 'text-gray-600 dark:text-gray-400', bg: 'bg-gray-100 dark:bg-gray-900/20', icon: null }
    }
    const now = new Date()
    const due = new Date(nextReviewDueAt)
    const daysUntil = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    
    if (daysUntil < 0) return { label: 'Overdue', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900/20', icon: AlertCircle }
    if (daysUntil <= 30) return { label: 'Due Soon', color: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-100 dark:bg-yellow-900/20', icon: Clock }
    return { label: 'On Track', color: 'text-green-600 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-900/20', icon: CheckCircle }
  }

  // Get status color
  const getStatusColor = (status: PolicyStatus) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'in_review': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
      case 'drafting': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      case 'archived': return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }

  // Get status display name
  const getStatusDisplay = (status: PolicyStatus) => {
    switch (status) {
      case 'approved': return 'Approved'
      case 'in_review': return 'In Review'
      case 'drafting': return 'Drafting'
      case 'archived': return 'Archived'
      default: return status
    }
  }

  // Get risk color
  const getRiskColor = (risk: RiskLevel) => {
    switch (risk) {
      case 'high': return 'text-red-600 dark:text-red-400'
      case 'medium': return 'text-yellow-600 dark:text-yellow-400'
      case 'low': return 'text-green-600 dark:text-green-400'
      default: return 'text-gray-600 dark:text-gray-400'
    }
  }

  // Get risk display name
  const getRiskDisplay = (risk: RiskLevel) => {
    switch (risk) {
      case 'high': return 'High'
      case 'medium': return 'Medium'
      case 'low': return 'Low'
      default: return risk
    }
  }

  // Handle policy click
  const handlePolicyClick = (policy: Policy) => {
    setSelectedPolicy(policy)
    setShowDetailDrawer(true)
  }

  // Calculate policy health
  const policyHealth = {
    overdue: policies.filter(p => {
      const status = getReviewStatus(p.nextReviewDueAt)
      return status.label === 'Overdue'
    }).length,
    dueSoon: policies.filter(p => {
      const status = getReviewStatus(p.nextReviewDueAt)
      return status.label === 'Due Soon'
    }).length,
    upToDate: policies.filter(p => {
      const status = getReviewStatus(p.nextReviewDueAt)
      return status.label === 'On Track'
    }).length,
  }

  // Bulk selection handlers
  const togglePolicySelection = (policyId: string) => {
    const newSelected = new Set(selectedPolicyIds)
    if (newSelected.has(policyId)) {
      newSelected.delete(policyId)
    } else {
      newSelected.add(policyId)
    }
    setSelectedPolicyIds(newSelected)
    setShowBulkActions(newSelected.size > 0)
  }

  const toggleSelectAll = () => {
    if (selectedPolicyIds.size === filteredPolicies.length) {
      setSelectedPolicyIds(new Set())
      setShowBulkActions(false)
    } else {
      setSelectedPolicyIds(new Set(filteredPolicies.map(p => p.id)))
      setShowBulkActions(true)
    }
  }

  // Bulk actions
  const handleBulkStatusChange = (newStatus: PolicyStatus) => {
    const updated = policies.map(p => 
      selectedPolicyIds.has(p.id) 
        ? { ...p, status: newStatus, updatedAt: new Date().toISOString() }
        : p
    )
    savePolicies(updated)
    setSelectedPolicyIds(new Set())
    setShowBulkActions(false)
  }

  const handleBulkOwnerChange = (ownerType: 'internal' | 'client', ownerValue: string) => {
    const updated = policies.map(p => {
      if (!selectedPolicyIds.has(p.id)) return p
      if (ownerType === 'internal') {
        return { ...p, internalOwnerId: ownerValue, internalOwnerName: ownerValue, updatedAt: new Date().toISOString() }
      } else {
        return { ...p, clientOwnerName: ownerValue, updatedAt: new Date().toISOString() }
      }
    })
    savePolicies(updated)
    setSelectedPolicyIds(new Set())
    setShowBulkActions(false)
  }

  const handleBulkExport = () => {
    const selected = policies.filter(p => selectedPolicyIds.has(p.id))
    const csv = [
      ['Policy Name', 'Category', 'Status', 'Version', 'Next Review Due', 'Compliance Risk'].join(','),
      ...selected.map(p => [
        p.name,
        p.category,
        getStatusDisplay(p.status),
        `v${p.currentVersion}`,
        p.nextReviewDueAt ? new Date(p.nextReviewDueAt).toLocaleDateString() : '',
        getRiskDisplay(p.complianceRisk)
      ].join(','))
    ].join('\n')
    
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `policies-export-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-8">
        <button
            onClick={() => setActiveTab('policies')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'policies'
                ? 'border-[#035F9E] text-[#035F9E]'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Client Policies
        </button>
          <button
            onClick={() => setActiveTab('version-history')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'version-history'
                ? 'border-[#035F9E] text-[#035F9E]'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Version History
          </button>
        <button
            onClick={() => setActiveTab('notes')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'notes'
                ? 'border-[#035F9E] text-[#035F9E]'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Notes
        </button>
        </nav>
      </div>

      {/* Client Policies Tab */}
      {activeTab === 'policies' && (
        <div className="space-y-6">
          {/* Action Bar */}
          <div className="flex flex-wrap items-center gap-4">
            {!isClientViewer && (
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 bg-[#035F9E] hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Policy
              </button>
            )}
            
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="pl-10 pr-8 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                >
                  <option value="all">Category [All]</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
        </div>
              
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="all">Status [All]</option>
                <option value="drafting">Drafting</option>
                <option value="in_review">In Review</option>
                <option value="approved">Approved</option>
                <option value="archived">Archived</option>
              </select>
              
              <select
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="all">Owner [All]</option>
                <option value="internal">Internal</option>
                <option value="client">Client</option>
              </select>
              
              <select
                value={reviewDueFilter}
                onChange={(e) => setReviewDueFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="all">Review Due [All]</option>
                <option value="overdue">Overdue</option>
                <option value="due-soon">Due Soon</option>
                <option value="ok">On Track</option>
              </select>
            </div>
            
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search policy names, notes, or keywords..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          {/* Policy Health Overview */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 border-l-4 border-red-500">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded"></div>
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {policyHealth.overdue} Overdue Reviews
                </span>
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 border-l-4 border-yellow-500">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-yellow-500 rounded"></div>
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {policyHealth.dueSoon} Reviews Due in 30 Days
                </span>
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 border-l-4 border-green-500">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded"></div>
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {policyHealth.upToDate} Policies Up To Date
                </span>
              </div>
            </div>
          </div>

          {/* Bulk Actions Bar */}
          {showBulkActions && selectedPolicyIds.size > 0 && (
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 flex items-center justify-between">
              <span className="text-sm font-medium text-blue-900 dark:text-blue-300">
                {selectedPolicyIds.size} policy{selectedPolicyIds.size !== 1 ? 'ies' : 'y'} selected
              </span>
              <div className="flex items-center gap-2">
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      handleBulkStatusChange(e.target.value as PolicyStatus)
                      e.target.value = ''
                    }
                  }}
                  className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                >
                  <option value="">Change Status...</option>
                  <option value="drafting">Drafting</option>
                  <option value="in_review">In Review</option>
                  <option value="approved">Approved</option>
                  <option value="archived">Archived</option>
                </select>
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      const [type, value] = e.target.value.split(':')
                      if (type && value) {
                        handleBulkOwnerChange(type as 'internal' | 'client', value)
                        e.target.value = ''
                      }
                    }
                  }}
                  className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                >
                  <option value="">Change Owner...</option>
                  <optgroup label="Internal">
                    <option value="internal:Tim P.">Tim P.</option>
                    <option value="internal:Sara Cole">Sara Cole</option>
                    <option value="internal:Victor Aguhob">Victor Aguhob</option>
                  </optgroup>
                </select>
                <button
                  onClick={handleBulkExport}
                  className="px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                >
                  Export
                </button>
                <button
                  onClick={() => {
                    setSelectedPolicyIds(new Set())
                    setShowBulkActions(false)
                  }}
                  className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Policy Table */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full table-fixed">
                <colgroup>
                  <col className="w-10" />
                  <col className="w-32" />
                  <col className="w-24" />
                  <col className="w-20" />
                  <col className="w-16" />
                  <col className="w-20" />
                  <col className="w-24" />
                  <col className="w-28" />
                  <col className="w-20" />
                  <col className="w-20" />
                  <col className="w-16" />
                  <col className="w-12" />
                </colgroup>
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    <th className="px-2 py-2 w-10">
                      <button
                        onClick={toggleSelectAll}
                        className="p-0.5 hover:bg-gray-100 dark:hover:bg-gray-600 rounded"
                      >
                        {selectedPolicyIds.size === filteredPolicies.length && filteredPolicies.length > 0 ? (
                          <CheckSquare className="w-3.5 h-3.5 text-[#035F9E]" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-gray-400" />
                        )}
                      </button>
                    </th>
                    <th 
                      className="px-2 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                      onClick={() => handleSort('name')}
                    >
                      <div className="flex items-center gap-1">
                        <span className="truncate">Policy Name</span>
                        <ArrowUpDown className="w-3 h-3 flex-shrink-0" />
                      </div>
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      <span className="truncate">Category</span>
                    </th>
                    <th 
                      className="px-2 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                      onClick={() => handleSort('status')}
                    >
                      <div className="flex items-center gap-1">
                        <span className="truncate">Status</span>
                        <ArrowUpDown className="w-3 h-3 flex-shrink-0" />
                      </div>
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      <span className="truncate">Version</span>
                    </th>
                    <th 
                      className="px-2 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                      onClick={() => handleSort('lastReview')}
                    >
                      <div className="flex items-center gap-1">
                        <span className="truncate">Last Review</span>
                        <ArrowUpDown className="w-3 h-3 flex-shrink-0" />
                      </div>
                    </th>
                    <th 
                      className="px-2 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                      onClick={() => handleSort('nextReviewDue')}
                    >
                      <div className="flex items-center gap-1">
                        <span className="truncate">Next Review</span>
                        <ArrowUpDown className="w-3 h-3 flex-shrink-0" />
                      </div>
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      <span className="truncate">Owners</span>
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      <span className="truncate">Importance</span>
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      <span className="truncate">Risk</span>
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      <span className="truncate">Files</span>
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      <span className="truncate">⋯</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {filteredPolicies.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                        No policies found. Click "Add Policy" to create your first policy.
                      </td>
                    </tr>
                  ) : (
                    filteredPolicies.map((policy) => {
                      const reviewStatus = getReviewStatus(policy.nextReviewDueAt)
                      const StatusIcon = reviewStatus.icon
                      const isEditing = editingCell?.policyId === policy.id
                      
                      return (
                        <tr
              key={policy.id}
                          className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                        >
                          <td className="px-2 py-2" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                togglePolicySelection(policy.id)
                              }}
                              className="p-0.5 hover:bg-gray-100 dark:hover:bg-gray-600 rounded"
                            >
                              {selectedPolicyIds.has(policy.id) ? (
                                <CheckSquare className="w-3.5 h-3.5 text-[#035F9E]" />
                              ) : (
                                <Square className="w-3.5 h-3.5 text-gray-400" />
                              )}
                            </button>
                          </td>
                          <td 
                            className="px-2 py-2 text-xs font-medium text-gray-900 dark:text-white cursor-pointer truncate"
                            onClick={() => handlePolicyClick(policy)}
                            title={policy.name}
                          >
                            {policy.name}
                          </td>
                          <td className="px-2 py-2 text-xs text-gray-600 dark:text-gray-400 truncate" title={policy.category}>
                            {policy.category}
                          </td>
                          <td 
                            className="px-2 py-2"
                            onClick={(e) => {
                              e.stopPropagation()
                              if (isEditing && editingCell?.field === 'status') {
                                return
                              }
                              setEditingCell({ policyId: policy.id, field: 'status' })
                            }}
                          >
                            {isEditing && editingCell?.field === 'status' ? (
                              <select
                                autoFocus
                                value={policy.status}
                                onChange={(e) => {
                                  const updated = policies.map(p => 
                                    p.id === policy.id 
                                      ? { ...p, status: e.target.value as PolicyStatus, updatedAt: new Date().toISOString() }
                                      : p
                                  )
                                  savePolicies(updated)
                                  setEditingCell(null)
                                }}
                                onBlur={() => setEditingCell(null)}
                                className="w-full px-1 py-0.5 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700"
                              >
                                <option value="drafting">Drafting</option>
                                <option value="in_review">In Review</option>
                                <option value="approved">Approved</option>
                                <option value="archived">Archived</option>
                              </select>
                            ) : (
                              <span className={`px-1.5 py-0.5 text-xs font-medium rounded-full ${getStatusColor(policy.status)}`}>
                                {getStatusDisplay(policy.status)}
                              </span>
                            )}
                          </td>
                          <td className="px-2 py-2 text-xs text-gray-600 dark:text-gray-400">
                            v{policy.currentVersion}
                          </td>
                          <td className="px-2 py-2 text-xs text-gray-600 dark:text-gray-400">
                            {policy.lastReviewAt ? new Date(policy.lastReviewAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                          </td>
                          <td 
                            className="px-2 py-2"
                            onClick={(e) => {
                              e.stopPropagation()
                              if (isEditing && editingCell?.field === 'nextReviewDue') {
                                return
                              }
                              setEditingCell({ policyId: policy.id, field: 'nextReviewDue' })
                            }}
                          >
                            {isEditing && editingCell?.field === 'nextReviewDue' ? (
                              <input
                                type="date"
                                autoFocus
                                value={policy.nextReviewDueAt ? new Date(policy.nextReviewDueAt).toISOString().split('T')[0] : ''}
                                onChange={(e) => {
                                  const updated = policies.map(p => 
                                    p.id === policy.id 
                                      ? { ...p, nextReviewDueAt: e.target.value ? new Date(e.target.value).toISOString() : null, updatedAt: new Date().toISOString() }
                                      : p
                                  )
                                  savePolicies(updated)
                                  setEditingCell(null)
                                }}
                                onBlur={() => setEditingCell(null)}
                                className="w-full px-1 py-0.5 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700"
                              />
                            ) : (
                              <div className="flex items-center gap-1">
                                {StatusIcon && <StatusIcon className={`w-3 h-3 ${reviewStatus.color} flex-shrink-0`} />}
                                <span className={`text-xs ${reviewStatus.color} truncate`}>
                                  {policy.nextReviewDueAt ? new Date(policy.nextReviewDueAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                                </span>
              </div>
                            )}
                          </td>
                          <td 
                            className="px-2 py-2 text-xs text-gray-600 dark:text-gray-400"
                            onClick={(e) => {
                              e.stopPropagation()
                              if (isEditing && editingCell?.field === 'owners') {
                                return
                              }
                              setEditingCell({ policyId: policy.id, field: 'owners' })
                            }}
                          >
                            {isEditing && editingCell?.field === 'owners' ? (
                              <div className="space-y-1">
                                <input
                                  type="text"
                                  autoFocus
                                  placeholder="Internal"
                                  value={policy.internalOwnerName || ''}
                                  onChange={(e) => {
                                    const updated = policies.map(p => 
                                      p.id === policy.id 
                                        ? { ...p, internalOwnerName: e.target.value, internalOwnerId: e.target.value || null, updatedAt: new Date().toISOString() }
                                        : p
                                    )
                                    savePolicies(updated)
                                  }}
                                  onBlur={() => setEditingCell(null)}
                                  className="w-full px-1 py-0.5 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700"
                                />
                                <input
                                  type="text"
                                  placeholder="Client"
                                  value={policy.clientOwnerName || ''}
                                  onChange={(e) => {
                                    const updated = policies.map(p => 
                                      p.id === policy.id 
                                        ? { ...p, clientOwnerName: e.target.value || null, updatedAt: new Date().toISOString() }
                                        : p
                                    )
                                    savePolicies(updated)
                                  }}
                                  onBlur={() => setEditingCell(null)}
                                  className="w-full px-1 py-0.5 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700"
                                />
                              </div>
                            ) : (
                              <div className="space-y-0.5">
                                {policy.internalOwnerName && (
                                  <div className="text-xs truncate">I: {policy.internalOwnerName}</div>
                                )}
                                {policy.clientOwnerName && (
                                  <div className="text-xs truncate">C: {policy.clientOwnerName}</div>
                                )}
                                {!policy.internalOwnerName && !policy.clientOwnerName && <span className="text-xs">—</span>}
                              </div>
                            )}
                          </td>
                          <td 
                            className="px-2 py-2"
                            onClick={(e) => {
                              e.stopPropagation()
                              if (isEditing && editingCell?.field === 'importance') {
                                return
                              }
                              setEditingCell({ policyId: policy.id, field: 'importance' })
                            }}
                          >
                            {isEditing && editingCell?.field === 'importance' ? (
                              <select
                                autoFocus
                                value={policy.importance}
                                onChange={(e) => {
                                  const updated = policies.map(p => 
                                    p.id === policy.id 
                                      ? { ...p, importance: e.target.value as RiskLevel, updatedAt: new Date().toISOString() }
                                      : p
                                  )
                                  savePolicies(updated)
                                  setEditingCell(null)
                                }}
                                onBlur={() => setEditingCell(null)}
                                className="w-full px-1 py-0.5 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700"
                              >
                                <option value="high">High</option>
                                <option value="medium">Medium</option>
                                <option value="low">Low</option>
                              </select>
                            ) : (
                              <span className={`text-xs font-medium ${getRiskColor(policy.importance)}`}>
                                {getRiskDisplay(policy.importance)}
                </span>
                            )}
                          </td>
                          <td 
                            className="px-2 py-2"
                            onClick={(e) => {
                              e.stopPropagation()
                              if (isEditing && editingCell?.field === 'complianceRisk') {
                                return
                              }
                              setEditingCell({ policyId: policy.id, field: 'complianceRisk' })
                            }}
                          >
                            {isEditing && editingCell?.field === 'complianceRisk' ? (
                              <select
                                autoFocus
                                value={policy.complianceRisk}
                                onChange={(e) => {
                                  const updated = policies.map(p => 
                                    p.id === policy.id 
                                      ? { ...p, complianceRisk: e.target.value as RiskLevel, updatedAt: new Date().toISOString() }
                                      : p
                                  )
                                  savePolicies(updated)
                                  setEditingCell(null)
                                }}
                                onBlur={() => setEditingCell(null)}
                                className="w-full px-1 py-0.5 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700"
                              >
                                <option value="high">High</option>
                                <option value="medium">Medium</option>
                                <option value="low">Low</option>
                              </select>
                            ) : (
                              <span className={`text-xs font-medium ${getRiskColor(policy.complianceRisk)}`}>
                                {getRiskDisplay(policy.complianceRisk)}
                </span>
                            )}
                          </td>
                          <td className="px-2 py-2 text-xs text-gray-600 dark:text-gray-400">
                            {policy.attachmentsCount > 0 ? (
                              <span className="flex items-center gap-1">
                                <FileText className="w-3 h-3" />
                                {policy.attachmentsCount}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-2 py-2" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                // Menu actions can be added here
                              }}
                              className="p-0.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                            >
                              <MoreVertical className="w-3.5 h-3.5 text-gray-400" />
                            </button>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Version History Tab */}
      {activeTab === 'version-history' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Policy</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Version</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Updated By</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Change Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {policies.flatMap(policy => 
                  policy.versions.map(version => ({
                    ...version,
                    policyName: policy.name
                  }))
                ).sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                      No version history available.
                    </td>
                  </tr>
                ) : (
                  policies.flatMap(policy => 
                    policy.versions.map(version => ({
                      ...version,
                      policyName: policy.name
                    }))
                  ).sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()).map((version, idx) => (
                    <tr key={`${version.policyId}-${version.version}-${idx}`} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">
                        {version.policyName}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        v{version.version}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        {new Date(version.uploadedAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        {version.uploadedByName || 'Unknown'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        {version.changeSummary || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Notes Tab */}
      {activeTab === 'notes' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Internal Notes</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Freeform notes for this Policies & Procedures module.
            </p>
          </div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={isClientViewer}
            rows={12}
            className={`w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none ${
              isClientViewer ? 'bg-gray-100 dark:bg-gray-900 cursor-not-allowed opacity-60' : ''
            }`}
            placeholder="Enter your notes here..."
          />
          <div className="mt-4 flex items-center justify-between">
            {!isClientViewer && (
              <button
                onClick={saveNotes}
                className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors"
              >
                Save Notes
              </button>
            )}
            {notesSaved && (
              <span className="text-sm text-green-600 dark:text-green-400">Notes saved!</span>
            )}
          </div>
        </div>
      )}

      {/* Policy Detail Drawer */}
      {showDetailDrawer && selectedPolicy && (
        <PolicyDetailDrawer
          policy={selectedPolicy}
          onClose={() => {
            setShowDetailDrawer(false)
            setSelectedPolicy(null)
          }}
          onUpdate={(updatedPolicy) => {
            const updated = policies.map(p => p.id === updatedPolicy.id ? updatedPolicy : p)
            savePolicies(updated)
            setSelectedPolicy(updatedPolicy)
          }}
          onArchive={() => {
            const updated = policies.map(p => 
              p.id === selectedPolicy.id 
                ? { ...p, status: 'archived' as PolicyStatus, updatedAt: new Date().toISOString() }
                : p
            )
            savePolicies(updated)
            setShowDetailDrawer(false)
            setSelectedPolicy(null)
          }}
        />
      )}

      {/* Add Policy Modal */}
      {showAddModal && (
        <AddPolicyModal
          clientId={clientId || ''}
          onClose={() => setShowAddModal(false)}
          onSave={(newPolicy) => {
            savePolicies([...policies, newPolicy])
            setShowAddModal(false)
          }}
        />
      )}
    </div>
  )
}

// Policy Detail Drawer Component
function PolicyDetailDrawer({ 
  policy, 
  onClose, 
  onUpdate,
  onArchive
}: { 
  policy: Policy
  onClose: () => void
  onUpdate: (policy: Policy) => void
  onArchive: () => void
}) {
  const [notes, setNotes] = useState(policy.notes || '')
  const [showEditModal, setShowEditModal] = useState(false)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showMoreMenu, setShowMoreMenu] = useState(false)

  const getReviewStatus = (nextReviewDueAt: string | null) => {
    if (!nextReviewDueAt) {
      return { label: 'Not Set', color: 'text-gray-600 dark:text-gray-400', bg: 'bg-gray-100 dark:bg-gray-900/20', icon: null }
    }
    const now = new Date()
    const due = new Date(nextReviewDueAt)
    const daysUntil = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    
    if (daysUntil < 0) return { label: 'Overdue', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900/20', icon: AlertCircle }
    if (daysUntil <= 30) return { label: 'Due Soon', color: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-100 dark:bg-yellow-900/20', icon: Clock }
    return { label: 'On Track', color: 'text-green-600 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-900/20', icon: CheckCircle }
  }

  const getRiskColor = (risk: RiskLevel) => {
    switch (risk) {
      case 'high': return 'text-red-600 dark:text-red-400'
      case 'medium': return 'text-yellow-600 dark:text-yellow-400'
      case 'low': return 'text-green-600 dark:text-green-400'
      default: return 'text-gray-600 dark:text-gray-400'
    }
  }

  const getRiskDisplay = (risk: RiskLevel) => {
    switch (risk) {
      case 'high': return 'High'
      case 'medium': return 'Medium'
      case 'low': return 'Low'
      default: return risk
    }
  }

  const getStatusDisplay = (status: PolicyStatus) => {
    switch (status) {
      case 'approved': return 'Approved'
      case 'in_review': return 'In Review'
      case 'drafting': return 'Drafting'
      case 'archived': return 'Archived'
      default: return status
    }
  }

  const getReviewFrequencyDisplay = (freq: ReviewFrequency) => {
    switch (freq) {
      case 'annual': return 'Annual'
      case 'semiannual': return 'Semiannual'
      case 'custom': return 'Custom'
      default: return freq
    }
  }

  const reviewStatus = getReviewStatus(policy.nextReviewDueAt)
  const StatusIcon = reviewStatus.icon

  const handleNotesSave = () => {
    onUpdate({ ...policy, notes: notes || null, updatedAt: new Date().toISOString() })
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex">
      <div className="ml-auto w-full max-w-2xl bg-white dark:bg-gray-800 h-full overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{policy.name}</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowEditModal(true)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <Edit className="w-4 h-4" />
              Edit Policy
            </button>
            <button
              onClick={() => setShowUploadModal(true)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <Upload className="w-4 h-4" />
              Upload New Version
            </button>
            <div className="relative">
              <button
                onClick={() => setShowMoreMenu(!showMoreMenu)}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <MoreVertical className="w-5 h-5" />
              </button>
              {showMoreMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-700 rounded-lg shadow-lg border border-gray-200 dark:border-gray-600 z-10">
                  <button
                    onClick={() => {
                      if (confirm('Are you sure you want to archive this policy?')) {
                        onArchive()
                        setShowMoreMenu(false)
                      }
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600"
                  >
                    Archive
                  </button>
                </div>
              )}
            </div>
            <button
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              onClick={onClose}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Snapshot Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">SNAPSHOT</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Status:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">{getStatusDisplay(policy.status)}</span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Category:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">{policy.category}</span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Importance:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">{getRiskDisplay(policy.importance)}</span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Version:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">v{policy.currentVersion}</span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Last Updated:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {policy.versions.length > 0 && policy.versions[0]?.uploadedAt ? new Date(policy.versions[0].uploadedAt).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Review Frequency:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">{getReviewFrequencyDisplay(policy.reviewFrequency)}</span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Next Review Due:</span>
                <div className="mt-1 flex items-center gap-2">
                  {StatusIcon && <StatusIcon className={`w-4 h-4 ${reviewStatus.color}`} />}
                  <span className={`text-sm font-medium ${reviewStatus.color}`}>
                    {policy.nextReviewDueAt ? new Date(policy.nextReviewDueAt).toLocaleDateString() : 'Not Set'} ({reviewStatus.label})
                  </span>
                </div>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Compliance Risk:</span>
                <span className={`ml-2 text-sm font-medium ${getRiskColor(policy.complianceRisk)}`}>
                  {getRiskDisplay(policy.complianceRisk)}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Internal Owner:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {policy.internalOwnerName || 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Client Owner:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {policy.clientOwnerName || 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Notes Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">NOTES</h3>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={handleNotesSave}
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
              placeholder="Editable Notes for this policy..."
            />
          </div>

          {/* Version History */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">FILE & VERSION HISTORY</h3>
            <div className="space-y-3">
              {policy.versions.sort((a, b) => b.version - a.version).map((version) => (
                <div key={version.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          v{version.version} {version.version === policy.currentVersion && '(current)'}
                        </span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          - {new Date(version.uploadedAt).toLocaleDateString()} - {version.uploadedByName || 'Unknown'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{version.changeSummary || 'No summary provided'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    {version.fileUrl && (
                      <>
                        <button className="flex items-center gap-1 px-3 py-1 text-sm text-[#035F9E] hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded">
                          <Eye className="w-4 h-4" />
                          Preview
                        </button>
                        <button className="flex items-center gap-1 px-3 py-1 text-sm text-[#035F9E] hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded">
                          <Download className="w-4 h-4" />
                          Download
                        </button>
                      </>
                    )}
              </div>
            </div>
          ))}
              {policy.versions.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400 italic">No versions uploaded yet</p>
              )}
            </div>
          </div>

          {/* Linked Items */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">LINKED ITEMS</h3>
            <div className="space-y-3">
              {policy.linkedTasks && policy.linkedTasks.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Linked Tasks</h4>
                  <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 dark:text-gray-400">
                    {policy.linkedTasks.map((task, idx) => (
                      <li key={idx}>{task}</li>
                    ))}
                  </ul>
        </div>
      )}
              {policy.linkedTrainings && policy.linkedTrainings.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Linked Trainings</h4>
                  <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 dark:text-gray-400">
                    {policy.linkedTrainings.map((training, idx) => (
                      <li key={idx}>{training}</li>
                    ))}
                  </ul>
                </div>
              )}
              {policy.linkedExams && policy.linkedExams.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Linked Exams / Audit Findings</h4>
                  <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 dark:text-gray-400">
                    {policy.linkedExams.map((exam, idx) => (
                      <li key={idx}>{exam}</li>
                    ))}
                  </ul>
                </div>
              )}
              {(!policy.linkedTasks || policy.linkedTasks.length === 0) &&
               (!policy.linkedTrainings || policy.linkedTrainings.length === 0) &&
               (!policy.linkedExams || policy.linkedExams.length === 0) && (
                <p className="text-sm text-gray-500 dark:text-gray-400 italic">No linked items</p>
              )}
            </div>
          </div>
        </div>

        {/* Upload New Version Modal */}
        {showUploadModal && (
          <UploadVersionModal
            policy={policy}
            onClose={() => setShowUploadModal(false)}
            onUpload={(newVersion) => {
              const updatedVersions = [...policy.versions, newVersion]
              const updatedPolicy: Policy = {
                ...policy,
                currentVersion: newVersion.version,
                updatedAt: new Date().toISOString(),
                versions: updatedVersions,
                attachmentsCount: policy.attachmentsCount + 1
              }
              onUpdate(updatedPolicy)
              setShowUploadModal(false)
            }}
          />
        )}
      </div>
    </div>
  )
}

// Upload New Version Modal Component
function UploadVersionModal({
  policy,
  onClose,
  onUpload
}: {
  policy: Policy
  onClose: () => void
  onUpload: (version: PolicyVersion) => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [changeSummary, setChangeSummary] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) {
      alert('Please select a file to upload')
      return
    }

    const newVersion: PolicyVersion = {
      id: `version-${Date.now()}`,
      policyId: policy.id,
      version: policy.currentVersion + 1,
      fileName: file.name,
      fileUrl: URL.createObjectURL(file),
      uploadedAt: new Date().toISOString(),
      uploadedByUserId: 'current-user', // Replace with actual user ID
      uploadedByName: 'Current User', // Replace with actual user
      changeSummary: changeSummary || null
    }

    onUpload(newVersion)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Upload New Version</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Upload File *
            </label>
            <input
              type="file"
              required
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Change Summary
            </label>
            <textarea
              value={changeSummary}
              onChange={(e) => setChangeSummary(e.target.value)}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
              placeholder="Brief summary of changes in this version..."
            />
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              Upload Version {policy.currentVersion + 1}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Add Policy Modal Component
function AddPolicyModal({
  clientId,
  onClose,
  onSave
}: {
  clientId: string
  onClose: () => void
  onSave: (policy: Policy) => void
}) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('')
  const [useCustomPolicy, setUseCustomPolicy] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    status: 'Drafting' as 'Drafting' | 'In Review' | 'Approved' | 'Archived',
    importance: 'Medium' as 'High' | 'Medium' | 'Low',
    internalOwner: '',
    clientOwner: '',
    reviewFrequency: 'Annual' as 'Annual' | 'Semiannual' | 'Custom',
    effectiveDate: '',
    nextReviewDue: '',
    changeSummary: '',
    notes: '',
    file: null as File | null
  })

  // Get unique categories from templates
  const categories = getPolicyCategories()

  // Handle template selection
  const handleTemplateChange = (templateId: string) => {
    if (templateId === 'custom') {
      setUseCustomPolicy(true)
      setSelectedTemplateId('')
      setFormData(prev => ({
        ...prev,
        name: '',
        category: '',
        reviewFrequency: 'Annual'
      }))
    } else {
      setUseCustomPolicy(false)
      setSelectedTemplateId(templateId)
      const template = policyTemplates.find(t => t.id === templateId)
      if (template) {
        setFormData(prev => ({
          ...prev,
          name: template.name,
          category: template.category,
          reviewFrequency: template.default_review_frequency === 'annual' 
            ? 'Annual' 
            : template.default_review_frequency === 'semiannual'
            ? 'Semiannual'
            : 'Custom'
        }))
      }
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    // Calculate next review due if not set
    let nextReviewDueAt = formData.nextReviewDue
    if (!nextReviewDueAt && formData.effectiveDate) {
      const effective = new Date(formData.effectiveDate)
      const reviewFreq = formData.reviewFrequency === 'Annual' ? 'annual' : formData.reviewFrequency === 'Semiannual' ? 'semiannual' : 'custom'
      const monthsToAdd = reviewFreq === 'annual' ? 12 : reviewFreq === 'semiannual' ? 6 : 12
      const next = new Date(effective)
      next.setMonth(next.getMonth() + monthsToAdd)
      nextReviewDueAt = next.toISOString().split('T')[0] ?? ''
    }

    const now = new Date().toISOString()
    const reviewFreq: ReviewFrequency = formData.reviewFrequency === 'Annual' ? 'annual' : formData.reviewFrequency === 'Semiannual' ? 'semiannual' : 'custom'
    const status: PolicyStatus = formData.status === 'Drafting' ? 'drafting' : formData.status === 'In Review' ? 'in_review' : formData.status === 'Approved' ? 'approved' : 'archived'
    const importance: RiskLevel = formData.importance === 'High' ? 'high' : formData.importance === 'Medium' ? 'medium' : 'low'

    const newPolicy: Policy = {
      id: `policy-${Date.now()}`,
      clientId: clientId,
      name: formData.name,
      category: formData.category,
      status: status,
      importance: importance,
      currentVersion: 1,
      lastReviewAt: null,
      nextReviewDueAt: nextReviewDueAt ? new Date(nextReviewDueAt).toISOString() : null,
      internalOwnerId: formData.internalOwner || null,
      internalOwnerName: formData.internalOwner || undefined,
      clientOwnerName: formData.clientOwner || null,
      complianceRisk: 'medium', // Default, can be calculated later
      attachmentsCount: formData.file ? 1 : 0,
      notes: formData.notes || null,
      createdAt: now,
      updatedAt: now,
      reviewFrequency: reviewFreq,
      effectiveDate: formData.effectiveDate ? new Date(formData.effectiveDate).toISOString() : null,
      versions: formData.file ? [{
        id: `version-${Date.now()}`,
        policyId: `policy-${Date.now()}`,
        version: 1,
        fileName: formData.file.name,
        fileUrl: URL.createObjectURL(formData.file),
        uploadedAt: now,
        uploadedByUserId: 'current-user', // Replace with actual user ID
        uploadedByName: 'Current User', // Replace with actual user
        changeSummary: formData.changeSummary || 'Initial creation'
      }] : [],
      linkedTasks: [],
      linkedTrainings: [],
      linkedExams: []
    }

    onSave(newPolicy)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">ADD POLICY</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select Policy Template *
            </label>
            <select
              required
              value={selectedTemplateId || (useCustomPolicy ? 'custom' : '')}
              onChange={(e) => handleTemplateChange(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="">Select a policy template...</option>
              <optgroup label="Mortgage Origination & Compliance">
                {policyTemplates.filter(t => t.category === 'Mortgage Origination & Compliance').map(template => (
                  <option key={template.id} value={template.id}>
                    {template.name} {template.is_core && '★'}
                  </option>
                ))}
              </optgroup>
              <optgroup label="BSA/AML & Financial Crimes">
                {policyTemplates.filter(t => t.category === 'BSA/AML & Financial Crimes').map(template => (
                  <option key={template.id} value={template.id}>
                    {template.name} {template.is_core && '★'}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Licensing & Regulatory Governance">
                {policyTemplates.filter(t => t.category === 'Licensing & Regulatory Governance').map(template => (
                  <option key={template.id} value={template.id}>
                    {template.name} {template.is_core && '★'}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Information Security & Privacy">
                {policyTemplates.filter(t => t.category === 'Information Security & Privacy').map(template => (
                  <option key={template.id} value={template.id}>
                    {template.name} {template.is_core && '★'}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Marketing & Communications">
                {policyTemplates.filter(t => t.category === 'Marketing & Communications').map(template => (
                  <option key={template.id} value={template.id}>
                    {template.name} {template.is_core && '★'}
                  </option>
                ))}
              </optgroup>
              <optgroup label="HR / Personnel">
                {policyTemplates.filter(t => t.category === 'HR / Personnel').map(template => (
                  <option key={template.id} value={template.id}>
                    {template.name} {template.is_core && '★'}
                  </option>
                ))}
              </optgroup>
              <option value="custom">--- Create Custom Policy ---</option>
            </select>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              ★ indicates core policies
            </p>
          </div>

          {useCustomPolicy && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Policy Name *
              </label>
              <input
                type="text"
                required={useCustomPolicy}
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder="Enter custom policy name"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Category *
              </label>
              {useCustomPolicy ? (
                <select
                  required
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Select Category</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  readOnly
                  value={formData.category}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300 cursor-not-allowed"
                />
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status *
              </label>
              <select
                required
                value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as 'Drafting' | 'In Review' | 'Approved' | 'Archived' })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="Drafting">Drafting</option>
                <option value="In Review">In Review</option>
                <option value="Approved">Approved</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Importance Level *
              </label>
              <div className="flex gap-4">
                {(['High', 'Medium', 'Low'] as const).map(level => (
                  <label key={level} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="importance"
                      value={level}
                      checked={formData.importance === level}
                      onChange={(e) => setFormData({ ...formData, importance: e.target.value as 'High' | 'Medium' | 'Low' })}
                      className="text-[#035F9E] focus:ring-[#035F9E]"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{level}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Review Frequency *
              </label>
              <div className="flex gap-4">
                {(['Annual', 'Semiannual', 'Custom'] as const).map(freq => (
                  <label key={freq} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="reviewFrequency"
                      value={freq}
                      checked={formData.reviewFrequency === freq}
                      onChange={(e) => setFormData({ ...formData, reviewFrequency: e.target.value as 'Annual' | 'Semiannual' | 'Custom' })}
                      className="text-[#035F9E] focus:ring-[#035F9E]"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{freq}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Internal Owner
              </label>
              <select
                value={formData.internalOwner}
                onChange={(e) => setFormData({ ...formData, internalOwner: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="">Select User</option>
                <option value="Tim P.">Tim P.</option>
                <option value="Sara Cole">Sara Cole</option>
                <option value="Victor Aguhob">Victor Aguhob</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Client Owner
              </label>
              <input
                type="text"
                value={formData.clientOwner}
                onChange={(e) => setFormData({ ...formData, clientOwner: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder="Enter client owner name"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Effective Date *
              </label>
              <input
                type="date"
                required
                value={formData.effectiveDate}
                onChange={(e) => setFormData({ ...formData, effectiveDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Next Review Due
              </label>
              <input
                type="date"
                value={formData.nextReviewDue}
                onChange={(e) => setFormData({ ...formData, nextReviewDue: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Auto-calculated from Effective Date + Frequency (editable)
              </p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Upload Version 1 File
            </label>
            <input
              type="file"
              onChange={(e) => setFormData({ ...formData, file: e.target.files?.[0] || null })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Change Summary
            </label>
            <input
              type="text"
              value={formData.changeSummary}
              onChange={(e) => setFormData({ ...formData, changeSummary: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              placeholder="Brief summary of changes"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
              placeholder="Additional notes..."
            />
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              Create Policy
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
