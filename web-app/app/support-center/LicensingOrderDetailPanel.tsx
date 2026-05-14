'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/context/AuthContext'
import LicensingOrderConsoleHeader from './LicensingOrderConsoleHeader'
import LicensingOrderDetailsSidebar from './LicensingOrderDetailsSidebar'
import LicensingOrderActivityFeed from './LicensingOrderActivityFeed'
import LicensingOrderContextSidebar from './LicensingOrderContextSidebar'
import LicensingOrderInlineComposer from './LicensingOrderInlineComposer'
import type { ActivityFeedItem as ActivityFeedItemType } from '@/lib/tickets/domain/activity-feed.types'

interface CompanyLicenseOrder {
  id: string
  clientId: string
  clientName?: string
  state: string
  licenseName: string
  licenseType?: string | null
  overallStatus: string
  dueDate?: string | null
  easeOwnerId?: string | null
  easeOwner?: string | null
  completionPercent: number
  updatedAt: string | null
  createdAt: string | null
  internalNotes?: string | null
  clientNotes?: string | null
  components?: {
    mortgageLicense: string
    nmlsAcn: string
    sosNameChange: string
    nonDelActivity: string
    qualifiedIndividual: string
    foreignEntity: string
    suretyBond: string
  }
  activities?: any[]
  documents?: any[]
}

interface LicensingOrderDetailPanelProps {
  orderId: string
  clientId: string
  onUpdate?: () => void
}

