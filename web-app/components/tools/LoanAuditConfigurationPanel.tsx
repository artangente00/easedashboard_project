'use client'

import React, { useState, useEffect } from 'react'
import { Settings, CheckCircle, AlertCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

interface LoanAuditConfigurationPanelProps {
  clientId: string
}

export default function LoanAuditConfigurationPanel({ clientId }: LoanAuditConfigurationPanelProps) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  
  const [config, setConfig] = useState({
    selectionMethod: '' as 'FIXED_COUNT' | 'PERCENTAGE' | '',
    fixedCount: 10,
    percentage: 1.0,
    autoCreateCycles: false,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    loadConfig()
  }, [clientId])

  const loadConfig = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/clients/${clientId}/loan-audit-config`)
      if (response.ok) {
        const data = await response.json()
        setConfig({
          selectionMethod: data.config?.loan_audit_selection_method || '',
          fixedCount: data.config?.loan_audit_fixed_count || 10,
          percentage: data.config?.loan_audit_percentage ? Number(data.config.loan_audit_percentage) : 1.0,
          autoCreateCycles: data.config?.loan_audit_auto_create_cycles || false,
        })
      }
    } catch (error) {
      console.error('Error loading config:', error)
      setSaveMessage({ type: 'error', text: 'Failed to load configuration' })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    setSaveMessage(null)
    try {
      const response = await fetch(`/api/clients/${clientId}/loan-audit-config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectionMethod: config.selectionMethod || null,
          fixedCount: config.selectionMethod === 'FIXED_COUNT' ? config.fixedCount : null,
          percentage: config.selectionMethod === 'PERCENTAGE' ? config.percentage : null,
          autoCreateCycles: config.autoCreateCycles,
        }),
      })

      if (response.ok) {
        setSaveMessage({ type: 'success', text: 'Configuration saved successfully!' })
        setTimeout(() => setSaveMessage(null), 3000)
      } else {
        let errorMessage = 'Failed to save configuration'
        try {
          const contentType = response.headers.get('content-type')
          if (contentType && contentType.includes('application/json')) {
            const error = await response.json()
            errorMessage = error.error || errorMessage
          } else {
            errorMessage = `Server error: ${response.status} ${response.statusText}`
          }
        } catch (e) {
          errorMessage = `Server error: ${response.status} ${response.statusText}`
        }
        setSaveMessage({ type: 'error', text: errorMessage })
      }
    } catch (error) {
      console.error('Error saving config:', error)
      setSaveMessage({ type: 'error', text: 'Failed to save configuration' })
    } finally {
      setIsSaving(false)
    }
  }


  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded"></div>
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 space-y-6">
      <div className="flex items-center gap-2">
        <Settings className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Loan Audit Automation</h3>
      </div>

      {/* Selection Method */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Selection Method
        </label>
        {isClientViewer ? (
          <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-white">
            {config.selectionMethod === 'FIXED_COUNT' ? 'Fixed Count (e.g., 10 loans per quarter)' :
             config.selectionMethod === 'PERCENTAGE' ? 'Percentage (e.g., 1-5% of closed loans)' :
             'Not configured'}
          </div>
        ) : (
          <select
            value={config.selectionMethod}
            onChange={(e) => setConfig({ ...config, selectionMethod: e.target.value as any })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="">Select method...</option>
            <option value="FIXED_COUNT">Fixed Count (e.g., 10 loans per quarter)</option>
            <option value="PERCENTAGE">Percentage (e.g., 1-5% of closed loans)</option>
          </select>
        )}
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Choose how loans are selected for audit each quarter
        </p>
      </div>

      {/* Fixed Count */}
      {config.selectionMethod === 'FIXED_COUNT' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Number of Loans Per Quarter
          </label>
          {isClientViewer ? (
            <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-white">
              {config.fixedCount}
            </div>
          ) : (
            <input
              type="number"
              min="1"
              max="1000"
              value={config.fixedCount}
              onChange={(e) => setConfig({ ...config, fixedCount: parseInt(e.target.value) || 10 })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          )}
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            This many loans will be randomly selected for audit each quarter
          </p>
        </div>
      )}

      {/* Percentage */}
      {config.selectionMethod === 'PERCENTAGE' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Percentage of Closed Loans (0-100%)
          </label>
          {isClientViewer ? (
            <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-white">
              {config.percentage}%
            </div>
          ) : (
            <input
              type="number"
              min="0.01"
              max="100"
              step="0.01"
              value={config.percentage}
              onChange={(e) => setConfig({ ...config, percentage: parseFloat(e.target.value) || 1.0 })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          )}
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Example: 2.5% means 2.5% of closed loans will be randomly selected for audit
          </p>
        </div>
      )}

      {/* Auto-Create Cycles */}
      <div className="flex items-center gap-2">
        {isClientViewer ? (
          <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
            config.autoCreateCycles 
              ? 'bg-blue-600 border-blue-600' 
              : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600'
          }`}>
            {config.autoCreateCycles && (
              <CheckCircle className="w-3 h-3 text-white" />
            )}
          </div>
        ) : (
          <input
            type="checkbox"
            id="autoCreate"
            checked={config.autoCreateCycles}
            onChange={(e) => setConfig({ ...config, autoCreateCycles: e.target.checked })}
            className="rounded"
          />
        )}
        <label htmlFor="autoCreate" className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Automatically create quarterly cycles and select loans
        </label>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400 -mt-4">
        When enabled, cycles will be created automatically at the start of each quarter
      </p>

      {/* Save Message */}
      {saveMessage && (
        <div className={`p-3 rounded-lg flex items-center gap-2 ${
          saveMessage.type === 'success' 
            ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300' 
            : 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300'
        }`}>
          {saveMessage.type === 'success' ? (
            <CheckCircle className="w-4 h-4" />
          ) : (
            <AlertCircle className="w-4 h-4" />
          )}
          <span className="text-sm">{saveMessage.text}</span>
        </div>
      )}

      {!isClientViewer && (
        <button
          onClick={handleSave}
          disabled={isSaving || !config.selectionMethod}
          className="w-full px-4 py-2 bg-[#035F9E] text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isSaving ? 'Saving...' : 'Save Configuration'}
        </button>
      )}
    </div>
  )
}

