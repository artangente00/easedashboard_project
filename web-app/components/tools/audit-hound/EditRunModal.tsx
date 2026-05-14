'use client'

import React, { useState, useEffect } from 'react'
import { X, Calendar } from 'lucide-react'

interface EditRunModalProps {
  isOpen: boolean
  onClose: () => void
  clientId: string
  runId: string
  runData: any
  onSuccess: () => void
}

export default function EditRunModal({ isOpen, onClose, clientId, runId, runData, onSuccess }: EditRunModalProps) {
  const [formData, setFormData] = useState({
    runLabel: '',
    runType: 'monthly_monitor',
    cycleId: '',
    runDate: '',
    status: 'not_started',
    scopeSummary: '',
    platformsCovered: [] as string[],
    urlsReviewed: [] as string[],
    notes: '',
  })
  const [cycles, setCycles] = useState<any[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newPlatform, setNewPlatform] = useState('')
  const [newUrl, setNewUrl] = useState('')

  useEffect(() => {
    if (isOpen && runData) {
      loadCycles()
      setFormData({
        runLabel: runData.run_label || '',
        runType: runData.run_type || 'monthly_monitor',
        cycleId: runData.cycle_id || '',
        runDate: runData.run_date ? (new Date(runData.run_date).toISOString().split('T')[0] ?? '') : '',
        status: runData.status || 'not_started',
        scopeSummary: runData.scope_summary || '',
        platformsCovered: Array.isArray(runData.platforms_covered) ? runData.platforms_covered : [],
        urlsReviewed: Array.isArray(runData.urls_reviewed) ? runData.urls_reviewed : [],
        notes: runData.notes || '',
      })
    }
  }, [isOpen, runData])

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch(`/api/clients/${clientId}/audit-hound/runs/${runId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          runLabel: formData.runLabel,
          runType: formData.runType,
          cycleId: formData.cycleId || null,
          runDate: formData.runDate || null,
          status: formData.status,
          scopeSummary: formData.scopeSummary || null,
          platformsCovered: formData.platformsCovered.length > 0 ? formData.platformsCovered : null,
          urlsReviewed: formData.urlsReviewed.length > 0 ? formData.urlsReviewed : null,
          notes: formData.notes || null,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to update run')
      }

      onSuccess()
      onClose()
    } catch (err: any) {
      setError(err.message || 'Failed to update run')
    } finally {
      setIsSubmitting(false)
    }
  }

  const addPlatform = () => {
    if (newPlatform.trim() && !formData.platformsCovered.includes(newPlatform.trim())) {
      setFormData({
        ...formData,
        platformsCovered: [...formData.platformsCovered, newPlatform.trim()],
      })
      setNewPlatform('')
    }
  }

  const removePlatform = (platform: string) => {
    setFormData({
      ...formData,
      platformsCovered: formData.platformsCovered.filter(p => p !== platform),
    })
  }

  const addUrl = () => {
    if (newUrl.trim() && !formData.urlsReviewed.includes(newUrl.trim())) {
      setFormData({
        ...formData,
        urlsReviewed: [...formData.urlsReviewed, newUrl.trim()],
      })
      setNewUrl('')
    }
  }

  const removeUrl = (url: string) => {
    setFormData({
      ...formData,
      urlsReviewed: formData.urlsReviewed.filter(u => u !== url),
    })
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Edit Run</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
              <p className="text-red-800 dark:text-red-400 text-sm">{error}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Run Label *
            </label>
            <input
              type="text"
              required
              value={formData.runLabel}
              onChange={(e) => setFormData({ ...formData, runLabel: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="e.g., Dec 2025 Monthly Monitor"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Run Type *
              </label>
              <select
                required
                value={formData.runType}
                onChange={(e) => setFormData({ ...formData, runType: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="monthly_monitor">Monthly Monitor</option>
                <option value="quarterly_monitor">Quarterly Monitor</option>
                <option value="ad_hoc">Ad Hoc</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status *
              </label>
              <select
                required
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="not_started">Not Started</option>
                <option value="queued">Queued</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="validated">Validated</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Cycle (Optional)
              </label>
              <select
                value={formData.cycleId}
                onChange={(e) => setFormData({ ...formData, cycleId: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">None</option>
                {cycles.map((cycle) => (
                  <option key={cycle.id} value={cycle.id}>
                    {cycle.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Run Date
              </label>
              <input
                type="date"
                value={formData.runDate}
                onChange={(e) => setFormData({ ...formData, runDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Scope Summary
            </label>
            <textarea
              value={formData.scopeSummary}
              onChange={(e) => setFormData({ ...formData, scopeSummary: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="e.g., Corporate Team website, FB Page, Instagram account, 3 LinkedIn profiles"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Platforms Covered
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newPlatform}
                onChange={(e) => setNewPlatform(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addPlatform())}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="e.g., website, facebook, instagram"
              />
              <button
                type="button"
                onClick={addPlatform}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.platformsCovered.map((platform) => (
                <span
                  key={platform}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-400 rounded-full text-sm"
                >
                  {platform}
                  <button
                    type="button"
                    onClick={() => removePlatform(platform)}
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              URLs Reviewed
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="url"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addUrl())}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="https://example.com"
              />
              <button
                type="button"
                onClick={addUrl}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Add
              </button>
            </div>
            <div className="space-y-1">
              {formData.urlsReviewed.map((url, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700/50 rounded">
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 dark:text-blue-400 hover:underline truncate flex-1"
                  >
                    {url}
                  </a>
                  <button
                    type="button"
                    onClick={() => removeUrl(url)}
                    className="ml-2 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Internal notes about this run..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}





