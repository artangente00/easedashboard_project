'use client'

import React, { useState, useEffect } from 'react'
import { X, Calendar, Building2 } from 'lucide-react'

interface NewRunModalProps {
  isOpen: boolean
  onClose: () => void
  clientId: string
  entityId: string
  entityName: string
  onSuccess: () => void
}

export default function NewRunModal({ isOpen, onClose, clientId, entityId, entityName, onSuccess }: NewRunModalProps) {
  const [formData, setFormData] = useState({
    runType: 'monthly_monitor',
    runLabel: '',
    cycleId: '',
    runDate: '',
    notes: '',
  })
  const [cycles, setCycles] = useState<any[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      loadCycles()
      // Auto-generate run label based on type
      generateRunLabel()
    }
  }, [isOpen, formData.runType])

  const loadCycles = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}/audit-hound/cycles`)
      if (response.ok) {
        const data = await response.json()
        setCycles(data.cycles || [])
      }
    } catch (err) {
      console.error('Error loading cycles:', err)
    }
  }

  const generateRunLabel = () => {
    if (!formData.runLabel) {
      const now = new Date()
      const month = now.toLocaleString('default', { month: 'short' })
      const year = now.getFullYear()
      
      let label = ''
      if (formData.runType === 'monthly_monitor') {
        label = `${month} ${year} Monthly Monitor`
      } else if (formData.runType === 'quarterly_monitor') {
        const quarter = Math.floor(now.getMonth() / 3) + 1
        label = `Q${quarter} ${year} Quarterly Monitor`
      } else {
        label = `Ad-hoc Review - ${month} ${year}`
      }
      
      setFormData(prev => ({ ...prev, runLabel: label }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      // Get current user ID (you may need to adjust this based on your auth setup)
      const userId = 'current-user-id' // TODO: Get from auth context

      const response = await fetch(`/api/clients/${clientId}/audit-hound/runs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          entityId,
          cycleId: formData.cycleId || null,
          runType: formData.runType,
          runLabel: formData.runLabel,
          status: 'not_started',
          runDate: formData.runDate || null,
          performedByUserId: userId,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create run')
      }

      onSuccess()
      onClose()
      // Reset form
      setFormData({
        runType: 'monthly_monitor',
        runLabel: '',
        cycleId: '',
        runDate: '',
        notes: '',
      })
    } catch (err: any) {
      setError(err.message || 'Failed to create run')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        {/* Background overlay */}
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75 dark:bg-gray-900 dark:bg-opacity-75"
          onClick={onClose}
        />

        {/* Modal panel */}
        <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
          <form onSubmit={handleSubmit}>
            {/* Header */}
            <div className="bg-gray-50 dark:bg-gray-900 px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">New Audit Run</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Create a new scanning run for <span className="font-medium">{entityName}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="px-6 py-4 space-y-4">
              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                  <p className="text-sm text-red-800 dark:text-red-400">{error}</p>
                </div>
              )}

              {/* Run Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Run Type <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.runType}
                  onChange={(e) => {
                    setFormData({ ...formData, runType: e.target.value, runLabel: '' })
                  }}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  required
                >
                  <option value="monthly_monitor">Monthly Monitor</option>
                  <option value="quarterly_monitor">Quarterly Monitor</option>
                  <option value="ad_hoc">Ad-hoc Review</option>
                </select>
              </div>

              {/* Run Label */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Run Label <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.runLabel}
                  onChange={(e) => setFormData({ ...formData, runLabel: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., Jan 2025 Monthly Monitor"
                  required
                />
              </div>

              {/* Cycle (Optional) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Link to Cycle (Optional)
                </label>
                <select
                  value={formData.cycleId}
                  onChange={(e) => setFormData({ ...formData, cycleId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">No cycle</option>
                  {cycles.map((cycle) => (
                    <option key={cycle.id} value={cycle.id}>
                      {cycle.label || `${cycle.cycle_type} ${new Date(cycle.cycle_period_start).getFullYear()}`}
                    </option>
                  ))}
                </select>
              </div>

              {/* Run Date (Optional) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Run Date (Optional)
                </label>
                <input
                  type="date"
                  value={formData.runDate}
                  onChange={(e) => setFormData({ ...formData, runDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="bg-gray-50 dark:bg-gray-900 px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Creating...' : 'Create Run'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}





