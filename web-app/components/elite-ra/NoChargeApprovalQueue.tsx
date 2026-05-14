'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  CheckCircle, XCircle, FileText, Clock, X, AlertTriangle, ShieldAlert,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { SERVICE_ORDER_FILING_TYPE_LABELS } from '@/lib/constants/filing-types'

// ── Constants ──────────────────────────────────────────────────────

const FILING_TYPE_LABELS = SERVICE_ORDER_FILING_TYPE_LABELS

const MANAGER_APPROVAL_LIMIT = 500

// ── Types ──────────────────────────────────────────────────────────

interface ServiceOrder {
  id: string
  client_id: string
  client_name?: string
  entity_name: string
  entity_type: string
  filing_type: string
  jurisdiction_code: string
  jurisdiction_name: string
  status: string
  requires_approval: boolean
  discount_amount?: number
  discount_billing_code?: string
  total_amount: number
  state_fee: number
  elite_fee: number
  notes?: string | null
  internal_notes?: string | null
  created_by?: string | null
  created_at: string
  updated_at?: string
}

interface PaginatedResponse {
  items: ServiceOrder[]
  total: number
  page: number
  per_page: number
  total_pages: number
}

// ── Helpers ────────────────────────────────────────────────────────

type ApprovalRole = 'director' | 'manager' | 'none'

function getApprovalRole(userRole?: string): ApprovalRole {
  if (!userRole) return 'none'
  const r = userRole.toLowerCase()
  if (r === 'super_admin' || r === 'admin') return 'director'
  if (r === 'team_member' || r === 'compliance_officer') return 'manager'
  return 'none'
}

function canApproveOrder(approvalRole: ApprovalRole, discountAmount?: number): boolean {
  if (approvalRole === 'director') return true
  if (approvalRole === 'manager') {
    return (discountAmount ?? 0) <= MANAGER_APPROVAL_LIMIT
  }
  return false
}

function getApprovalBadge(discountAmount?: number): { label: string; color: string; bg: string } {
  if ((discountAmount ?? 0) > MANAGER_APPROVAL_LIMIT) {
    return { label: 'Director Approval Required', color: 'text-red-700 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900/20' }
  }
  return { label: 'Manager Approval', color: 'text-amber-700 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/20' }
}

// ── Component ──────────────────────────────────────────────────────

