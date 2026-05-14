'use client'

import { useState, useEffect } from 'react'
import { X, Loader2, ArrowUp, ArrowDown } from 'lucide-react'
import { api } from '@/lib/api-client'
import { toastSuccess, toastError } from '@/components/ui/Toast'

interface ChangeTierModalProps {
  isOpen: boolean
  onClose: () => void
  onChanged: () => void
  clientId: string
  clientName: string
  currentTier: string
}

const TIERS = [
  { value: 'launch', label: 'Launch', price: '$999/mo', order: 0 },
  { value: 'grow', label: 'Grow', price: '$1,499/mo', order: 1 },
  { value: 'scale', label: 'Scale', price: '$2,599/mo', order: 2 },
  { value: 'thrive', label: 'Thrive', price: '$4,999/mo', order: 3 },
  { value: 'enterprise', label: 'Enterprise', price: '$5,999/mo', order: 4 },
  { value: 'enterprise_plus', label: 'Enterprise Plus', price: '$7,999/mo', order: 5 },
]

export default function ChangeTierModal({ isOpen, onClose, onChanged, clientId, clientName, currentTier }: ChangeTierModalProps) {
  const [selectedTier, setSelectedTier] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!isOpen) {
      setSelectedTier('')
    }
  }, [isOpen])

  const currentOrder = TIERS.find(t => t.value === currentTier)?.order ?? -1
  const selectedOrder = TIERS.find(t => t.value === selectedTier)?.order ?? -1
  const isUpgrade = selectedTier && selectedOrder > currentOrder
  const isDowngrade = selectedTier && selectedOrder < currentOrder

  const handleSubmit = async () => {
    if (!selectedTier || selectedTier === currentTier) return
    try {
      setSubmitting(true)
      await api.patch(`/billing/subscribe/${clientId}`, { new_tier: selectedTier })
      toastSuccess(`Plan changed to ${TIERS.find(t => t.value === selectedTier)?.label}`)
      onChanged()
      onClose()
    } catch (err: any) {
      toastError(err.message || 'Failed to change plan')
    } finally {
      setSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Change Plan</h2>
            <p className="text-sm text-gray-500">{clientName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Select new plan</label>
            <div className="grid grid-cols-2 gap-3">
              {TIERS.map(tier => {
                const isCurrent = tier.value === currentTier
                const isSelected = tier.value === selectedTier
                return (
                  <button
                    key={tier.value}
                    onClick={() => !isCurrent && setSelectedTier(tier.value)}
                    disabled={isCurrent}
                    className={`p-4 rounded-lg border-2 text-left transition-all relative ${
                      isCurrent
                        ? 'border-gray-300 bg-gray-50 cursor-default'
                        : isSelected
                        ? 'border-[#035F9E] bg-blue-50 ring-1 ring-[#035F9E]'
                        : 'border-gray-200 hover:border-gray-300 bg-white cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-sm font-semibold ${isSelected ? 'text-[#035F9E]' : 'text-gray-900'}`}>
                        {tier.label}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-medium uppercase tracking-wide px-1.5 py-0.5 rounded bg-gray-200 text-gray-600">
                          Current
                        </span>
                      )}
                    </div>
                    <span className={`block text-sm mt-0.5 ${isSelected ? 'text-[#035F9E]' : 'text-gray-500'}`}>
                      {tier.price}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {selectedTier && (
            <div className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm ${
              isUpgrade
                ? 'bg-green-50 border border-green-200 text-green-700'
                : 'bg-amber-50 border border-amber-200 text-amber-700'
            }`}>
              {isUpgrade ? (
                <ArrowUp className="w-4 h-4 flex-shrink-0" />
              ) : (
                <ArrowDown className="w-4 h-4 flex-shrink-0" />
              )}
              <span>
                {isUpgrade ? 'Upgrade' : 'Downgrade'} from{' '}
                <strong>{TIERS.find(t => t.value === currentTier)?.label}</strong> to{' '}
                <strong>{TIERS.find(t => t.value === selectedTier)?.label}</strong>.
                Billing will be prorated.
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!selectedTier || selectedTier === currentTier || submitting}
            className="px-4 py-2 text-sm font-medium text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors hover:opacity-90"
            style={{ backgroundColor: '#035F9E' }}
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Changing...
              </span>
            ) : (
              'Confirm Change'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
