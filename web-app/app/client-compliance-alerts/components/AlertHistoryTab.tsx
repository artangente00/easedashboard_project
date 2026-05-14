'use client'

import { useState, useEffect, useCallback } from 'react'
import { Search, Filter, Download, MoreVertical, Eye, Copy, Send, X } from 'lucide-react'
import AlertDetailsModal from './AlertDetailsModal'

interface Alert {
  id: string
  sentAt: string | null
  scheduledAt: string | null
  createdAt: string | null
  subject: string
  alertType: string
  audienceSummary: string
  recipientsCount: number
  status: string
  fromAddress: string
  bodyText: string
}

const DUMMY_ALERTS: Alert[] = [
  {
    id: '1',
    createdAt: '2024-01-15T10:00:00Z',
    sentAt: '2024-01-15T10:30:00Z',
    scheduledAt: null,
    subject: 'Important Regulatory Update for Your CA Licenses',
    alertType: 'STATE_BASED',
    audienceSummary: 'CA, TX - Mortgage Broker',
    recipientsCount: 12,
    status: 'SENT',
    fromAddress: 'compliance@easeca.com',
    bodyText: 'Hi {{primary_contact_name}},\n\nWe wanted to inform you about important regulatory updates...',
  },
  {
    id: '2',
    createdAt: '2024-01-20T13:00:00Z',
    scheduledAt: '2024-01-20T14:00:00Z',
    sentAt: null,
    subject: 'Quarterly Compliance Digest - Q1 2024',
    alertType: 'GENERAL',
    audienceSummary: 'All Active Clients',
    recipientsCount: 45,
    status: 'SCHEDULED',
    fromAddress: 'digest@easeca.com',
    bodyText: 'Hi {{primary_contact_name}},\n\nThis is your quarterly compliance digest...',
  },
  {
    id: '3',
    createdAt: '2024-01-10T09:00:00Z',
    sentAt: '2024-01-10T09:15:00Z',
    scheduledAt: null,
    subject: 'License Renewal Reminder - TX Mortgage Lender',
    alertType: 'LICENSE_TYPE_BASED',
    audienceSummary: 'TX - Mortgage Lender',
    recipientsCount: 8,
    status: 'SENT',
    fromAddress: 'updates@easeca.com',
    bodyText: 'Hi {{primary_contact_name}},\n\nThis is a reminder about your TX Mortgage Lender license renewal...',
  },
]

interface AlertHistoryTabProps {
  refreshTrigger?: number
}

