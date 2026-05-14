'use client'

import { X } from 'lucide-react'
import { AlertFormData } from './ComposeAlertTab'

interface ConfirmSendModalProps {
  formData: AlertFormData
  selectedCount: number
  onConfirm: () => void
  onClose: () => void
}

export default function ConfirmSendModal({
  formData,
  selectedCount,
  onConfirm,
  onClose,
}: ConfirmSendModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Confirm Alert</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            You are about to {formData.sendTiming === 'now' ? 'send' : 'schedule'} an alert to{' '}
            <strong>{selectedCount}</strong> client{selectedCount !== 1 ? 's' : ''}.
          </p>
          <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 space-y-2 text-sm">
            <div>
              <span className="text-gray-600 dark:text-gray-400">Subject: </span>
              <span className="text-gray-900 dark:text-white font-medium">{formData.subject}</span>
            </div>
            <div>
              <span className="text-gray-600 dark:text-gray-400">From: </span>
              <span className="text-gray-900 dark:text-white">{formData.fromAddress}</span>
            </div>
            {formData.sendTiming === 'later' && formData.sendDate && formData.sendTime && (
              <div>
                <span className="text-gray-600 dark:text-gray-400">Scheduled for: </span>
                <span className="text-gray-900 dark:text-white">
                  {new Date(`${formData.sendDate}T${formData.sendTime}`).toLocaleString('en-US', {
                    timeZone: 'America/Detroit',
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md text-sm font-medium transition-colors"
          >
            Back
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium transition-colors"
          >
            Confirm & {formData.sendTiming === 'now' ? 'Send' : 'Schedule'}
          </button>
        </div>
      </div>
    </div>
  )
}





