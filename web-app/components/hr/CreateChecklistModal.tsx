'use client'

import { useState, useEffect } from 'react'
import { X, Loader2, AlertCircle, CheckCircle2, Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react'

interface CreateChecklistModalProps {
  isOpen: boolean
  onClose: () => void
  employeeId: string
  checklistType: 'ONBOARDING' | 'OFFBOARDING'
  onSuccess: () => void
}

interface ChecklistItem {
  id: string
  item_text: string
  category: 'ACCOUNTS' | 'EQUIPMENT' | 'TRAINING' | 'DOCUMENTS' | 'OTHER'
  order: number
}

const ONBOARDING_TEMPLATE: Omit<ChecklistItem, 'id'>[] = [
  { item_text: 'Create email account', category: 'ACCOUNTS', order: 0 },
  { item_text: 'Set up system access (Clerk account)', category: 'ACCOUNTS', order: 1 },
  { item_text: 'Assign laptop/computer', category: 'EQUIPMENT', order: 2 },
  { item_text: 'Assign phone (if applicable)', category: 'EQUIPMENT', order: 3 },
  { item_text: 'Complete I-9 form', category: 'DOCUMENTS', order: 4 },
  { item_text: 'Complete W-4 form', category: 'DOCUMENTS', order: 5 },
  { item_text: 'Sign employee handbook acknowledgment', category: 'DOCUMENTS', order: 6 },
  { item_text: 'Sign confidentiality agreement', category: 'DOCUMENTS', order: 7 },
  { item_text: 'Complete safety training', category: 'TRAINING', order: 8 },
  { item_text: 'Complete orientation', category: 'TRAINING', order: 9 },
]

const OFFBOARDING_TEMPLATE: Omit<ChecklistItem, 'id'>[] = [
  { item_text: 'Return laptop/computer', category: 'EQUIPMENT', order: 0 },
  { item_text: 'Return phone', category: 'EQUIPMENT', order: 1 },
  { item_text: 'Return keys/access cards', category: 'EQUIPMENT', order: 2 },
  { item_text: 'Revoke email access', category: 'ACCOUNTS', order: 3 },
  { item_text: 'Revoke system access', category: 'ACCOUNTS', order: 4 },
  { item_text: 'Final payroll processing', category: 'DOCUMENTS', order: 5 },
  { item_text: 'Exit interview', category: 'DOCUMENTS', order: 6 },
  { item_text: 'COBRA notification (if applicable)', category: 'DOCUMENTS', order: 7 },
]

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  border: '1px solid #D1D5DB',
  borderRadius: 6,
  background: '#FFFFFF',
  color: '#111827',
  fontSize: 13,
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 500,
  color: '#374151',
  marginBottom: 4,
}

const errorStyle: React.CSSProperties = {
  fontSize: 11,
  color: '#DC3545',
  marginTop: 4,
}

