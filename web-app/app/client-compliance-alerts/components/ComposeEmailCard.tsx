'use client'

import { useState, useEffect } from 'react'
import { AlertFormData } from './ComposeAlertTab'
import EmailPreviewModal from './EmailPreviewModal'
import SaveTemplateModal from './SaveTemplateModal'
import { useAuth } from '@/context/AuthContext'

interface ComposeEmailCardProps {
  formData: AlertFormData
  updateFormData: (updates: Partial<AlertFormData>) => void
}

const MERGE_FIELDS = [
  { key: '{{client_name}}', label: 'Client Name' },
  { key: '{{primary_contact_name}}', label: 'Primary Contact Name' },
  { key: '{{state_list}}', label: 'State List' },
  { key: '{{license_type_list}}', label: 'License Type List' },
  { key: '{{today_date}}', label: 'Today\'s Date' },
]

interface AlertTemplate {
  id: string
  name: string
  description?: string
  subject: string
  bodyText: string
  bodyHtml?: string
  createdAt: string
}

export default function ComposeEmailCard({
  formData,
  updateFormData,
}: ComposeEmailCardProps) {
  const [showPreview, setShowPreview] = useState(false)
  const [showSaveTemplate, setShowSaveTemplate] = useState(false)
  const [savingTemplate, setSavingTemplate] = useState(false)
  const [templates, setTemplates] = useState<AlertTemplate[]>([])
  const [loadingTemplates, setLoadingTemplates] = useState(false)
  const [textareaRef, setTextareaRef] = useState<HTMLTextAreaElement | null>(null)
  
  // Get auth context
  const auth = useAuth()
  const user = auth?.user || null

  // Load templates on mount
  useEffect(() => {
    loadTemplates()
  }, [])

  const loadTemplates = async () => {
    setLoadingTemplates(true)
    try {
      const response = await fetch('/api/client-compliance-alerts/templates')
      if (response.ok) {
        const data = await response.json()
        setTemplates(data)
      }
    } catch (error) {
      console.error('Error loading templates:', error)
    } finally {
      setLoadingTemplates(false)
    }
  }

  const handleLoadTemplate = async (templateId: string) => {
    try {
      const response = await fetch(`/api/client-compliance-alerts/templates/${templateId}`)
      if (response.ok) {
        const template = await response.json()
        updateFormData({
          subject: template.subject,
          bodyText: template.bodyText,
        })
      } else {
        alert('Failed to load template')
      }
    } catch (error) {
      console.error('Error loading template:', error)
      alert('Failed to load template')
    }
  }

  const handleSaveTemplate = async (name: string, description: string) => {
    if (!formData.subject.trim() || !formData.bodyText.trim()) {
      alert('Subject and body cannot be empty')
      return
    }

    setSavingTemplate(true)
    try {
      const response = await fetch('/api/client-compliance-alerts/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          subject: formData.subject,
          bodyText: formData.bodyText,
          bodyHtml: formData.bodyText, // For now, same as text
          createdByUserId: user?.id,
        }),
      })

      if (response.ok) {
        await loadTemplates() // Refresh templates list
        setShowSaveTemplate(false)
        alert('Template saved successfully!')
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to save template')
      }
    } catch (error) {
      console.error('Error saving template:', error)
      alert('Failed to save template')
    } finally {
      setSavingTemplate(false)
    }
  }

  const insertMergeField = (field: string) => {
    if (textareaRef) {
      const start = textareaRef.selectionStart
      const end = textareaRef.selectionEnd
      const text = formData.bodyText
      const newText = text.substring(0, start) + field + text.substring(end)
      updateFormData({ bodyText: newText })
      
      // Set cursor position after inserted field
      setTimeout(() => {
        if (textareaRef) {
          textareaRef.focus()
          textareaRef.setSelectionRange(start + field.length, start + field.length)
        }
      }, 0)
    } else {
      // Fallback: append to end
      updateFormData({ bodyText: formData.bodyText + field })
    }
  }

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6" style={{ pointerEvents: 'auto' }}>
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Step 2: Compose Email
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Draft the regulatory or compliance update that will be sent to the selected client contacts.
          </p>
        </div>

        {/* From + Template Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              From
            </label>
            <select
              value={formData.fromAddress || 'compliance@easeca.com'}
              onChange={(e) => updateFormData({ fromAddress: e.target.value })}
              className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              disabled={false}
            >
              <option value="compliance@easeca.com">compliance@easeca.com</option>
              <option value="updates@easeca.com">updates@easeca.com</option>
              <option value="digest@easeca.com">digest@easeca.com</option>
            </select>
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Load Template
              </label>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    handleLoadTemplate(e.target.value)
                    e.target.value = '' // Reset selection
                  }
                }}
                className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                disabled={loadingTemplates}
              >
                <option value="">Select a template...</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                    {template.description ? ` - ${template.description}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setShowSaveTemplate(true)}
                disabled={!formData.subject.trim() || !formData.bodyText.trim()}
                className="px-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Save as Template
              </button>
            </div>
          </div>
        </div>

        {/* Subject Line */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Subject
          </label>
          <input
            type="text"
            value={formData.subject || ''}
            onChange={(e) => {
              updateFormData({ subject: e.target.value })
            }}
            placeholder="e.g., Important Regulatory Update for Your [State] Licenses"
            className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={false}
            readOnly={false}
            autoComplete="off"
          />
        </div>

        {/* Body + Merge Fields */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Body
            </label>
            <textarea
              ref={setTextareaRef}
              value={formData.bodyText || ''}
              onChange={(e) => {
                updateFormData({ bodyText: e.target.value })
              }}
              placeholder={`Hi {{primary_contact_name}},\n\n[Write your update here…]`}
              rows={12}
              className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={false}
              readOnly={false}
              autoComplete="off"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Available Variables
            </label>
            <div className="border border-gray-200 dark:border-gray-700 rounded-md p-3 space-y-2 bg-gray-50 dark:bg-gray-900/50">
              {MERGE_FIELDS.map((field) => (
                <button
                  key={field.key}
                  onClick={() => insertMergeField(field.key)}
                  className="w-full text-left px-3 py-2 text-xs border border-gray-300 dark:border-gray-600 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
                >
                  <div className="font-mono text-blue-600 dark:text-blue-400">{field.key}</div>
                  <div className="text-gray-600 dark:text-gray-400">{field.label}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Preview Email Button */}
        <div>
          <button
            onClick={() => setShowPreview(true)}
            className="px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md text-sm font-medium transition-colors"
          >
            Preview Email
          </button>
        </div>
      </div>

      {showPreview && (
        <EmailPreviewModal
          formData={formData}
          onClose={() => setShowPreview(false)}
        />
      )}

      {showSaveTemplate && (
        <SaveTemplateModal
          isOpen={showSaveTemplate}
          onClose={() => setShowSaveTemplate(false)}
          onSave={handleSaveTemplate}
          subject={formData.subject}
          bodyText={formData.bodyText}
          saving={savingTemplate}
        />
      )}
    </>
  )
}