export default function LicensingOrderDetailPanel({
  orderId,
  clientId,
  onUpdate
}: LicensingOrderDetailPanelProps) {
  const { user } = useAuth()
  const [order, setOrder] = useState<CompanyLicenseOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [replyContext, setReplyContext] = useState<{
    originalMessage?: string
    originalAuthor?: string
    originalDate?: string
    quoteOriginal?: boolean
  } | null>(null)
  const [composerMode, setComposerMode] = useState<'post' | 'email' | 'note' | 'comment' | undefined>()
  const [activeFilter, setActiveFilter] = useState<'all' | 'emails' | 'internal_notes' | 'comments'>('all')
  const [isEditing, setIsEditing] = useState<{
    dueDate?: boolean
    components?: Record<string, boolean>
    notes?: { internal?: boolean; client?: boolean }
  }>({})
  const [conflictNotification, setConflictNotification] = useState<{
    show: boolean
    message: string
    onRefresh?: () => void
  }>({ show: false, message: '' })

  const fetchOrder = useCallback(async (showLoading: boolean = true) => {
    if (!orderId) {
      setLoading(false)
      setError('No order ID provided.')
      return
    }

    try {
      if (showLoading) {
        setLoading(true)
      } else {
        setRefreshing(true)
      }
      setError(null)

      const response = await fetch(`/api/company-licensing/order/${orderId}`)
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
        throw new Error(errorData.error || `HTTP ${response.status}: Failed to fetch order`)
      }

      const data = await response.json()
      setOrder(data.order)
      
      if (onUpdate) {
        onUpdate()
      }
    } catch (err: any) {
      console.error('Error fetching order:', err)
      setError(err.message || 'Failed to fetch order')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [orderId, onUpdate])

  useEffect(() => {
    fetchOrder()
  }, [fetchOrder])

  // Polling for updates from other views (every 8 seconds)
  useEffect(() => {
    if (!orderId || !order) return

    // Don't poll if user is actively editing
    const isUserEditing = isEditing.dueDate || 
      Object.values(isEditing.components || {}).some(v => v) ||
      isEditing.notes?.internal || 
      isEditing.notes?.client

    const lastUpdatedAt = order.updatedAt

    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/company-licensing/order/${orderId}`)
        if (response.ok) {
          const data = await response.json()
          // Only update if order was actually updated (check updated_at timestamp)
          if (data.order.updatedAt !== lastUpdatedAt) {
            // If user is editing, show conflict notification instead of auto-updating
            if (isUserEditing) {
              setConflictNotification({
                show: true,
                message: 'Order was updated by another user. Refresh to see latest changes?',
                onRefresh: () => {
                  fetchOrder(false)
                  setConflictNotification({ show: false, message: '' })
                }
              })
            } else {
              // Auto-refresh if user is not editing
              setOrder(data.order)
              if (onUpdate) {
                onUpdate()
              }
            }
          }
        }
      } catch (error) {
        // Silently fail - don't spam console with poll errors
        console.error('Polling error:', error)
      }
    }, 8000) // Poll every 8 seconds

    return () => clearInterval(pollInterval)
  }, [orderId, order?.updatedAt, isEditing, onUpdate, fetchOrder])

  const handleRefresh = () => {
    fetchOrder(false)
  }

  const handleMessageAdded = () => {
    fetchOrder(false) // Refresh order to get updated activities
  }

  const handleReplyToItem = (item: ActivityFeedItemType) => {
    // Pre-fill composer with reply context
    if (item.type === 'email_in' || item.type === 'email_out' || item.type === 'internal_note' || item.type === 'comment') {
      setReplyContext({
        originalMessage: item.content || undefined,
        originalAuthor: item.actor_name || undefined,
        originalDate: item.created_at || undefined,
        quoteOriginal: true
      })
      // Switch to appropriate tab based on item type
      if (item.type === 'email_in' || item.type === 'email_out') {
        setComposerMode('email')
      } else if (item.type === 'comment') {
        setComposerMode('comment')
      } else {
        setComposerMode('note')
      }
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    if (!order) return

    const previousStatus = order.overallStatus
    setOrder({ ...order, overallStatus: newStatus })

    try {
      const response = await fetch(`/api/company-licensing/order/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ overallStatus: newStatus })
      })
      if (response.ok) {
        await fetchOrder(false)
      } else {
        setOrder({ ...order, overallStatus: previousStatus })
        const errorData = await response.json().catch(() => ({ error: 'Failed to update status' }))
        console.error('Failed to update status:', errorData.error)
      }
    } catch (error: any) {
      setOrder({ ...order, overallStatus: previousStatus })
      console.error('Error updating status:', error)
    }
  }

  const handleAssign = async (userId: string | null) => {
    if (!order) return

    const previousOwnerId = order.easeOwnerId
    setOrder({ ...order, easeOwnerId: userId || null })

    try {
      const response = await fetch(`/api/company-licensing/order/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ easeOwnerId: userId })
      })
      if (response.ok) {
        await fetchOrder(false)
      } else {
        setOrder({ ...order, easeOwnerId: previousOwnerId || null })
        console.error('Failed to assign order')
      }
    } catch (error) {
      setOrder({ ...order, easeOwnerId: previousOwnerId || null })
      console.error('Error assigning order:', error)
    }
  }

  const handleDueDateChange = async (dueDate: string | null) => {
    if (!order) return

    const previousDueDate = order.dueDate
    setOrder({ ...order, dueDate })
    setIsEditing(prev => ({ ...prev, dueDate: true }))

    try {
      const response = await fetch(`/api/company-licensing/order/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dueDate })
      })
      
      if (response.ok) {
        const data = await response.json()
        setOrder(data.order)
        if (onUpdate) {
          onUpdate()
        }
      } else {
        setOrder({ ...order, dueDate: previousDueDate || null })
        const errorData = await response.json().catch(() => ({ error: 'Failed to update due date' }))
        throw new Error(errorData.error || 'Failed to update due date')
      }
    } catch (error: any) {
      setOrder({ ...order, dueDate: previousDueDate || null })
      throw error
    } finally {
      setIsEditing(prev => ({ ...prev, dueDate: false }))
    }
  }

  const handleComponentStatusChange = async (componentKey: string, newStatus: string) => {
    if (!order || !order.components) return

    const previousStatus = order.components[componentKey as keyof typeof order.components]
    const updatedComponents = { ...order.components, [componentKey]: newStatus }
    setOrder({ ...order, components: updatedComponents })
    setIsEditing(prev => ({
      ...prev,
      components: { ...prev.components, [componentKey]: true }
    }))

    try {
      // Map component key from camelCase to the format expected by API
      const componentMap: Record<string, string> = {
        mortgageLicense: 'mortgageLicense',
        nmlsAcn: 'nmlsAcn',
        sosNameChange: 'sosNameChange',
        nonDelActivity: 'nonDelActivity',
        qualifiedIndividual: 'qualifiedIndividual',
        foreignEntity: 'foreignEntity',
        suretyBond: 'suretyBond'
      }

      const apiKey = componentMap[componentKey] || componentKey

      const response = await fetch(`/api/company-licensing/order/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          components: {
            [apiKey]: newStatus
          }
        })
      })

      if (response.ok) {
        const data = await response.json()
        setOrder(data.order)
        if (onUpdate) {
          onUpdate()
        }
      } else {
        setOrder({ ...order, components: { ...order.components, [componentKey]: previousStatus } })
        const errorData = await response.json().catch(() => ({ error: 'Failed to update component status' }))
        throw new Error(errorData.error || 'Failed to update component status')
      }
    } catch (error: any) {
      setOrder({ ...order, components: { ...order.components, [componentKey]: previousStatus } })
      throw error
    } finally {
      setIsEditing(prev => ({
        ...prev,
        components: { ...prev.components, [componentKey]: false }
      }))
    }
  }

  const handleNotesChange = async (type: 'internal' | 'client', notes: string) => {
    if (!order) return

    const previousNotes = type === 'internal' ? order.internalNotes : order.clientNotes
    if (type === 'internal') {
      setOrder({ ...order, internalNotes: notes })
    } else {
      setOrder({ ...order, clientNotes: notes })
    }
    setIsEditing(prev => ({
      ...prev,
      notes: { ...prev.notes, [type]: true }
    }))

    try {
      const response = await fetch(`/api/company-licensing/order/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          [type === 'internal' ? 'internalNotes' : 'clientNotes']: notes
        })
      })

      if (response.ok) {
        const data = await response.json()
        setOrder(data.order)
        if (onUpdate) {
          onUpdate()
        }
      } else {
        if (type === 'internal') {
          setOrder({ ...order, internalNotes: previousNotes || null })
        } else {
          setOrder({ ...order, clientNotes: previousNotes || null })
        }
        const errorData = await response.json().catch(() => ({ error: 'Failed to update notes' }))
        throw new Error(errorData.error || 'Failed to update notes')
      }
    } catch (error: any) {
      if (type === 'internal') {
        setOrder({ ...order, internalNotes: previousNotes || null })
      } else {
        setOrder({ ...order, clientNotes: previousNotes || null })
      }
      throw error
    } finally {
      setIsEditing(prev => ({
        ...prev,
        notes: { ...prev.notes, [type]: false }
      }))
    }
  }

  if (loading) {
    return (
      <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900">
        <div className="sticky top-0 z-50 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="px-6 py-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1 space-y-2">
                <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded w-3/4 animate-pulse"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 animate-pulse"></div>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded-full w-20 animate-pulse"></div>
              <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded-full w-16 animate-pulse"></div>
            </div>
          </div>
        </div>
        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6">
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-700">
          <p className="text-lg font-medium text-red-800 dark:text-red-200 mb-2">Error Loading Order</p>
          <p className="text-sm text-red-700 dark:text-red-300 mb-4">{error}</p>
          <button
            onClick={() => fetchOrder()}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-sm text-gray-600 dark:text-gray-400">Order not found</p>
      </div>
    )
  }

  // Build order title for display
  const orderTitle = `${order.state} - ${order.licenseName}${order.licenseType ? ` (${order.licenseType})` : ''}`

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900">
      {/* Conflict Notification Banner */}
      {conflictNotification.show && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border-b border-yellow-200 dark:border-yellow-800 px-4 py-2">
          <div className="flex items-center justify-between">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">{conflictNotification.message}</p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  conflictNotification.onRefresh?.()
                }}
                className="px-3 py-1 text-xs bg-yellow-600 text-white rounded hover:bg-yellow-700"
              >
                Refresh Now
              </button>
              <button
                onClick={() => setConflictNotification({ show: false, message: '' })}
                className="px-3 py-1 text-xs border border-yellow-300 dark:border-yellow-700 rounded hover:bg-yellow-100 dark:hover:bg-yellow-900/40"
              >
                Continue Editing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Order Header */}
      <LicensingOrderConsoleHeader
        order={{ ...order, title: orderTitle }}
        onStatusChange={handleStatusChange}
        onAssign={handleAssign}
        onRefresh={handleRefresh}
        refreshing={refreshing}
      />

      {/* Three Column Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Order Details Sidebar */}
        <div className="hidden lg:block">
          <LicensingOrderDetailsSidebar 
            order={order}
            onDueDateChange={handleDueDateChange}
            onComponentStatusChange={handleComponentStatusChange}
            onNotesChange={handleNotesChange}
            isEditing={isEditing}
          />
        </div>

        {/* Center: Activity Feed and Composer */}
        <div className="flex-1 overflow-y-auto bg-white dark:bg-gray-900 min-w-0">
          <div className="p-6">
            <LicensingOrderActivityFeed
              orderId={orderId}
              onReply={handleReplyToItem}
              onPost={() => {
                setComposerMode('post')
              }}
              onEmail={() => {
                setComposerMode('email')
              }}
              onComment={() => {
                setComposerMode('comment')
              }}
              onFilterChange={setActiveFilter}
            />
            
            <LicensingOrderInlineComposer
              orderId={orderId}
              clientId={clientId}
              order={{
                state: order.state,
                licenseName: order.licenseName,
                licenseType: order.licenseType || null,
                clientName: order.clientName
              }}
              onMessageAdded={() => {
                handleMessageAdded()
                setReplyContext(null) // Clear reply context after sending
                setComposerMode(undefined) // Reset mode
              }}
              onReplyToItem={handleReplyToItem}
              replyContext={replyContext || undefined}
              mode={composerMode}
              onModeChange={setComposerMode}
              activeFilter={activeFilter}
            />
          </div>
        </div>

        {/* Right: Context Sidebar */}
        <div className="hidden md:block">
          <LicensingOrderContextSidebar order={order} />
        </div>
      </div>
    </div>
  )
}

