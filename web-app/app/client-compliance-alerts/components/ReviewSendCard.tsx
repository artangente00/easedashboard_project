'use client'

import { useState } from 'react'
import { AlertFormData, MatchingClient } from './ComposeAlertTab'
import ConfirmSendModal from './ConfirmSendModal'
import { X } from 'lucide-react'

interface ReviewSendCardProps {
  formData: AlertFormData
  matchingClients: MatchingClient[]
  updateFormData: (updates: Partial<AlertFormData>) => void
  onAlertSent?: () => void
}

export default function ReviewSendCard({
  formData,
  matchingClients,
  updateFormData,
  onAlertSent,
}: ReviewSendCardProps) {
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [ccEmailInput, setCcEmailInput] = useState('')
  const [sendingTest, setSendingTest] = useState(false)

  const selectedCount = formData.selectedRecipients.length
  const canSend = 
    selectedCount > 0 &&
    formData.subject.trim().length > 0 &&
    formData.bodyText.trim().length > 0 &&
    formData.complianceConfirmed

  const handleSend = async () => {
    if (!canSend) return

    // Additional validation
    if (formData.selectedRecipients.length === 0) {
      alert('Please select at least one recipient')
      return
    }

    // Validate all recipients have email
    const invalidRecipients = formData.selectedRecipients.filter(
      r => !r.primaryContactEmail || r.primaryContactEmail.trim() === ''
    )
    if (invalidRecipients.length > 0) {
      alert(`Some selected clients are missing email addresses. Please check: ${invalidRecipients.map(r => r.name).join(', ')}`)
      return
    }

    try {
      const response = await fetch('/api/client-compliance-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: formData.alertType.toUpperCase().replace('TYPE', '_TYPE'),
          fromAddress: formData.fromAddress,
          subject: formData.subject,
          bodyText: formData.bodyText,
          bodyHtml: formData.bodyText, // For now, same as text
          filters: {
            alertType: formData.alertType,
            states: formData.states,
            licenseTypes: formData.licenseTypes,
            onlyActiveClients: formData.onlyActiveClients,
            onlyActiveLicensesInSelectedStates: formData.onlyActiveLicensesInSelectedStates,
            onlyComplianceSubscription: formData.onlyComplianceSubscription,
            generalScope: formData.generalScope,
            customClientIds: formData.customClientIds,
          },
          sendAt: formData.sendTiming === 'later' && formData.sendDate && formData.sendTime
            ? new Date(`${formData.sendDate}T${formData.sendTime}`).toISOString()
            : null,
          recipients: formData.selectedRecipients.map(client => ({
            clientId: client.id,
            email: client.primaryContactEmail,
            stateList: Array.isArray(client.states) ? client.states : [],
            licenseTypeList: Array.isArray(client.licenseTypes) ? client.licenseTypes : [],
          })),
          ccInternalTeam: formData.ccInternalTeam || [],
        }),
      })

      if (response.ok) {
        const alertData = await response.json()
        console.log('Alert created successfully:', alertData.id)
        // Show success message
        alert(`Alert created successfully!\n\nAlert ID: ${alertData.id}\nStatus: ${alertData.status}\n\nEmails are being sent in the background. Check the "Alert History" tab to see the status and any errors.`)
        // Switch to history tab to see the alert
        if (onAlertSent) {
          onAlertSent()
        } else {
          window.location.reload()
        }
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('Error response:', errorData)
        throw new Error(errorData.details || errorData.error || 'Failed to send alert')
      }
    } catch (error) {
      console.error('Error sending alert:', error)
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'Failed to send alert. Please check the console for details.'
      alert(`Failed to send alert: ${errorMessage}`)
    }
  }

  const getSendTimeDisplay = () => {
    if (formData.sendTiming === 'now') {
      return 'Now'
    }
    if (formData.sendDate && formData.sendTime) {
      return new Date(`${formData.sendDate}T${formData.sendTime}`).toLocaleString('en-US', {
        timeZone: 'America/Detroit',
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    }
    return 'Not set'
  }

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const handleAddCcEmail = () => {
    const email = ccEmailInput.trim()
    if (!email) return
    
    if (!validateEmail(email)) {
      alert('Please enter a valid email address')
      return
    }
    
    const currentCc = formData.ccInternalTeam || []
    if (currentCc.includes(email)) {
      alert('This email is already added')
      return
    }
    
    updateFormData({ ccInternalTeam: [...currentCc, email] })
    setCcEmailInput('')
  }

  const handleRemoveCcEmail = (email: string) => {
    const currentCc = formData.ccInternalTeam || []
    updateFormData({ ccInternalTeam: currentCc.filter(e => e !== email) })
  }

  const handleKeyDownCc = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      handleAddCcEmail()
    }
  }

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Step 3: Review & Send
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Confirm scheduling, internal recipients, and a quick summary before sending.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Send Timing */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                Send Timing
              </label>
              <div className="space-y-2 mb-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="sendTiming"
                    value="now"
                    checked={formData.sendTiming === 'now'}
                    onChange={() => updateFormData({ sendTiming: 'now' })}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Send Now</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="sendTiming"
                    value="later"
                    checked={formData.sendTiming === 'later'}
                    onChange={() => updateFormData({ sendTiming: 'later' })}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Schedule for Later</span>
                </label>
              </div>
              {formData.sendTiming === 'later' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                      Send Date
                    </label>
                    <input
                      type="date"
                      value={formData.sendDate || ''}
                      onChange={(e) => updateFormData({ sendDate: e.target.value })}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                      Send Time
                    </label>
                    <input
                      type="time"
                      value={formData.sendTime || ''}
                      onChange={(e) => updateFormData({ sendTime: e.target.value })}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
              )}
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                Times shown in America/Detroit
              </p>
            </div>

            {/* Internal Notification */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Internal Notification
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="email"
                  value={formData.testEmail || ''}
                  onChange={(e) => updateFormData({ testEmail: e.target.value })}
                  placeholder="Send test email to (optional)"
                  className="flex-1 border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!formData.testEmail) {
                      alert('Please enter an email address')
                      return
                    }
                    if (!formData.subject.trim() || !formData.bodyText.trim()) {
                      alert('Subject and body cannot be empty')
                      return
                    }
                    if (!validateEmail(formData.testEmail)) {
                      alert('Please enter a valid email address')
                      return
                    }
                    setSendingTest(true)
                    try {
                      const response = await fetch('/api/client-compliance-alerts/test-email', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          email: formData.testEmail,
                          from: formData.fromAddress,
                          subject: formData.subject,
                          bodyText: formData.bodyText,
                        }),
                      })
                      const result = await response.json()
                      if (response.ok) {
                        alert(`Test email sent successfully to ${result.email || formData.testEmail}!\n\nCheck your inbox (and spam folder) for the email.`)
                      } else {
                        const errorMsg = result.details 
                          ? `${result.error}\n\n${result.details}`
                          : result.error || 'Failed to send test email'
                        alert(`Failed to send test email:\n\n${errorMsg}`)
                        console.error('Test email error:', result)
                      }
                    } catch (error) {
                      console.error('Error sending test email:', error)
                      alert(`Failed to send test email:\n\n${error instanceof Error ? error.message : 'Unknown error'}\n\nCheck the browser console for details.`)
                    } finally {
                      setSendingTest(false)
                    }
                  }}
                  disabled={!formData.testEmail || !formData.subject.trim() || !formData.bodyText.trim() || sendingTest}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sendingTest ? 'Sending...' : 'Send Test'}
                </button>
              </div>
              
              {/* CC Internal Team */}
              <div className="mt-3">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  CC Internal Team (optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={ccEmailInput}
                    onChange={(e) => setCcEmailInput(e.target.value)}
                    onKeyDown={handleKeyDownCc}
                    placeholder="Enter email and press Enter or comma"
                    className="flex-1 border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddCcEmail}
                    className="px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md text-sm font-medium transition-colors"
                  >
                    Add
                  </button>
                </div>
                {(formData.ccInternalTeam || []).length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {(formData.ccInternalTeam || []).map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded-md text-sm"
                      >
                        <span>{email}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCcEmail(email)}
                          className="hover:text-blue-600 dark:hover:text-blue-200 transition-colors"
                          aria-label={`Remove ${email}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Compliance Confirmation */}
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.complianceConfirmed}
                  onChange={(e) => updateFormData({ complianceConfirmed: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  I confirm this communication has been reviewed for compliance and accuracy.
                </span>
              </label>
            </div>
          </div>

          {/* Summary Card */}
          <div>
            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Summary</h3>
              <div className="space-y-3 text-sm">
                <div>
                  <div className="text-gray-600 dark:text-gray-400">Alert Type:</div>
                  <div className="text-gray-900 dark:text-white font-medium capitalize">
                    {formData.alertType.replace(/([A-Z])/g, ' $1').trim()}
                  </div>
                </div>
                <div>
                  <div className="text-gray-600 dark:text-gray-400">States:</div>
                  <div className="text-gray-900 dark:text-white font-medium">
                    {formData.states.length > 0 ? formData.states.join(', ') : 'N/A'}
                  </div>
                </div>
                <div>
                  <div className="text-gray-600 dark:text-gray-400">License Types:</div>
                  <div className="text-gray-900 dark:text-white font-medium">
                    {formData.licenseTypes.length > 0 ? formData.licenseTypes.join(', ') : 'N/A'}
                  </div>
                </div>
                <div>
                  <div className="text-gray-600 dark:text-gray-400">Total Recipients:</div>
                  <div className="text-gray-900 dark:text-white font-medium">{selectedCount}</div>
                </div>
                <div>
                  <div className="text-gray-600 dark:text-gray-400">From:</div>
                  <div className="text-gray-900 dark:text-white font-medium">{formData.fromAddress}</div>
                </div>
                <div>
                  <div className="text-gray-600 dark:text-gray-400">Send Time:</div>
                  <div className="text-gray-900 dark:text-white font-medium">{getSendTimeDisplay()}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex items-center justify-between pt-6 border-t border-gray-200 dark:border-gray-700">
          <button
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md text-sm font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => setShowConfirmModal(true)}
            disabled={!canSend}
            className={`px-6 py-2 rounded-md text-sm font-medium transition-colors ${
              canSend
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
            }`}
          >
            {formData.sendTiming === 'now' ? 'Send Alert' : 'Schedule Alert'}
          </button>
        </div>
      </div>

      {showConfirmModal && (
        <ConfirmSendModal
          formData={formData}
          selectedCount={selectedCount}
          onConfirm={handleSend}
          onClose={() => setShowConfirmModal(false)}
        />
      )}
    </>
  )
}