export default function CreateChecklistModal({
  isOpen,
  onClose,
  employeeId,
  checklistType,
  onSuccess,
}: CreateChecklistModalProps) {
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState<string | null>(null)
  const [items, setItems] = useState<ChecklistItem[]>([])

  useEffect(() => {
    if (isOpen) {
      // Pre-populate with template items
      const template = checklistType === 'ONBOARDING' ? ONBOARDING_TEMPLATE : OFFBOARDING_TEMPLATE
      setItems(
        template.map((item, index) => ({
          id: `temp-${index}`,
          ...item,
        }))
      )
    }
  }, [isOpen, checklistType])

  const addItem = () => {
    const newItem: ChecklistItem = {
      id: `temp-${Date.now()}`,
      item_text: '',
      category: 'OTHER',
      order: items.length,
    }
    setItems([...items, newItem])
  }

  const removeItem = (id: string) => {
    setItems(items.filter((item) => item.id !== id).map((item, index) => ({ ...item, order: index })))
  }

  const updateItem = (id: string, field: keyof ChecklistItem, value: any) => {
    setItems(
      items.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    )
  }

  const moveItem = (id: string, direction: 'up' | 'down') => {
    const index = items.findIndex((item) => item.id === id)
    if (index === -1) return

    const newIndex = direction === 'up' ? index - 1 : index + 1
    if (newIndex < 0 || newIndex >= items.length) return

    const newItems = [...items]
    ;[newItems[index], newItems[newIndex]] = [newItems[newIndex]!, newItems[index]!]
    
    // Update order values
    newItems.forEach((item, idx) => {
      item.order = idx
    })
    
    setItems(newItems)
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (items.length === 0) {
      newErrors.items = 'At least one checklist item is required'
    }

    items.forEach((item, index) => {
      if (!item.item_text || item.item_text.trim().length < 3) {
        newErrors[`item-${index}-text`] = 'Item text is required (minimum 3 characters)'
      }
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setLoading(true)
    setErrors({})
    setSuccess(null)

    try {
      const response = await fetch('/api/hr/checklists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee_id: employeeId,
          checklist_type: checklistType,
          items: items.map((item) => ({
            item_text: item.item_text.trim(),
            category: item.category,
            order: item.order,
          })),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create checklist')
      }

      setSuccess(`${checklistType === 'ONBOARDING' ? 'Onboarding' : 'Offboarding'} checklist created successfully!`)
      
      // Reset form
      const template = checklistType === 'ONBOARDING' ? ONBOARDING_TEMPLATE : OFFBOARDING_TEMPLATE
      setItems(
        template.map((item, index) => ({
          id: `temp-${index}`,
          ...item,
        }))
      )

      // Close modal and refresh after short delay
      setTimeout(() => {
        onClose()
        onSuccess()
      }, 1500)
    } catch (error: any) {
      console.error('Error creating checklist:', error)
      setErrors({ submit: error.message || 'Failed to create checklist. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
      <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', maxWidth: 768, width: '100%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 24, borderBottom: '1px solid #E2E8F0' }}>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>
              Create {checklistType === 'ONBOARDING' ? 'Onboarding' : 'Offboarding'} Checklist
            </h2>
            <p style={{ fontSize: 13, color: '#4B5563', marginTop: 4 }}>
              Create a structured checklist for {checklistType === 'ONBOARDING' ? 'new employee onboarding' : 'employee offboarding'}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ padding: 8, borderRadius: 6, background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <X style={{ width: 24, height: 24, color: '#4B5563' }} />
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3 style={{ fontSize: 18, fontWeight: 600, color: '#111827' }}>Checklist Items</h3>
              <button
                type="button"
                onClick={addItem}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: '#035F9E', color: '#FFFFFF', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 13 }}
              >
                <Plus style={{ width: 16, height: 16 }} />
                Add Item
              </button>
            </div>

            {items.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '32px 0', color: '#6B7280' }}>
                <p>No items yet. Click &quot;Add Item&quot; to get started.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {items.map((item, index) => (
                  <div
                    key={item.id}
                    style={{ padding: 16, border: '1px solid #E2E8F0', borderRadius: 6, background: '#FAFBFC' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 8 }}>
                        <button
                          type="button"
                          onClick={() => moveItem(item.id, 'up')}
                          disabled={index === 0}
                          style={{ padding: 4, borderRadius: 4, background: 'none', border: 'none', cursor: index === 0 ? 'not-allowed' : 'pointer', opacity: index === 0 ? 0.5 : 1 }}
                        >
                          <ChevronUp style={{ width: 16, height: 16, color: '#4B5563' }} />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(item.id, 'down')}
                          disabled={index === items.length - 1}
                          style={{ padding: 4, borderRadius: 4, background: 'none', border: 'none', cursor: index === items.length - 1 ? 'not-allowed' : 'pointer', opacity: index === items.length - 1 ? 0.5 : 1 }}
                        >
                          <ChevronDown style={{ width: 16, height: 16, color: '#4B5563' }} />
                        </button>
                      </div>

                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div>
                          <label style={labelStyle}>
                            Item Text <span style={{ color: '#DC3545' }}>*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={item.item_text}
                            onChange={(e) => updateItem(item.id, 'item_text', e.target.value)}
                            style={inputStyle}
                            placeholder="e.g., Create email account"
                          />
                          {errors[`item-${index}-text`] && (
                            <p style={errorStyle}>{errors[`item-${index}-text`]}</p>
                          )}
                        </div>

                        <div>
                          <label style={labelStyle}>
                            Category <span style={{ color: '#DC3545' }}>*</span>
                          </label>
                          <select
                            value={item.category}
                            onChange={(e) => updateItem(item.id, 'category', e.target.value)}
                            style={inputStyle}
                            required
                          >
                            <option value="ACCOUNTS">Accounts</option>
                            <option value="EQUIPMENT">Equipment</option>
                            <option value="TRAINING">Training</option>
                            <option value="DOCUMENTS">Documents</option>
                            <option value="OTHER">Other</option>
                          </select>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        style={{ padding: 8, color: '#DC3545', background: 'none', border: 'none', borderRadius: 6, cursor: 'pointer' }}
                      >
                        <Trash2 style={{ width: 16, height: 16 }} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {errors.items && (
              <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6, padding: 12 }}>
                <p style={{ fontSize: 13, color: '#991B1B' }}>{errors.items}</p>
              </div>
            )}
          </div>

          {/* Error Message */}
          {errors.submit && (
            <div style={{ marginTop: 16, background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6, padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle style={{ width: 20, height: 20, color: '#DC3545' }} />
                <p style={{ fontSize: 13, color: '#991B1B' }}>{errors.submit}</p>
              </div>
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div style={{ marginTop: 16, background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 6, padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 style={{ width: 20, height: 20, color: '#28A745' }} />
                <p style={{ fontSize: 13, color: '#166534' }}>{success}</p>
              </div>
            </div>
          )}
        </form>

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 12, padding: 24, borderTop: '1px solid #E2E8F0' }}>
          <button
            type="button"
            onClick={onClose}
            style={{ padding: '8px 16px', color: '#374151', background: 'none', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13 }}
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={loading || items.length === 0}
            style={{
              padding: '8px 16px',
              background: '#035F9E',
              color: '#FFFFFF',
              borderRadius: 6,
              border: 'none',
              cursor: (loading || items.length === 0) ? 'not-allowed' : 'pointer',
              opacity: (loading || items.length === 0) ? 0.5 : 1,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            {loading && <Loader2 style={{ width: 16, height: 16 }} />}
            {loading ? 'Creating...' : 'Create Checklist'}
          </button>
        </div>
      </div>
    </div>
  )
}
