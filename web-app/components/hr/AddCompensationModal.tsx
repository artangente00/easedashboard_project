'use client'

import { useState } from 'react'
import { X, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'

interface AddCompensationModalProps {
  isOpen: boolean
  onClose: () => void
  employeeId: string
  onSuccess: () => void
}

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

export default function AddCompensationModal({
  isOpen,
  onClose,
  employeeId,
  onSuccess,
}: AddCompensationModalProps) {
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    pay_type: 'HOURLY' as 'HOURLY' | 'SALARIED',
    pay_rate: '',
    pay_frequency: 'WEEKLY' as 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY',
    effective_date: '',
    end_date: '',
    notes: '',
  })

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.pay_type) {
      newErrors.pay_type = 'Pay type is required'
    }

    if (!formData.pay_rate || parseFloat(formData.pay_rate) <= 0) {
      newErrors.pay_rate = 'Pay rate must be greater than 0'
    }

    if (!formData.pay_frequency) {
      newErrors.pay_frequency = 'Pay frequency is required'
    }

    if (!formData.effective_date) {
      newErrors.effective_date = 'Effective date is required'
    }

    if (formData.end_date && formData.effective_date) {
      const effectiveDate = new Date(formData.effective_date)
      const endDate = new Date(formData.end_date)
      if (endDate <= effectiveDate) {
        newErrors.end_date = 'End date must be after effective date'
      }
    }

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
      const response = await fetch(`/api/hr/employees/${employeeId}/compensation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pay_type: formData.pay_type,
          pay_rate: parseFloat(formData.pay_rate),
          pay_frequency: formData.pay_frequency,
          effective_date: formData.effective_date,
          end_date: formData.end_date || null,
          notes: formData.notes || null,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create compensation record')
      }

      setSuccess('Compensation record created successfully!')
      
      // Reset form
      setFormData({
        pay_type: 'HOURLY',
        pay_rate: '',
        pay_frequency: 'WEEKLY',
        effective_date: '',
        end_date: '',
        notes: '',
      })

      // Close modal and refresh after short delay
      setTimeout(() => {
        onClose()
        onSuccess()
      }, 1500)
    } catch (error: any) {
      console.error('Error creating compensation:', error)
      setErrors({ submit: error.message || 'Failed to create compensation record. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
      <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', maxWidth: 672, width: '100%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 24, borderBottom: '1px solid #E2E8F0' }}>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>Add Compensation</h2>
            <p style={{ fontSize: 13, color: '#4B5563', marginTop: 4 }}>
              Add a new compensation record for this employee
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
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={labelStyle}>
                  Pay Type <span style={{ color: '#DC3545' }}>*</span>
                </label>
                <select
                  value={formData.pay_type}
                  onChange={(e) => setFormData({ ...formData, pay_type: e.target.value as any })}
                  style={inputStyle}
                  required
                >
                  <option value="HOURLY">Hourly</option>
                  <option value="SALARIED">Salaried</option>
                </select>
                {errors.pay_type && (
                  <p style={errorStyle}>{errors.pay_type}</p>
                )}
              </div>

              <div>
                <label style={labelStyle}>
                  Pay Frequency <span style={{ color: '#DC3545' }}>*</span>
                </label>
                <select
                  value={formData.pay_frequency}
                  onChange={(e) => setFormData({ ...formData, pay_frequency: e.target.value as any })}
                  style={inputStyle}
                  required
                >
                  <option value="WEEKLY">Weekly</option>
                  <option value="BIWEEKLY">Biweekly</option>
                  <option value="MONTHLY">Monthly</option>
                </select>
                {errors.pay_frequency && (
                  <p style={errorStyle}>{errors.pay_frequency}</p>
                )}
              </div>
            </div>

            <div>
              <label style={labelStyle}>
                Pay Rate <span style={{ color: '#DC3545' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: 13 }}>$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={formData.pay_rate}
                  onChange={(e) => setFormData({ ...formData, pay_rate: e.target.value })}
                  style={{ ...inputStyle, paddingLeft: 28 }}
                  placeholder="0.00"
                />
              </div>
              {errors.pay_rate && (
                <p style={errorStyle}>{errors.pay_rate}</p>
              )}
              <p style={{ fontSize: 11, color: '#6B7280', marginTop: 4 }}>
                {formData.pay_type === 'HOURLY' ? 'Per hour' : 'Annual salary'}
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={labelStyle}>
                  Effective Date <span style={{ color: '#DC3545' }}>*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.effective_date}
                  onChange={(e) => setFormData({ ...formData, effective_date: e.target.value })}
                  style={inputStyle}
                />
                {errors.effective_date && (
                  <p style={errorStyle}>{errors.effective_date}</p>
                )}
              </div>

              <div>
                <label style={labelStyle}>End Date (Optional)</label>
                <input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  style={inputStyle}
                />
                {errors.end_date && (
                  <p style={errorStyle}>{errors.end_date}</p>
                )}
                <p style={{ fontSize: 11, color: '#6B7280', marginTop: 4 }}>
                  Leave blank if this is the current compensation
                </p>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Notes (Optional)</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                style={{ ...inputStyle, resize: 'vertical' }}
                placeholder="Additional notes about this compensation change..."
              />
            </div>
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
            disabled={loading}
            style={{
              padding: '8px 16px',
              background: '#035F9E',
              color: '#FFFFFF',
              borderRadius: 6,
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.5 : 1,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            {loading && <Loader2 style={{ width: 16, height: 16 }} />}
            {loading ? 'Creating...' : 'Add Compensation'}
          </button>
        </div>
      </div>
    </div>
  )
}
