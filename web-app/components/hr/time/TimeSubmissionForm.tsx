'use client'

import { useState, useEffect } from 'react'
import { Calendar, Clock, Loader2 } from 'lucide-react'

interface TimeSubmissionFormProps {
  employeeId: string
  weekStartDate: Date
  onSuccess?: () => void
}

export default function TimeSubmissionForm({ employeeId, weekStartDate, onSuccess }: TimeSubmissionFormProps) {
  const [totalHours, setTotalHours] = useState('')
  const [regularHours, setRegularHours] = useState('')
  const [overtimeHours, setOvertimeHours] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [dailyBreakdown, setDailyBreakdown] = useState<Record<string, string>>({})

  const weekEndDate = new Date(weekStartDate)
  weekEndDate.setDate(weekEndDate.getDate() + 6)

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  
  useEffect(() => {
    // Initialize daily breakdown
    const breakdown: Record<string, string> = {}
    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStartDate)
      date.setDate(date.getDate() + i)
      breakdown[date.toISOString().split('T')[0] ?? ''] = ''
    }
    setDailyBreakdown(breakdown)
  }, [weekStartDate])

  const calculateTotal = () => {
    const dailyTotal = Object.values(dailyBreakdown).reduce((sum, hours) => {
      return sum + (parseFloat(hours) || 0)
    }, 0)
    
    if (dailyTotal > 0) {
      setTotalHours(dailyTotal.toFixed(2))
      // Auto-calculate regular vs overtime (assuming 40 hours is regular)
      if (dailyTotal > 40) {
        setRegularHours('40')
        setOvertimeHours((dailyTotal - 40).toFixed(2))
      } else {
        setRegularHours(dailyTotal.toFixed(2))
        setOvertimeHours('0')
      }
    }
  }

  useEffect(() => {
    calculateTotal()
  }, [dailyBreakdown])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!totalHours || parseFloat(totalHours) <= 0) {
      alert('Please enter total hours')
      return
    }

    try {
      setSubmitting(true)
      const response = await fetch('/api/hr/time-entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee_id: employeeId,
          week_start_date: weekStartDate.toISOString().split('T')[0],
          week_end_date: weekEndDate.toISOString().split('T')[0],
          total_hours: totalHours,
          regular_hours: regularHours || null,
          overtime_hours: overtimeHours || null,
          daily_breakdown: dailyBreakdown,
          notes: notes || null,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to submit time')
      }

      if (onSuccess) onSuccess()
      alert('Time entry submitted successfully')
    } catch (error: any) {
      alert(error.message || 'Failed to submit time entry')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Week of {weekStartDate.toLocaleDateString()} - {weekEndDate.toLocaleDateString()}
        </h3>

        {/* Daily Breakdown */}
        <div className="space-y-3 mb-6">
          <h4 className="font-medium text-gray-900 dark:text-white">Daily Hours</h4>
          {Object.entries(dailyBreakdown).map(([date, hours]) => {
            const dateObj = new Date(date)
            const dayName = daysOfWeek[dateObj.getDay() === 0 ? 6 : dateObj.getDay() - 1]
            return (
              <div key={date} className="flex items-center gap-4">
                <label className="w-32 text-sm text-gray-600 dark:text-gray-400">
                  {dayName}
                </label>
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  max="24"
                  value={hours}
                  onChange={(e) => {
                    const newBreakdown = { ...dailyBreakdown, [date]: e.target.value }
                    setDailyBreakdown(newBreakdown)
                  }}
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="0"
                />
                <span className="text-sm text-gray-500 dark:text-gray-400">hours</span>
              </div>
            )
          })}
        </div>

        {/* Summary */}
        <div className="grid grid-cols-3 gap-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Total Hours
            </label>
            <input
              type="number"
              step="0.25"
              min="0"
              value={totalHours}
              onChange={(e) => setTotalHours(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-600 dark:text-white"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Regular Hours
            </label>
            <input
              type="number"
              step="0.25"
              min="0"
              value={regularHours}
              onChange={(e) => setRegularHours(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-600 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Overtime Hours
            </label>
            <input
              type="number"
              step="0.25"
              min="0"
              value={overtimeHours}
              onChange={(e) => setOvertimeHours(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-600 dark:text-white"
            />
          </div>
        </div>

        {/* Notes */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Notes (optional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
            placeholder="Add any notes about this time entry..."
          />
        </div>

        {/* Submit Button */}
        <div className="flex justify-end gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Clock className="w-4 h-4" />
                Submit for Approval
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  )
}


