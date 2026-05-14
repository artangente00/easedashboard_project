'use client'

import { X, Mail, Building2, User, CheckCircle, XCircle, Clock } from 'lucide-react'
import { useState, useEffect } from 'react'

interface Alert {
  id: string
  sentAt: string | null
  scheduledAt: string | null
  subject: string
  alertType: string
  audienceSummary: string
  recipientsCount: number
  status: string
  fromAddress: string
  bodyText: string
}

interface Recipient {
  id: string
  email: string
  clientId: string | null
  clientName: string | null
  clientNmlsId: string | null
  contactId: string | null
  contactName: string | null
  contactTitle: string | null
  contactRoles: string[]
  stateList: string[]
  licenseTypeList: string[]
  deliveryStatus: string
  deliveryError: string | null
  sentAt: string | null
  openedAt: string | null
  clickedAt: string | null
}

interface AlertDetailsModalProps {
  alert: Alert
  onClose: () => void
}

export default function AlertDetailsModal({ alert, onClose }: AlertDetailsModalProps) {
  const [recipients, setRecipients] = useState<Recipient[]>([])
  const [loadingRecipients, setLoadingRecipients] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchRecipients = async () => {
      setLoadingRecipients(true)
      setError(null)
      try {
        const response = await fetch(`/api/client-compliance-alerts/${alert.id}`)
        if (response.ok) {
          const data = await response.json()
          setRecipients(data.recipients || [])
        } else {
          setError('Failed to load recipient details')
        }
      } catch (err) {
        console.error('Error fetching recipients:', err)
        setError('Failed to load recipient details')
      } finally {
        setLoadingRecipients(false)
      }
    }

    fetchRecipients()
  }, [alert.id])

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

  const getDeliveryStatusBadge = (status: string) => {
    const styles = {
      SENT: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      FAILED: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      PENDING: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      BOUNCED: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
      OPENED: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      CLICKED: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    }
    return styles[status as keyof typeof styles] || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  }

  const getDeliveryStatusIcon = (status: string) => {
    switch (status) {
      case 'SENT':
        return <CheckCircle className="w-4 h-4" />
      case 'FAILED':
      case 'BOUNCED':
        return <XCircle className="w-4 h-4" />
      case 'PENDING':
        return <Clock className="w-4 h-4" />
      default:
        return <Mail className="w-4 h-4" />
    }
  }

  // Calculate performance metrics from actual recipient data
  const performance = {
    delivered: recipients.filter(r => r.deliveryStatus === 'SENT').length,
    opened: recipients.filter(r => r.openedAt !== null).length,
    clicked: recipients.filter(r => r.clickedAt !== null).length,
    failed: recipients.filter(r => r.deliveryStatus === 'FAILED' || r.deliveryStatus === 'BOUNCED').length,
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Alert Details</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* Metadata */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Metadata</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-gray-600 dark:text-gray-400">Alert Type:</div>
                <div className="text-gray-900 dark:text-white font-medium">{formatAlertType(alert.alertType)}</div>
              </div>
              <div>
                <div className="text-gray-600 dark:text-gray-400">From:</div>
                <div className="text-gray-900 dark:text-white font-medium">{alert.fromAddress}</div>
              </div>
              <div>
                <div className="text-gray-600 dark:text-gray-400">Sent At:</div>
                <div className="text-gray-900 dark:text-white font-medium">
                  {formatDate(alert.sentAt || alert.scheduledAt)}
                </div>
              </div>
              <div>
                <div className="text-gray-600 dark:text-gray-400">Status:</div>
                <div className="text-gray-900 dark:text-white font-medium">{alert.status}</div>
              </div>
            </div>
          </div>

          {/* Audience Summary */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Audience Summary</h3>
            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
              <div className="text-sm text-gray-900 dark:text-white mb-2">
                {alert.audienceSummary}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Total Recipients: <strong>{alert.recipientsCount}</strong>
              </div>
            </div>
          </div>

          {/* Email Preview */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Email Preview</h3>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900/50">
              <div className="mb-3">
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Subject:</div>
                <div className="text-sm font-medium text-gray-900 dark:text-white">{alert.subject}</div>
              </div>
              <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">Body:</div>
                <div className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap font-mono">
                  {alert.bodyText}
                </div>
              </div>
            </div>
          </div>

          {/* Recipients List */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
              Recipients ({recipients.length})
            </h3>
            {loadingRecipients ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                Loading recipients...
              </div>
            ) : error ? (
              <div className="text-center py-8 text-red-500 dark:text-red-400">
                {error}
              </div>
            ) : recipients.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                No recipients found
              </div>
            ) : (
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                <div className="overflow-x-auto max-h-96 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-900/50 sticky top-0">
                      <tr>
                        <th className="text-left py-2 px-4 font-medium text-gray-700 dark:text-gray-300">Client</th>
                        <th className="text-left py-2 px-4 font-medium text-gray-700 dark:text-gray-300">Contact</th>
                        <th className="text-left py-2 px-4 font-medium text-gray-700 dark:text-gray-300">Email</th>
                        <th className="text-left py-2 px-4 font-medium text-gray-700 dark:text-gray-300">Status</th>
                        <th className="text-left py-2 px-4 font-medium text-gray-700 dark:text-gray-300">Sent At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recipients.map((recipient) => (
                        <tr
                          key={recipient.id}
                          className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                        >
                          <td className="py-2 px-4">
                            {recipient.clientName ? (
                              <div>
                                <div className="font-medium text-gray-900 dark:text-white flex items-center gap-1">
                                  <Building2 className="w-3 h-3" />
                                  {recipient.clientName}
                                </div>
                                {recipient.clientNmlsId && (
                                  <div className="text-xs text-gray-500 dark:text-gray-400">
                                    NMLS: {recipient.clientNmlsId}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-gray-400 dark:text-gray-500">—</span>
                            )}
                          </td>
                          <td className="py-2 px-4">
                            {recipient.contactName ? (
                              <div>
                                <div className="font-medium text-gray-900 dark:text-white flex items-center gap-1">
                                  <User className="w-3 h-3" />
                                  {recipient.contactName}
                                </div>
                                {recipient.contactTitle && (
                                  <div className="text-xs text-gray-500 dark:text-gray-400">
                                    {recipient.contactTitle}
                                  </div>
                                )}
                                {recipient.contactRoles.length > 0 && (
                                  <div className="text-xs text-gray-500 dark:text-gray-400">
                                    {recipient.contactRoles.join(', ')}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-gray-400 dark:text-gray-500">—</span>
                            )}
                          </td>
                          <td className="py-2 px-4">
                            <div className="flex items-center gap-1 text-gray-900 dark:text-white">
                              <Mail className="w-3 h-3 text-gray-400" />
                              {recipient.email}
                            </div>
                          </td>
                          <td className="py-2 px-4">
                            <div className="flex items-center gap-1">
                              {getDeliveryStatusIcon(recipient.deliveryStatus)}
                              <span className={`px-2 py-1 rounded text-xs ${getDeliveryStatusBadge(recipient.deliveryStatus)}`}>
                                {recipient.deliveryStatus}
                              </span>
                            </div>
                            {recipient.deliveryError && (
                              <div className="text-xs text-red-600 dark:text-red-400 mt-1">
                                {recipient.deliveryError}
                              </div>
                            )}
                          </td>
                          <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                            {formatDate(recipient.sentAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Performance Metrics */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Performance</h3>
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-gray-900 dark:text-white">{performance.delivered}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Delivered</div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-gray-900 dark:text-white">{performance.opened}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Opened</div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-gray-900 dark:text-white">{performance.clicked}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Clicked</div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-red-600 dark:text-red-400">{performance.failed}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Failed</div>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}