export default function NoChargeApprovalQueue() {
  const { user } = useAuth()
  const approvalRole = getApprovalRole(user?.role)

  const [pendingData, setPendingData] = useState<PaginatedResponse | null>(null)
  const [recentData, setRecentData] = useState<ServiceOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  // Reject modal
  const [rejectOrderId, setRejectOrderId] = useState<string | null>(null)
  const [rejectNotes, setRejectNotes] = useState('')

  // Detail modal
  const [detailOrder, setDetailOrder] = useState<ServiceOrder | null>(null)

  const fetchPending = useCallback(async () => {
    try {
      const response = await fetch('/api/service-orders/approvals?per_page=50')
      if (response.ok) {
        const data: PaginatedResponse = await response.json()
        setPendingData(data)
      }
    } catch (err) {
      console.error('Failed to fetch approval queue:', err)
    }
  }, [])

  const fetchRecent = useCallback(async () => {
    try {
      const [approvedRes, rejectedRes] = await Promise.all([
        fetch(`/api/service-orders?status=pending_invoice&per_page=20&sort_by=updated_at&sort_dir=desc`),
        fetch(`/api/service-orders?status=on_hold&per_page=20&sort_by=updated_at&sort_dir=desc`),
      ])

      const approved: ServiceOrder[] = approvedRes.ok ? (await approvedRes.json()).items || [] : []
      const rejected: ServiceOrder[] = rejectedRes.ok ? (await rejectedRes.json()).items || [] : []

      // Filter to only approval-required orders updated within last 30 days
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

      const combined = [...approved, ...rejected]
        .filter(o => {
          if (!o.requires_approval) return false
          const updatedDate = new Date(o.updated_at || o.created_at)
          return updatedDate >= thirtyDaysAgo
        })
        .sort((a, b) => new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime())
        .slice(0, 20)

      setRecentData(combined)
    } catch (err) {
      console.error('Failed to fetch recent approvals:', err)
    }
  }, [])

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      await Promise.all([fetchPending(), fetchRecent()])
      setLoading(false)
    }
    load()
  }, [fetchPending, fetchRecent])

  const handleApprove = async (orderId: string) => {
    setActionLoading(orderId)
    try {
      const res = await fetch(`/api/service-orders/${orderId}/approve`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approved: true }),
      })
      if (res.ok) {
        await Promise.all([fetchPending(), fetchRecent()])
      }
    } catch (err) {
      console.error('Failed to approve order:', err)
    } finally {
      setActionLoading(null)
    }
  }

  const handleReject = async () => {
    if (!rejectOrderId) return
    setActionLoading(rejectOrderId)
    try {
      const res = await fetch(`/api/service-orders/${rejectOrderId}/approve`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approved: false, notes: rejectNotes || undefined }),
      })
      if (res.ok) {
        setRejectOrderId(null)
        setRejectNotes('')
        await Promise.all([fetchPending(), fetchRecent()])
      }
    } catch (err) {
      console.error('Failed to reject order:', err)
    } finally {
      setActionLoading(null)
    }
  }

  const pendingOrders = pendingData?.items || []

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500">Loading approval queue...</div>
      </div>
    )
  }

  return (
    <div>
      {/* Pending Approvals Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-500" />
          Pending Approvals
          {pendingOrders.length > 0 && (
            <span className="ml-1 inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-500 text-white text-xs font-bold">
              {pendingOrders.length}
            </span>
          )}
        </h3>
        {approvalRole !== 'none' && (
          <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5" />
            {approvalRole === 'director'
              ? 'Director: unlimited approval authority'
              : `Manager: up to $${MANAGER_APPROVAL_LIMIT} discount`}
          </span>
        )}
      </div>

      {/* Pending Approvals Table */}
      {pendingOrders.length === 0 ? (
        <div className="mb-8 p-8 text-center text-gray-400 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
          No pending approvals
        </div>
      ) : (
        <div className="mb-8 bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Entity Name</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Filing Type</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Jurisdiction</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Requested By</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Approval Level</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Discount/Comp</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Date Requested</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {pendingOrders.map(order => {
                const badge = getApprovalBadge(order.discount_amount)
                const userCanApprove = canApproveOrder(approvalRole, order.discount_amount)
                const discountDisplay = order.discount_amount && order.discount_amount > 0
                  ? `$${Number(order.discount_amount).toFixed(2)}`
                  : '—'

                return (
                  <tr key={order.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-5 py-4 whitespace-nowrap text-sm">
                      <div className="font-medium text-gray-900 dark:text-white">{order.entity_name}</div>
                      {order.client_name && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">{order.client_name}</div>
                      )}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-400">
                        <FileText className="w-3 h-3" />
                        {FILING_TYPE_LABELS[order.filing_type] || order.filing_type}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {order.jurisdiction_name || order.jurisdiction_code}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {order.created_by ? order.created_by.slice(0, 8) : '—'}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-sm">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${badge.bg} ${badge.color}`}>
                        <ShieldAlert className="w-3 h-3" />
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {discountDisplay}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(order.created_at).toLocaleDateString('en-US', {
                        month: 'short', day: 'numeric', year: 'numeric',
                      })}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setDetailOrder(order)}
                          className="px-2.5 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                        >
                          View
                        </button>
                        {approvalRole !== 'none' && (
                          userCanApprove ? (
                            <>
                              <button
                                onClick={() => handleApprove(order.id)}
                                disabled={actionLoading === order.id}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-green-600 rounded hover:bg-green-700 disabled:opacity-60 flex items-center gap-1"
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                onClick={() => setRejectOrderId(order.id)}
                                disabled={actionLoading === order.id}
                                className="px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-300 dark:border-red-700 rounded hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-60 flex items-center gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Reject
                              </button>
                            </>
                          ) : (
                            <span className="text-xs text-red-600 dark:text-red-400 font-medium">
                              Requires director approval
                            </span>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Recently Approved/Rejected (Audit Trail) */}
      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-4 h-4 text-gray-400" />
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Recently Approved / Rejected (Last 30 Days)</h3>
      </div>

      {recentData.length === 0 ? (
        <div className="p-6 text-center text-gray-400 text-sm border border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
          No recent approval decisions
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Entity Name</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Filing Type</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Jurisdiction</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Decision</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {recentData.map(order => (
                <tr key={order.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-5 py-3 whitespace-nowrap text-sm">
                    <div className="font-medium text-gray-900 dark:text-white">{order.entity_name}</div>
                    {order.client_name && (
                      <div className="text-xs text-gray-500 dark:text-gray-400">{order.client_name}</div>
                    )}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                    {FILING_TYPE_LABELS[order.filing_type] || order.filing_type}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                    {order.jurisdiction_name || order.jurisdiction_code}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap">
                    {order.status === 'on_hold' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400">
                        <XCircle className="w-3 h-3" /> Rejected
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400">
                        <CheckCircle className="w-3 h-3" /> Approved
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                    ${Number(order.total_amount || 0).toFixed(2)}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {new Date(order.updated_at || order.created_at).toLocaleDateString('en-US', {
                      month: 'short', day: 'numeric', year: 'numeric',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Rejection Notes Modal */}
      {rejectOrderId && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 z-40" onClick={() => setRejectOrderId(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <XCircle className="w-5 h-5 text-red-500" />
                  Reject Order
                </h3>
                <button
                  onClick={() => { setRejectOrderId(null); setRejectNotes('') }}
                  className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <X className="w-4 h-4 text-gray-500" />
                </button>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Please provide a reason for rejecting this order. This will be visible in the order notes.
              </p>
              <textarea
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                placeholder="Rejection reason..."
                rows={3}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white mb-4"
              />
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => { setRejectOrderId(null); setRejectNotes('') }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  disabled={actionLoading === rejectOrderId}
                  className="px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-60"
                >
                  Reject Order
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Detail View Modal */}
      {detailOrder && (() => {
        const userCanApprove = canApproveOrder(approvalRole, detailOrder.discount_amount)
        return (
          <>
            <div className="fixed inset-0 bg-black bg-opacity-50 z-40" onClick={() => setDetailOrder(null)} />
            <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[80vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">Order Details</h3>
                  <button
                    onClick={() => setDetailOrder(null)}
                    className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <X className="w-4 h-4 text-gray-500" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-xs font-medium text-gray-500 dark:text-gray-400">Entity Name</dt>
                    <dd className="text-gray-900 dark:text-white">{detailOrder.entity_name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-gray-500 dark:text-gray-400">Client</dt>
                    <dd className="text-gray-900 dark:text-white">{detailOrder.client_name || detailOrder.client_id}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-gray-500 dark:text-gray-400">Filing Type</dt>
                    <dd className="text-gray-900 dark:text-white">{FILING_TYPE_LABELS[detailOrder.filing_type] || detailOrder.filing_type}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-gray-500 dark:text-gray-400">Jurisdiction</dt>
                    <dd className="text-gray-900 dark:text-white">{detailOrder.jurisdiction_name || detailOrder.jurisdiction_code}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-gray-500 dark:text-gray-400">State Fee</dt>
                    <dd className="text-gray-900 dark:text-white">${Number(detailOrder.state_fee || 0).toFixed(2)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-gray-500 dark:text-gray-400">Elite Fee</dt>
                    <dd className="text-gray-900 dark:text-white">${Number(detailOrder.elite_fee || 0).toFixed(2)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-gray-500 dark:text-gray-400">Discount</dt>
                    <dd className="text-gray-900 dark:text-white">
                      {detailOrder.discount_amount && detailOrder.discount_amount > 0
                        ? `$${Number(detailOrder.discount_amount).toFixed(2)} (${detailOrder.discount_billing_code || 'manual'})`
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-gray-500 dark:text-gray-400">Total</dt>
                    <dd className="text-gray-900 dark:text-white font-semibold">${Number(detailOrder.total_amount || 0).toFixed(2)}</dd>
                  </div>
                </div>
                {detailOrder.notes && (
                  <div className="mt-4">
                    <dt className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Notes</dt>
                    <dd className="text-sm text-gray-700 dark:text-gray-300 p-2 bg-gray-50 dark:bg-gray-700 rounded">{detailOrder.notes}</dd>
                  </div>
                )}
                <div className="mt-6 flex justify-end gap-3">
                  {approvalRole !== 'none' && (
                    userCanApprove ? (
                      <>
                        <button
                          onClick={() => { setDetailOrder(null); handleApprove(detailOrder.id) }}
                          className="px-4 py-2 text-sm font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 flex items-center gap-1"
                        >
                          <CheckCircle className="w-4 h-4" /> Approve
                        </button>
                        <button
                          onClick={() => { setDetailOrder(null); setRejectOrderId(detailOrder.id) }}
                          className="px-4 py-2 text-sm font-semibold text-red-600 border border-red-300 rounded-lg hover:bg-red-50 flex items-center gap-1"
                        >
                          <XCircle className="w-4 h-4" /> Reject
                        </button>
                      </>
                    ) : (
                      <span className="text-sm text-red-600 dark:text-red-400 font-medium flex items-center gap-1">
                        <ShieldAlert className="w-4 h-4" />
                        Requires director approval
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>
          </>
        )
      })()}
    </div>
  )
}
