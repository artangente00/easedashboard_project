'use client'

import { useState, useEffect } from 'react'
import { X, Loader2, AlertCircle, CheckCircle2, Calendar } from 'lucide-react'

interface AddPTORequestModalProps {
  isOpen: boolean
  onClose: () => void
  employeeId: string
  onSuccess: () => void
}

interface PTOBalance {
  pto_balance: number
  sick_balance: number
  year: number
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

export default function AddPTORequestModal({
  isOpen,
  onClose,
  employeeId,
  onSuccess,
}: AddPTORequestModalProps) {
  const [loading, setLoading] = useState(false)
  const [loadingBalance, setLoadingBalance] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState<string | null>(null)
  const [ptoBalance, setPtoBalance] = useState<PTOBalance | null>(null)

  const [formData, setFormData] = useState({
    request_type: 'PTO' as 'PTO' | 'SICK' | 'UNPAID' | 'HOLIDAY',
    start_date: '',
    end_date: '',
    reason: '',
  })

  // Fetch PTO balance when modal opens
  useEffect(() => {
    if (isOpen && employeeId) {
      loadPTOBalance()
    }
  }, [isOpen, employeeId])

  const loadPTOBalance = async () => {
    try {
      setLoadingBalance(true)
      const currentYear = new Date().getFullYear()
      const response = await fetch(`/api/hr/pto-balances/${employeeId}?year=${currentYear}`)
      
      if (response.ok) {
        const data = await response.json()
        setPtoBalance({
          pto_balance: parseFloat(data.pto_balance?.toString() || '0'),
          sick_balance: parseFloat(data.sick_balance?.toString() || '0'),
          year: data.year || currentYear,
        })
      } else {
        // If no balance exists, create one with defaults
        setPtoBalance({
          pto_balance: 0,
          sick_balance: 0,
          year: currentYear,
        })
      }
    } catch (error) {
      console.error('Error loading PTO balance:', error)
      // Set defaults on error
      setPtoBalance({
        pto_balance: 0,
        sick_balance: 0,
        year: new Date().getFullYear(),
      })
    } finally {
      setLoadingBalance(false)
    }
  }

  const calculateDays = (): number => {
    if (!formData.start_date || !formData.end_date) return 0
    const start = new Date(formData.start_date)
    const end = new Date(formData.end_date)
    const diffTime = Math.abs(end.getTime() - start.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
    return diffDays
  }

  const totalDays = calculateDays()

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.request_type) {
      newErrors.request_type = 'Request type is required'
    }

    if (!formData.start_date) {
      newErrors.start_date = 'Start date is required'
    }

    if (!formData.end_date) {
      newErrors.end_date = 'End date is required'
    }

    if (formData.start_date && formData.end_date) {
      const start = new Date(formData.start_date)
      const end = new Date(formData.end_date)
      if (end < start) {
        newErrors.end_date = 'End date must be on or after start date'
      }
    }

    if (totalDays <= 0) {
      newErrors.dates = 'End date must be after start date'
    }

    // Check balance for PTO requests
    if (formData.request_type === 'PTO' && ptoBalance) {
      const availableBalance = parseFloat(ptoBalance.pto_balance.toString())
      if (totalDays > availableBalance) {
        newErrors.balance = `Insufficient PTO balance. Available: ${availableBalance.toFixed(1)} days, Requested: ${totalDays} days`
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
      const response = await fetch('/api/hr/pto-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee_id: employeeId,
          request_type: formData.request_type,
          start_date: formData.start_date,
          end_date: formData.end_date,
          total_days: totalDays,
          reason: formData.reason || null,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit PTO request')
      }

      setSuccess('PTO request submitted successfully!')
      
      // Reset form
      setFormData({
        request_type: 'PTO',
        start_date: '',
        end_date: '',
        reason: '',
      })

      // Close modal and refresh after short delay
      setTimeout(() => {
        onClose()
        onSuccess()
      }, 1500)
    } catch (error: any) {
      console.error('Error creating PTO request:', error)
      setErrors({ submit: error.message || 'Failed to submit PTO request. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  const availableBalance = formData.request_type === 'PTO' 
    ? parseFloat(ptoBalance?.pto_balance?.toString() || '0')
    : formData.request_type === 'SICK'
    ? parseFloat(ptoBalance?.sick_balance?.toString() || '0')
    : null

  const hasInsufficientBalance = formData.request_type === 'PTO' && ptoBalance && totalDays > parseFloat(ptoBalance.pto_balance.toString())

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
      <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', maxWidth: 672, width: '100%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 24, borderBottom: '1px solid #E2E8F0' }}>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>Request Time Off</h2>
            <p style={{ fontSize: 13, color: '#4B5563', marginTop: 4 }}>
              Submit a new PTO, sick leave, or unpaid time off request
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
            {/* PTO Balance Display */}
            {loadingBalance ? (
              <div style={{ padding: 16, background: '#FAFBFC', borderRadius: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Loader2 style={{ width: 16, height: 16, color: '#6B7280' }} />
                  <p style={{ fontSize: 13, color: '#4B5563' }}>Loading balance...</p>
                </div>
              </div>
            ) : ptoBalance && (
              <div style={{ padding: 16, background: '#EFF6FF', borderRadius: 6, border: '1px solid #BFDBFE' }}>
                <h4 style={{ fontSize: 13, fontWeight: 500, color: '#1E3A5F', marginBottom: 8 }}>Current Balance ({ptoBalance.year})</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <p style={{ fontSize: 11, color: '#1E40AF' }}>PTO Balance</p>
                    <p style={{ fontSize: 20, fontWeight: 700, color: '#035F9E' }}>
                      {parseFloat(ptoBalance.pto_balance.toString()).toFixed(1)} days
                    </p>
                  </div>
                  <div>
                    <p style={{ fontSize: 11, color: '#1E40AF' }}>Sick Balance</p>
                    <p style={{ fontSize: 20, fontWeight: 700, color: '#28A745' }}>
                      {parseFloat(ptoBalance.sick_balance.toString()).toFixed(1)} days
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Request Type */}
            <div>
              <label style={labelStyle}>
                Request Type <span style={{ color: '#DC3545' }}>*</span>
              </label>
              <select
                value={formData.request_type}
                onChange={(e) => setFormData({ ...formData, request_type: e.target.value as any })}
                style={inputStyle}
                required
              >
                <option value="PTO">PTO</option>
                <option value="SICK">Sick Leave</option>
                <option value="UNPAID">Unpaid Leave</option>
                <option value="HOLIDAY">Holiday</option>
              </select>
              {errors.request_type && (
                <p style={errorStyle}>{errors.request_type}</p>
              )}
            </div>

            {/* Date Range */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={labelStyle}>
                  Start Date <span style={{ color: '#DC3545' }}>*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  style={inputStyle}
                />
                {errors.start_date && (
                  <p style={errorStyle}>{errors.start_date}</p>
                )}
              </div>
              <div>
                <label style={labelStyle}>
                  End Date <span style={{ color: '#DC3545' }}>*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  min={formData.start_date}
                  style={inputStyle}
                />
                {errors.end_date && (
                  <p style={errorStyle}>{errors.end_date}</p>
                )}
              </div>
            </div>

            {errors.dates && (
              <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6, padding: 12 }}>
                <p style={{ fontSize: 13, color: '#991B1B' }}>{errors.dates}</p>
              </div>
            )}

            {/* Total Days */}
            {formData.start_date && formData.end_date && totalDays > 0 && (
              <div style={{ padding: 16, background: '#FAFBFC', borderRadius: 6 }}>
                <p style={{ fontSize: 13, color: '#4B5563' }}>Total Days</p>
                <p style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>{totalDays} {totalDays === 1 ? 'day' : 'days'}</p>
                {availableBalance !== null && (
                  <p style={{ fontSize: 11, color: '#6B7280', marginTop: 4 }}>
                    Available {formData.request_type === 'PTO' ? 'PTO' : 'Sick'} balance: {availableBalance.toFixed(1)} days
                  </p>
                )}
              </div>
            )}

            {/* Balance Warning */}
            {hasInsufficientBalance && (
              <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 6, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle style={{ width: 20, height: 20, color: '#D97706' }} />
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 500, color: '#92400E' }}>Insufficient Balance</p>
                    <p style={{ fontSize: 11, color: '#92400E', marginTop: 4 }}>
                      You are requesting {totalDays} days but only have {parseFloat(ptoBalance?.pto_balance?.toString() || '0').toFixed(1)} days available.
                      This request may be denied.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {errors.balance && (
              <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle style={{ width: 20, height: 20, color: '#DC3545' }} />
                  <p style={{ fontSize: 13, color: '#991B1B' }}>{errors.balance}</p>
                </div>
              </div>
            )}

            {/* Reason */}
            <div>
              <label style={labelStyle}>Reason (Optional)</label>
              <textarea
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                rows={3}
                style={{ ...inputStyle, resize: 'vertical' }}
                placeholder="Add any additional details about your request..."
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
            disabled={loading || !formData.start_date || !formData.end_date || totalDays <= 0}
            style={{
              padding: '8px 16px',
              background: '#035F9E',
              color: '#FFFFFF',
              borderRadius: 6,
              border: 'none',
              cursor: (loading || !formData.start_date || !formData.end_date || totalDays <= 0) ? 'not-allowed' : 'pointer',
              opacity: (loading || !formData.start_date || !formData.end_date || totalDays <= 0) ? 0.5 : 1,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            {loading && <Loader2 style={{ width: 16, height: 16 }} />}
            {loading ? 'Submitting...' : (
              <>
                <Calendar style={{ width: 16, height: 16 }} />
                Submit Request
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
