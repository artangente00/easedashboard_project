'use client'

import { useState, useEffect } from 'react'
import { X, Loader2, AlertTriangle } from 'lucide-react'
import { api } from '@/lib/api-client'
import { toastSuccess, toastError } from '@/components/ui/Toast'

interface CancelSubscriptionModalProps {
  isOpen: boolean
  onClose: () => void
  onCancelled: () => void
  clientId: string
  clientName: string
  currentTier: string
}

const TIER_LABELS: Record<string, string> = {
  launch: 'Launch', grow: 'Grow', scale: 'Scale',
  thrive: 'Thrive', enterprise: 'Enterprise', enterprise_plus: 'Enterprise Plus',
}

export default function CancelSubscriptionModal({ isOpen, onClose, onCancelled, clientId, clientName, currentTier }: CancelSubscriptionModalProps) {
  const [atPeriodEnd, setAtPeriodEnd] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!isOpen) {
      setAtPeriodEnd(true)
    }
  }, [isOpen])

  const handleSubmit = async () => {
    try {
      setSubmitting(true)
      await api.post(`/billing/cancel/${clientId}`, { at_period_end: atPeriodEnd })
      toastSuccess(atPeriodEnd ? 'Subscription will cancel at period end' : 'Subscription cancelled immediately')
      onCancelled()
      onClose()
    } catch (err: any) {
      toastError(err.message || 'Failed to cancel subscription')
    } finally {
      setSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg mx-4">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-red-100">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Cancel Subscription</h2>
              <p className="text-sm text-gray-500">{clientName}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-sm text-red-700">
              You are about to cancel the <strong>{TIER_LABELS[currentTier] || currentTier}</strong> subscription
              for <strong>{clientName}</strong>. This action cannot be easily undone.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Cancellation timing</label>
            <div className="space-y-3">
              <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="cancel_timing"
                  checked={atPeriodEnd}
                  onChange={() => setAtPeriodEnd(true)}
                  className="mt-0.5 h-4 w-4 text-[#035F9E] focus:ring-[#035F9E]"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900">Cancel at period end</span>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Client keeps access until the current billing period ends. Recommended.
                  </p>
                </div>
              </label>
              <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="cancel_timing"
                  checked={!atPeriodEnd}
                  onChange={() => setAtPeriodEnd(false)}
                  className="mt-0.5 h-4 w-4 text-[#035F9E] focus:ring-[#035F9E]"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900">Cancel immediately</span>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Access is revoked right away. May result in a prorated refund.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Keep Subscription
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors hover:bg-red-700"
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Cancelling...
              </span>
            ) : (
              'Cancel Subscription'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