export default function AlertHistoryTab({ refreshTrigger }: AlertHistoryTabProps = {}) {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)
  const [searchText, setSearchText] = useState('')
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null)
  const [showDetails, setShowDetails] = useState(false)
  const [filters, setFilters] = useState({
    dateRange: '',
    alertType: '',
    state: '',
    licenseType: '',
    status: '',
  })

  const fetchAlerts = useCallback(async () => {
    setLoading(true)
    try {
      // Add cache-busting to ensure we get fresh data
      const response = await fetch(`/api/client-compliance-alerts?t=${Date.now()}`)
      if (response.ok) {
        const data = await response.json()
        console.log('Fetched alerts:', data.length)
        // Transform API data to match Alert interface
        const transformedAlerts = data.map((alert: any) => ({
          id: alert.id,
          sentAt: alert.sentAt,
          scheduledAt: alert.sendAt,
          createdAt: alert.createdAt, // Add createdAt for date filtering
          subject: alert.subject,
          alertType: alert.type,
          audienceSummary: alert.audienceSummary || 'N/A',
          recipientsCount: alert.recipientsCount || 0,
          status: alert.status,
          fromAddress: alert.fromAddress,
          bodyText: alert.bodyText,
        }))
        setAlerts(transformedAlerts)
        
        // Log status changes for debugging
        const sendingCount = transformedAlerts.filter((a: Alert) => a.status === 'SENDING').length
        const sentCount = transformedAlerts.filter((a: Alert) => a.status === 'SENT').length
        if (sendingCount > 0) {
          console.log(`📊 Alert status: ${sendingCount} SENDING, ${sentCount} SENT`)
        }
      } else {
        console.error('Failed to fetch alerts:', response.status)
        const errorData = await response.json().catch(() => ({}))
        console.error('Error data:', errorData)
      }
    } catch (error) {
      console.error('Error fetching alerts:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAlerts()
  }, [fetchAlerts, refreshTrigger])

  // Auto-refresh every 10 seconds to catch status updates
  useEffect(() => {
    const interval = setInterval(() => {
      // Only auto-refresh if there are alerts in SENDING status
      const hasSendingAlerts = alerts.some(alert => alert.status === 'SENDING')
      if (hasSendingAlerts) {
        console.log('Auto-refreshing alerts (SENDING status detected)')
        fetchAlerts()
      }
    }, 10000) // Every 10 seconds

    return () => clearInterval(interval)
  }, [alerts, fetchAlerts])

  const filteredAlerts = alerts.filter(alert => {
    // Search filter
    if (searchText && !alert.subject.toLowerCase().includes(searchText.toLowerCase())) {
      return false
    }
    
    // Alert type filter
    if (filters.alertType && alert.alertType !== filters.alertType) {
      return false
    }
    
    // Status filter
    if (filters.status && alert.status !== filters.status) {
      return false
    }
    
    // Date range filter
    if (filters.dateRange) {
      const now = new Date()
      const alertDate = alert.sentAt 
        ? new Date(alert.sentAt) 
        : alert.scheduledAt 
        ? new Date(alert.scheduledAt) 
        : alert.createdAt 
        ? new Date(alert.createdAt) 
        : null
      
      if (!alertDate) return false
      
      switch (filters.dateRange) {
        case 'today': {
          const todayStart = new Date(now)
          todayStart.setHours(0, 0, 0, 0)
          const todayEnd = new Date(now)
          todayEnd.setHours(23, 59, 59, 999)
          if (alertDate < todayStart || alertDate > todayEnd) return false
          break
        }
        case 'week': {
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          if (alertDate < weekAgo) return false
          break
        }
        case 'month': {
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          if (alertDate < monthAgo) return false
          break
        }
        case 'quarter': {
          const quarterAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
          if (alertDate < quarterAgo) return false
          break
        }
      }
    }
    
    return true
  })

  const getStatusBadge = (status: string) => {
    const styles = {
      SENT: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      SCHEDULED: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      DRAFT: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
      FAILED: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      SENDING: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      CANCELLED: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    }
    return styles[status as keyof typeof styles] || styles.DRAFT
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleString('en-US', {
      timeZone: 'America/Detroit',
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }

  const formatAlertType = (type: string) => {
    return type
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, l => l.toUpperCase())
  }

  return (
    <>
      <div className="space-y-6">
        {/* Filters Row */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search by subject or description"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => {
                  console.log('Manual refresh triggered')
                  fetchAlerts()
                }}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md text-sm font-medium transition-colors"
                title="Refresh alerts"
              >
                Refresh
              </button>
              <button
                onClick={async () => {
                  if (window.confirm('Fix all alerts stuck in SENDING status (older than 10 minutes)?')) {
                    try {
                      const response = await fetch('/api/client-compliance-alerts/fix-stuck-alerts', {
                        method: 'POST',
                      })
                      if (response.ok) {
                        const data = await response.json()
                        window.alert(`Fixed ${data.fixed} stuck alert(s)`)
                        fetchAlerts() // Refresh the list
                      } else {
                        const error = await response.json().catch(() => ({}))
                        window.alert(`Failed to fix stuck alerts: ${error.details || error.error || 'Unknown error'}`)
                      }
                    } catch (error) {
                      console.error('Error fixing stuck alerts:', error)
                      window.alert('Failed to fix stuck alerts. Check console for details.')
                    }
                  }
                }}
                className="px-4 py-2 border border-orange-300 dark:border-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/20 text-orange-700 dark:text-orange-300 rounded-md text-sm font-medium transition-colors"
                title="Fix alerts stuck in SENDING status"
              >
                Fix Stuck Alerts
              </button>
              <select
                value={filters.dateRange}
                onChange={(e) => setFilters({ ...filters, dateRange: e.target.value })}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">Date Range</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="quarter">This Quarter</option>
              </select>
              <select
                value={filters.alertType}
                onChange={(e) => setFilters({ ...filters, alertType: e.target.value })}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">Alert Type</option>
                <option value="STATE_BASED">State-Based</option>
                <option value="LICENSE_TYPE_BASED">License-Type-Based</option>
                <option value="GENERAL">General</option>
              </select>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">Status</option>
                <option value="SENT">Sent</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="DRAFT">Draft</option>
                <option value="FAILED">Failed</option>
                <option value="SENDING">Sending</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
              <button
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md text-sm font-medium transition-colors flex items-center gap-2"
                disabled
              >
                <Download className="w-4 h-4" />
                Export History
              </button>
            </div>
          </div>
        </div>

        {/* Alerts Table */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
                  <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Date/Time Sent</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Subject</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Alert Type</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Audience Summary</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Recipients</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-gray-500 dark:text-gray-400">
                      Loading alerts...
                    </td>
                  </tr>
                ) : filteredAlerts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-gray-500 dark:text-gray-400">
                      No alerts found
                    </td>
                  </tr>
                ) : (
                  filteredAlerts.map((alert) => (
                    <tr
                      key={alert.id}
                      className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                      onClick={() => {
                        setSelectedAlert(alert)
                        setShowDetails(true)
                      }}
                    >
                      <td className="py-3 px-4 text-gray-900 dark:text-white">
                        {alert.sentAt 
                          ? formatDate(alert.sentAt)
                          : alert.scheduledAt
                          ? formatDate(alert.scheduledAt)
                          : alert.createdAt
                          ? formatDate(alert.createdAt)
                          : 'N/A'}
                      </td>
                      <td className="py-3 px-4 text-gray-900 dark:text-white font-medium">
                        {alert.subject}
                      </td>
                      <td className="py-3 px-4 text-gray-700 dark:text-gray-300">
                        {formatAlertType(alert.alertType)}
                      </td>
                      <td className="py-3 px-4 text-gray-700 dark:text-gray-300">
                        {alert.audienceSummary}
                      </td>
                      <td className="py-3 px-4 text-gray-700 dark:text-gray-300">
                        {alert.recipientsCount}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded text-xs ${getStatusBadge(alert.status)}`}>
                          {alert.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedAlert(alert)
                              setShowDetails(true)
                            }}
                            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                          </button>
                          {alert.status === 'SENDING' && (
                            <button
                              onClick={async (e) => {
                                e.stopPropagation()
                                if (window.confirm(`Sync status for alert "${alert.subject}"? This will check recipient status and update the alert status accordingly.`)) {
                                  try {
                                    // First, fetch the alert to check recipient statuses
                                    const alertResponse = await fetch(`/api/client-compliance-alerts/${alert.id}`)
                                    if (!alertResponse.ok) {
                                      throw new Error('Failed to fetch alert details')
                                    }
                                    
                                    const alertData = await alertResponse.json()
                                    const recipients = alertData.recipients || []
                                    
                                    // Count recipient statuses
                                    const sentCount = recipients.filter((r: any) => r.deliveryStatus === 'SENT').length
                                    const failedCount = recipients.filter((r: any) => r.deliveryStatus === 'FAILED').length
                                    const total = recipients.length
                                    
                                    // Determine new status
                                    let newStatus = alert.status
                                    if (sentCount === total && total > 0) {
                                      newStatus = 'SENT'
                                    } else if (sentCount > 0) {
                                      newStatus = 'SENT' // Partial success is still SENT
                                    } else if (failedCount === total && total > 0) {
                                      newStatus = 'FAILED'
                                    }
                                    
                                    // Update status if it changed
                                    if (newStatus !== alert.status) {
                                      const updateResponse = await fetch(`/api/client-compliance-alerts/${alert.id}`, {
                                        method: 'PATCH',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ status: newStatus }),
                                      })
                                      
                                      if (updateResponse.ok) {
                                        window.alert(`Status updated from ${alert.status} to ${newStatus}!\n\nRecipients: ${sentCount} sent, ${failedCount} failed out of ${total}`)
                                        fetchAlerts() // Refresh the list
                                      } else {
                                        const error = await updateResponse.json().catch(() => ({}))
                                        window.alert(`Failed to update status: ${error.details || error.error || 'Unknown error'}`)
                                      }
                                    } else {
                                      window.alert(`Status is already correct: ${alert.status}\n\nRecipients: ${sentCount} sent, ${failedCount} failed out of ${total}`)
                                    }
                                  } catch (error: any) {
                                    console.error('Error syncing status:', error)
                                    window.alert(`Failed to sync status: ${error.message || 'Unknown error'}`)
                                  }
                                }
                              }}
                              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                              title="Sync Status (Check recipient delivery status)"
                            >
                              <Send className="w-4 h-4 text-green-600 dark:text-green-400" />
                            </button>
                          )}
                          {(alert.status === 'FAILED' || alert.status === 'SENDING') && (
                            <button
                              onClick={async (e) => {
                                e.stopPropagation()
                                const action = alert.status === 'SENDING' 
                                  ? `Force retry sending emails for alert "${alert.subject}"? This will restart the sending process.`
                                  : `Retry sending emails for alert "${alert.subject}"?`
                                
                                if (window.confirm(action)) {
                                  try {
                                    // First, if it's stuck in SENDING, mark it as FAILED so we can retry
                                    if (alert.status === 'SENDING') {
                                      await fetch(`/api/client-compliance-alerts/${alert.id}`, {
                                        method: 'PATCH',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ status: 'FAILED' }),
                                      }).catch(() => {}) // Ignore errors
                                    }
                                    
                                    const response = await fetch(`/api/client-compliance-alerts/${alert.id}/send`, {
                                      method: 'POST',
                                    })
                                    if (response.ok) {
                                      window.alert('Email sending initiated. Check the status in a moment.')
                                      // Wait a bit then refresh
                                      setTimeout(() => fetchAlerts(), 2000)
                                    } else {
                                      const error = await response.json().catch(() => ({}))
                                      window.alert(`Failed to retry: ${error.details || error.error || 'Unknown error'}`)
                                    }
                                  } catch (error) {
                                    console.error('Error retrying alert:', error)
                                    window.alert('Failed to retry sending. Check console for details.')
                                  }
                                }
                              }}
                              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                              title={alert.status === 'SENDING' ? 'Force Retry (Fix Stuck Alert)' : 'Retry Sending'}
                            >
                              <Send className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            </button>
                          )}
                          {alert.status === 'SENT' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                // TODO: Implement resend
                                window.alert('Resend functionality coming soon')
                              }}
                              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                              title="Resend"
                            >
                              <Send className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                            </button>
                          )}
                          {alert.status === 'SCHEDULED' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                // TODO: Implement cancel
                                window.alert('Cancel functionality coming soon')
                              }}
                              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                              title="Cancel"
                            >
                              <X className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showDetails && selectedAlert && (
        <AlertDetailsModal
          alert={selectedAlert}
          onClose={() => {
            setShowDetails(false)
            setSelectedAlert(null)
          }}
        />
      )}
    </>
  )
}

