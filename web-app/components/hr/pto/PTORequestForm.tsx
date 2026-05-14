'use client'

import { useState } from 'react'
import { Calendar, Loader2 } from 'lucide-react'

interface PTORequestFormProps {
  employeeId: string
  onSuccess?: () => void
}

export default function PTORequestForm({ employeeId, onSuccess }: PTORequestFormProps) {
  const [requestType, setRequestType] = useState<'PTO' | 'SICK' | 'UNPAID' | 'HOLIDAY'>('PTO')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const calculateDays = () => {
    if (!startDate || !endDate) return 0
    const start = new Date(startDate)
    const end = new Date(endDate)
    const diffTime = Math.abs(end.getTime() - start.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
    return diffDays
  }

  const totalDays = calculateDays()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!startDate || !endDate) {
      alert('Please select start and end dates')
      return
    }

    if (totalDays <= 0) {
      alert('End date must be after start date')
      return
    }

    try {
      setSubmitting(true)
      const response = await fetch('/api/hr/pto-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee_id: employeeId,
          request_type: requestType,
          start_date: startDate,
          end_date: endDate,
          total_days: totalDays,
          reason: reason || null,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to submit PTO request')
      }

      if (onSuccess) onSuccess()
      alert('PTO request submitted successfully')

      setStartDate('')
      setEndDate('')
      setReason('')
    } catch (error: any) {
      alert(error.message || 'Failed to submit PTO request')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 2px 4px rgba(0,0,0,0.1)', padding: 24 }}>
        <h3 style={{ fontSize: 18, fontWeight: 600, color: '#111827', marginBottom: 16 }}>Request Time Off</h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Request Type */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 8 }}>
              Request Type
            </label>
            <select
              value={requestType}
              onChange={(e) => setRequestType(e.target.value as any)}
              style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: 6, background: '#FFFFFF', color: '#111827', fontSize: 13 }}
              required
            >
              <option value="PTO">PTO</option>
              <option value="SICK">Sick Leave</option>
              <option value="UNPAID">Unpaid Leave</option>
              <option value="HOLIDAY">Holiday</option>
            </select>
          </div>

          {/* Date Range */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 8 }}>
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: 6, background: '#FFFFFF', color: '#111827', fontSize: 13, boxSizing: 'border-box' }}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 8 }}>
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate}
                style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: 6, background: '#FFFFFF', color: '#111827', fontSize: 13, boxSizing: 'border-box' }}
                required
              />
            </div>
          </div>

          {/* Total Days */}
          {startDate && endDate && (
            <div style={{ padding: 16, background: '#EFF6FF', borderRadius: 6 }}>
              <p style={{ fontSize: 13, color: '#4B5563' }}>Total Days</p>
              <p style={{ fontSize: 24, fontWeight: 700, color: '#035F9E' }}>{totalDays} days</p>
            </div>
          )}

          {/* Reason */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 8 }}>
              Reason (optional)
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: 6, background: '#FFFFFF', color: '#111827', fontSize: 13, boxSizing: 'border-box' }}
              placeholder="Add any additional details about your request..."
            />
          </div>

          {/* Submit Button */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <button
              type="submit"
              disabled={submitting || !startDate || !endDate}
              style={{
                padding: '8px 24px',
                background: '#035F9E',
                color: '#FFFFFF',
                borderRadius: 6,
                border: 'none',
                cursor: (submitting || !startDate || !endDate) ? 'not-allowed' : 'pointer',
                opacity: (submitting || !startDate || !endDate) ? 0.5 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13,
              }}
            >
              {submitting ? (
                <>
                  <Loader2 style={{ width: 16, height: 16, animation: 'spin 1s linear infinite' }} />
                  Submitting...
                </>
              ) : (
                <>
                  <Calendar style={{ width: 16, height: 16 }} />
                  Submit Request
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  )
}
