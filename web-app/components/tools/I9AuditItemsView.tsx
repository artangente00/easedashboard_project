'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Filter, Eye, Trash2, FileCheck, Clock, CheckCircle, AlertCircle, X, User } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface I9AuditItem {
  id: string
  employee_name: string
  employee_ssn_last4: string | null
  hire_date: string
  termination_date: string | null
  review_status: 'NOT_STARTED' | 'IN_REVIEW' | 'CLEAN' | 'ISSUES_FOUND' | 'CORRECTED'
  assigned_reviewer: {
    id: string
    first_name: string | null
    last_name: string | null
    email: string
  } | null
  review_completed_at: string | null
  _count?: {
    issues: number
  }
}

interface I9AuditItemsViewProps {
  auditId: string
  clientId: string
  onItemClick?: (itemId: string) => void
}

const reviewStatusColors = {
  NOT_STARTED: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
  IN_REVIEW: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  CLEAN: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  ISSUES_FOUND: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  CORRECTED: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
}

const reviewStatusIcons = {
  NOT_STARTED: Clock,
  IN_REVIEW: Eye,
  CLEAN: CheckCircle,
  ISSUES_FOUND: AlertCircle,
  CORRECTED: FileCheck,
}

export default function I9AuditItemsView({ auditId, clientId, onItemClick }: I9AuditItemsViewProps) {
  const router = useRouter()
  const [items, setItems] = useState<I9AuditItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [reviewStatusFilter, setReviewStatusFilter] = useState<string>('All')
  const [showAddModal, setShowAddModal] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [availableUsers, setAvailableUsers] = useState<Array<{ id: string; first_name: string | null; last_name: string | null; email: string }>>([])
  const [availablePeople, setAvailablePeople] = useState<Array<{ id: string; full_name: string }>>([])

  const [newItem, setNewItem] = useState({
    employeeId: '',
    employeeName: '',
    employeeSsnLast4: '',
    hireDate: '',
    terminationDate: '',
    i9FormVersion: '',
    i9DocumentUrl: '',
    i9Location: '',
    assignedReviewerId: '',
  })

  useEffect(() => {
    loadItems()
    loadUsers()
    loadPeople()
  }, [auditId, reviewStatusFilter])

  const loadItems = async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      if (reviewStatusFilter !== 'All') {
        params.append('reviewStatus', reviewStatusFilter)
      }

      const response = await fetch(`/api/i9-audits/${auditId}/items?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setItems(data.items || [])
      }
    } catch (error) {
      console.error('Error loading items:', error)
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

  const handleAddItem = async () => {
    if (!newItem.employeeName || !newItem.hireDate) {
      alert('Employee name and hire date are required')
      return
    }

    try {
      const response = await fetch(`/api/i9-audits/${auditId}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: newItem.employeeId || null,
          employeeName: newItem.employeeName,
          employeeSsnLast4: newItem.employeeSsnLast4 || null,
          hireDate: newItem.hireDate,
          terminationDate: newItem.terminationDate || null,
          i9FormVersion: newItem.i9FormVersion || null,
          i9DocumentUrl: newItem.i9DocumentUrl || null,
          i9Location: newItem.i9Location || null,
          assignedReviewerId: newItem.assignedReviewerId || null,
        }),
      })

      if (response.ok) {
        setShowAddModal(false)
        setNewItem({
          employeeId: '',
          employeeName: '',
          employeeSsnLast4: '',
          hireDate: '',
          terminationDate: '',
          i9FormVersion: '',
          i9DocumentUrl: '',
          i9Location: '',
          assignedReviewerId: '',
        })
        loadItems()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to add item')
      }
    } catch (error) {
      console.error('Error adding item:', error)
      alert('Failed to add item')
    }
  }

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('Are you sure you want to delete this I-9 item?')) return

    try {
      const response = await fetch(`/api/i9-audits/${auditId}/items/${itemId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        loadItems()
      } else {
        alert('Failed to delete item')
      }
    } catch (error) {
      console.error('Error deleting item:', error)
      alert('Failed to delete item')
    }
  }

  const handleItemClick = (itemId: string) => {
    if (onItemClick) {
      onItemClick(itemId)
    } else {
      router.push(`/clients/${clientId}/i9-audits/${auditId}/items/${itemId}/review`)
    }
  }

  const filteredItems = items.filter((item) => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      return (
        item.employee_name.toLowerCase().includes(searchLower) ||
        item.employee_ssn_last4?.toLowerCase().includes(searchLower) ||
        item.assigned_reviewer?.first_name?.toLowerCase().includes(searchLower) ||
        item.assigned_reviewer?.last_name?.toLowerCase().includes(searchLower)
      )
    }
    return true
  })

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString()
  }

  const formatReviewerName = (reviewer: I9AuditItem['assigned_reviewer']) => {
    if (!reviewer) return 'N/A'
    if (reviewer.first_name || reviewer.last_name) {
      return `${reviewer.first_name || ''} ${reviewer.last_name || ''}`.trim()
    }
    return reviewer.email
  }

  const stats = {
    total: items.length,
    notStarted: items.filter(i => i.review_status === 'NOT_STARTED').length,
    inReview: items.filter(i => i.review_status === 'IN_REVIEW').length,
    clean: items.filter(i => i.review_status === 'CLEAN').length,
    issuesFound: items.filter(i => i.review_status === 'ISSUES_FOUND').length,
    corrected: items.filter(i => i.review_status === 'CORRECTED').length,
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">I-9 Audit Items</h3>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add I-9 Item
        </button>
      </div>

      {/* Stats */}
      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 grid grid-cols-2 md:grid-cols-6 gap-4 text-sm">
        <div>
          <span className="text-gray-600 dark:text-gray-400">Total:</span>
          <span className="ml-2 font-semibold">{stats.total}</span>
        </div>
        <div>
          <span className="text-gray-600 dark:text-gray-400">Not Started:</span>
          <span className="ml-2 font-semibold">{stats.notStarted}</span>
        </div>
        <div>
          <span className="text-gray-600 dark:text-gray-400">In Review:</span>
          <span className="ml-2 font-semibold">{stats.inReview}</span>
        </div>
        <div>
          <span className="text-gray-600 dark:text-gray-400">Clean:</span>
          <span className="ml-2 font-semibold text-green-600">{stats.clean}</span>
        </div>
        <div>
          <span className="text-gray-600 dark:text-gray-400">Issues:</span>
          <span className="ml-2 font-semibold text-red-600">{stats.issuesFound}</span>
        </div>
        <div>
          <span className="text-gray-600 dark:text-gray-400">Corrected:</span>
          <span className="ml-2 font-semibold text-yellow-600">{stats.corrected}</span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search by name, SSN last 4, reviewer..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={reviewStatusFilter}
              onChange={(e) => setReviewStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="All">All Statuses</option>
              <option value="NOT_STARTED">Not Started</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="CLEAN">Clean</option>
              <option value="ISSUES_FOUND">Issues Found</option>
              <option value="CORRECTED">Corrected</option>
            </select>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-600"
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
          </div>
        </div>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Add I-9 Item</h4>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Employee Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newItem.employeeName}
                    onChange={(e) => setNewItem({ ...newItem, employeeName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Link to Employee (optional)
                  </label>
                  <select
                    value={newItem.employeeId}
                    onChange={(e) => {
                      const selected = availablePeople.find(p => p.id === e.target.value)
                      setNewItem({
                        ...newItem,
                        employeeId: e.target.value,
                        employeeName: selected ? selected.full_name : newItem.employeeName,
                      })
                    }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="">Select employee...</option>
                    {availablePeople.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    SSN Last 4
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={newItem.employeeSsnLast4}
                    onChange={(e) => setNewItem({ ...newItem, employeeSsnLast4: e.target.value.replace(/\D/g, '') })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="1234"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Hire Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={newItem.hireDate}
                    onChange={(e) => setNewItem({ ...newItem, hireDate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Termination Date (optional)
                </label>
                <input
                  type="date"
                  value={newItem.terminationDate}
                  onChange={(e) => setNewItem({ ...newItem, terminationDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    I-9 Form Version
                  </label>
                  <input
                    type="text"
                    value={newItem.i9FormVersion}
                    onChange={(e) => setNewItem({ ...newItem, i9FormVersion: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="11/14/2016"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Assigned Reviewer
                  </label>
                  <select
                    value={newItem.assignedReviewerId}
                    onChange={(e) => setNewItem({ ...newItem, assignedReviewerId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="">Select reviewer...</option>
                    {availableUsers.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.first_name} {user.last_name} ({user.email})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  I-9 Location
                </label>
                <input
                  type="text"
                  value={newItem.i9Location}
                  onChange={(e) => setNewItem({ ...newItem, i9Location: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="File cabinet location, folder, etc."
                />
              </div>
              <div className="flex gap-2 pt-4">
                <button
                  onClick={handleAddItem}
                  className="flex-1 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg"
                >
                  Add Item
                </button>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      {isLoading ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
          <FileCheck className="w-16 h-16 text-gray-400 mx-auto mb-4 animate-pulse" />
          <p className="text-gray-600 dark:text-gray-400">Loading items...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
          <User className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400 mb-2">No I-9 items found.</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Your First I-9 Item
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Employee Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Hire Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Review Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Issues
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Assigned Reviewer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Completed
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredItems.map((item) => {
                  const StatusIcon = reviewStatusIcons[item.review_status]
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                      onClick={() => handleItemClick(item.id)}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {item.employee_name}
                        </div>
                        {item.employee_ssn_last4 && (
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            SSN: ••••{item.employee_ssn_last4}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {formatDate(item.hire_date)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${reviewStatusColors[item.review_status]}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {item.review_status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {item._count?.issues || 0}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {formatReviewerName(item.assigned_reviewer)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {formatDate(item.review_completed_at)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleItemClick(item.id)}
                            className="text-[#035F9E] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                            title="Review"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item.id)}
                            className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                            title="Delete"
                          >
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
        </div>
      )}
    </div>
  )
}



