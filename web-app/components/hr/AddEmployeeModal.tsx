'use client'

import { useState, useEffect } from 'react'
import { X, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { STANDARD_DEPARTMENTS } from '@/lib/hr/departments'

interface Manager {
  id: string
  employee_id: string
  first_name: string
  last_name: string
  email: string
  position: string | null
  department: string | null
}

interface AddEmployeeModalProps {
  isOpen?: boolean
  onClose: () => void
  onSuccess?: () => void
  asPage?: boolean // If true, render as page instead of modal
}

type TabId = 'basic' | 'employment' | 'schedule' | 'agreement'

const TABS: { id: TabId; label: string }[] = [
  { id: 'basic', label: 'Basic Information' },
  { id: 'employment', label: 'Employment Details' },
  { id: 'schedule', label: 'Work Schedule' },
  { id: 'agreement', label: 'Agreement' },
]

// Shared style constants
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

const sectionHeadingStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 600,
  color: '#111827',
  marginBottom: 16,
}

const grid2Style: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 16,
}

const grid2Gap2Style: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 8,
}

const grid3Style: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr 1fr',
  gap: 16,
}

const stackStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
}

export default function AddEmployeeModal({ isOpen = true, onClose, onSuccess, asPage = false }: AddEmployeeModalProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<TabId>('basic')
  const [loading, setLoading] = useState(false)
  const [generatingId, setGeneratingId] = useState(false)
  const [managers, setManagers] = useState<Manager[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState<string | null>(null)
  const [showCustomDepartment, setShowCustomDepartment] = useState(false)

  const [formData, setFormData] = useState({
    // Basic Info
    employee_id: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    address: '',
    
    // Employment
    worker_classification: 'EMPLOYEE' as 'EMPLOYEE' | 'INDEPENDENT_CONTRACTOR',
    employment_type: 'FULL_TIME' as 'FULL_TIME' | 'PART_TIME' | 'CONTRACTOR' | 'INTERN',
    employment_status: 'ACTIVE' as 'ACTIVE' | 'ON_LEAVE' | 'TERMINATED' | 'INACTIVE',
    position: '',
    department: '',
    manager_id: '',
    hire_date: '',
    
    // Schedule
    expected_hours_per_week: '',
    min_hours_per_week: '',
    max_hours_per_week: '',
    
    // Agreement
    agreement_file: null as File | null,
    agreement_start_date: '',
    agreement_end_date: '',
  })

  useEffect(() => {
    if (isOpen || asPage) {
      loadManagers()
      generateEmployeeId()
    } else {
      // Reset form state when modal closes
      setShowCustomDepartment(false)
    }
  }, [isOpen, asPage])

  const loadManagers = async () => {
    try {
      const response = await fetch('/api/hr/employees?status=ACTIVE')
      if (response.ok) {
        const data = await response.json()
        setManagers(data)
      }
    } catch (error) {
      console.error('Error loading managers:', error)
    }
  }

  const generateEmployeeId = async () => {
    if (formData.employee_id) return // Don't overwrite if user has entered one
    
    try {
      setGeneratingId(true)
      const response = await fetch('/api/hr/employees/generate-id')
      if (response.ok) {
        const { employee_id } = await response.json()
        setFormData(prev => ({ ...prev, employee_id }))
      }
    } catch (error) {
      console.error('Error generating employee ID:', error)
    } finally {
      setGeneratingId(false)
    }
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    // Basic Info validation
    if (!formData.first_name) newErrors.first_name = 'First name is required'
    if (!formData.last_name) newErrors.last_name = 'Last name is required'
    if (!formData.email) {
      newErrors.email = 'Email is required'
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Invalid email format'
      } else if (formData.worker_classification === 'EMPLOYEE') {
        const emailDomain = formData.email.split('@')[1]?.toLowerCase()
        if (emailDomain !== 'easeca.com') {
          newErrors.email = 'EASE employees must use @easeca.com email address'
        }
      }
    }

    // Employment validation
    if (!formData.hire_date) newErrors.hire_date = 'Hire date is required'

    // Agreement validation
    if (!formData.agreement_file) {
      if (formData.worker_classification === 'EMPLOYEE') {
        newErrors.agreement_file = 'Employment Agreement is required for employees'
      } else {
        newErrors.agreement_file = 'Independent Contractor Agreement is required for contractors'
      }
    }
    if (!formData.agreement_start_date) {
      newErrors.agreement_start_date = 'Agreement start date is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      setActiveTab('basic') // Go to first tab with errors
      return
    }

    setLoading(true)
    setErrors({})
    setSuccess(null)

    // Validate file size before upload (4MB limit to account for Vercel's 4.5MB request body limit)
    if (formData.agreement_file) {
      const maxSize = 4 * 1024 * 1024 // 4MB (Vercel has 4.5MB limit for entire request)
      if (formData.agreement_file.size > maxSize) {
        setErrors({ 
          submit: 'File size too large. Maximum file size is 4MB. Please compress or use a smaller file.',
          agreement_file: 'File size exceeds 4MB limit'
        })
        setLoading(false)
        setActiveTab('agreement')
        return
      }
    }

    try {
      // Create FormData for file upload
      const submitData = new FormData()
      
      // Basic Info
      submitData.append('employee_id', formData.employee_id)
      submitData.append('first_name', formData.first_name)
      submitData.append('last_name', formData.last_name)
      submitData.append('email', formData.email)
      if (formData.phone) submitData.append('phone', formData.phone)
      if (formData.address) submitData.append('address', formData.address)
      
      // Employment
      submitData.append('worker_classification', formData.worker_classification)
      submitData.append('employment_type', formData.employment_type)
      submitData.append('employment_status', formData.employment_status)
      if (formData.position) submitData.append('position', formData.position)
      if (formData.department) submitData.append('department', formData.department)
      if (formData.manager_id) submitData.append('manager_id', formData.manager_id)
      submitData.append('hire_date', formData.hire_date)
      
      // Schedule
      if (formData.expected_hours_per_week) {
        submitData.append('expected_hours_per_week', formData.expected_hours_per_week)
      }
      if (formData.min_hours_per_week) {
        submitData.append('min_hours_per_week', formData.min_hours_per_week)
      }
      if (formData.max_hours_per_week) {
        submitData.append('max_hours_per_week', formData.max_hours_per_week)
      }
      
      // Agreement
      if (formData.agreement_file) {
        submitData.append('agreement_file', formData.agreement_file)
      }
      if (formData.agreement_start_date) {
        submitData.append('agreement_start_date', formData.agreement_start_date)
      }
      if (formData.agreement_end_date) {
        submitData.append('agreement_end_date', formData.agreement_end_date)
      }

      const response = await fetch('/api/hr/employees', {
        method: 'POST',
        body: submitData,
      })

      // Handle non-JSON responses (like 413 Payload Too Large)
      let data
      const contentType = response.headers.get('content-type')
      if (contentType && contentType.includes('application/json')) {
        data = await response.json()
      } else {
        // For non-JSON responses (like 413), read as text
        const text = await response.text()
        if (response.status === 413) {
          throw new Error('File size too large. Maximum file size is 4MB. Please compress or use a smaller file.')
        } else {
          throw new Error(text || `Server error (${response.status})`)
        }
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create employee')
      }

      setSuccess('Employee created successfully!')
      
      // Reset form
      setTimeout(() => {
        if (onSuccess) onSuccess()
        // Navigate to employee detail page
        if (data.employee?.id) {
          router.push(`/hr-team-management/employees/${data.employee.id}`)
        } else {
          router.push('/hr-team-management')
          router.refresh()
        }
      }, 1500)

    } catch (error: any) {
      console.error('Error creating employee:', error)
      setErrors({ submit: error.message || 'Failed to create employee. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  if (!asPage && !isOpen) return null

  // Shared form content (used in both asPage and modal modes)
  const renderFormContent = () => (
    <form onSubmit={handleSubmit} style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
      {/* Basic Information Tab */}
      {activeTab === 'basic' && (
        <div style={stackStyle}>
          <h3 style={sectionHeadingStyle}>Basic Information</h3>

          <div style={grid2Style}>
            <div>
              <label style={labelStyle}>
                Employee ID {generatingId && <span style={{ fontSize: 11, color: '#6B7280' }}>(generating...)</span>}
              </label>
              <input
                type="text"
                value={formData.employee_id}
                onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                onBlur={generateEmployeeId}
                style={inputStyle}
                placeholder="EMP-001"
              />
              {errors.employee_id && (
                <p style={errorStyle}>{errors.employee_id}</p>
              )}
            </div>

            <div style={grid2Gap2Style}>
              <div>
                <label style={labelStyle}>
                  First Name <span style={{ color: '#DC3545' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.first_name}
                  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  style={inputStyle}
                />
                {errors.first_name && (
                  <p style={errorStyle}>{errors.first_name}</p>
                )}
              </div>

              <div>
                <label style={labelStyle}>
                  Last Name <span style={{ color: '#DC3545' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.last_name}
                  onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  style={inputStyle}
                />
                {errors.last_name && (
                  <p style={errorStyle}>{errors.last_name}</p>
                )}
              </div>
            </div>
          </div>

          <div>
            <label style={labelStyle}>
              Email <span style={{ color: '#DC3545' }}>*</span>
            </label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              style={inputStyle}
              placeholder={formData.worker_classification === 'EMPLOYEE' ? 'user@easeca.com' : 'user@example.com'}
            />
            {errors.email && (
              <p style={{ ...errorStyle, display: 'flex', alignItems: 'center', gap: 4 }}>
                <AlertCircle style={{ width: 12, height: 12 }} />
                {errors.email}
              </p>
            )}
            {formData.worker_classification === 'EMPLOYEE' && !errors.email && (
              <p style={{ fontSize: 11, color: '#6B7280', marginTop: 4 }}>Must be @easeca.com for EASE employees</p>
            )}
          </div>

          <div style={grid2Style}>
            <div>
              <label style={labelStyle}>Phone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Address</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                style={inputStyle}
              />
            </div>
          </div>
        </div>
      )}

      {/* Employment Details Tab */}
      {activeTab === 'employment' && (
        <div style={stackStyle}>
          <h3 style={sectionHeadingStyle}>Employment Details</h3>

          <div style={grid2Style}>
            <div>
              <label style={labelStyle}>
                Worker Classification <span style={{ color: '#DC3545' }}>*</span>
              </label>
              <select
                value={formData.worker_classification}
                onChange={(e) => setFormData({ ...formData, worker_classification: e.target.value as any })}
                style={inputStyle}
              >
                <option value="EMPLOYEE">Employee</option>
                <option value="INDEPENDENT_CONTRACTOR">Independent Contractor</option>
              </select>
            </div>

            <div>
              <label style={labelStyle}>
                Employment Type <span style={{ color: '#DC3545' }}>*</span>
              </label>
              <select
                value={formData.employment_type}
                onChange={(e) => setFormData({ ...formData, employment_type: e.target.value as any })}
                style={inputStyle}
              >
                <option value="FULL_TIME">Full-time</option>
                <option value="PART_TIME">Part-time</option>
                <option value="CONTRACTOR">Contractor</option>
                <option value="INTERN">Intern</option>
              </select>
            </div>
          </div>

          <div style={grid2Style}>
            <div>
              <label style={labelStyle}>Employment Status</label>
              <select
                value={formData.employment_status}
                onChange={(e) => setFormData({ ...formData, employment_status: e.target.value as any })}
                style={inputStyle}
              >
                <option value="ACTIVE">Active</option>
                <option value="ON_LEAVE">On Leave</option>
                <option value="TERMINATED">Terminated</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>

            <div>
              <label style={labelStyle}>
                Hire Date <span style={{ color: '#DC3545' }}>*</span>
              </label>
              <input
                type="date"
                required
                value={formData.hire_date}
                onChange={(e) => setFormData({ ...formData, hire_date: e.target.value })}
                style={inputStyle}
              />
              {errors.hire_date && (
                <p style={errorStyle}>{errors.hire_date}</p>
              )}
            </div>
          </div>

          <div style={grid2Style}>
            <div>
              <label style={labelStyle}>Position</label>
              <input
                type="text"
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                style={inputStyle}
                placeholder="e.g., Software Engineer"
              />
            </div>

            <div>
              <label style={labelStyle}>Department</label>
              <select
                value={showCustomDepartment ? 'OTHER' : formData.department}
                onChange={(e) => {
                  if (e.target.value === 'OTHER') {
                    setShowCustomDepartment(true)
                    setFormData({ ...formData, department: '' })
                  } else {
                    setShowCustomDepartment(false)
                    setFormData({ ...formData, department: e.target.value })
                  }
                }}
                style={inputStyle}
              >
                <option value="">Select Department</option>
                {STANDARD_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
                <option value="OTHER">Other (specify)</option>
              </select>
              {showCustomDepartment && (
                <input
                  type="text"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  placeholder="Enter custom department"
                  style={{ ...inputStyle, marginTop: 8 }}
                />
              )}
            </div>
          </div>

          <div>
            <label style={labelStyle}>Manager</label>
            <select
              value={formData.manager_id}
              onChange={(e) => setFormData({ ...formData, manager_id: e.target.value })}
              style={inputStyle}
            >
              <option value="">None</option>
              {managers.map((manager) => (
                <option key={manager.id} value={manager.id}>
                  {manager.first_name} {manager.last_name} {manager.position ? `(${manager.position})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Work Schedule Tab */}
      {activeTab === 'schedule' && (
        <div style={stackStyle}>
          <h3 style={sectionHeadingStyle}>Work Schedule</h3>
          <p style={{ fontSize: 13, color: '#4B5563', marginBottom: 16 }}>
            Set expected work hours (optional). This helps track compliance with minimum/maximum hour requirements.
          </p>

          <div style={grid3Style}>
            <div>
              <label style={labelStyle}>Expected Hours/Week</label>
              <input
                type="number"
                min="0"
                max="168"
                step="0.5"
                value={formData.expected_hours_per_week}
                onChange={(e) => setFormData({ ...formData, expected_hours_per_week: e.target.value })}
                style={inputStyle}
                placeholder="40"
              />
            </div>

            <div>
              <label style={labelStyle}>Min Hours/Week</label>
              <input
                type="number"
                min="0"
                max="168"
                step="0.5"
                value={formData.min_hours_per_week}
                onChange={(e) => setFormData({ ...formData, min_hours_per_week: e.target.value })}
                style={inputStyle}
                placeholder="20"
              />
            </div>

            <div>
              <label style={labelStyle}>Max Hours/Week</label>
              <input
                type="number"
                min="0"
                max="168"
                step="0.5"
                value={formData.max_hours_per_week}
                onChange={(e) => setFormData({ ...formData, max_hours_per_week: e.target.value })}
                style={inputStyle}
                placeholder="40"
              />
            </div>
          </div>
        </div>
      )}

      {/* Agreement Tab */}
      {activeTab === 'agreement' && (
        <div style={stackStyle}>
          <h3 style={sectionHeadingStyle}>Agreement</h3>

          <div>
            <label style={labelStyle}>
              {formData.worker_classification === 'EMPLOYEE' ? 'Employment Agreement' : 'Independent Contractor Agreement'}{' '}
              <span style={{ color: '#DC3545' }}>*</span>
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => {
                const file = e.target.files?.[0] || null
                if (file) {
                  // Validate file size (4MB limit to account for Vercel's 4.5MB request body limit)
                  const maxSize = 4 * 1024 * 1024 // 4MB
                  if (file.size > maxSize) {
                    setErrors(prev => ({ 
                      ...prev,
                      agreement_file: 'File size exceeds 4MB limit. Please use a smaller file.',
                    }))
                    e.target.value = '' // Clear the input
                    setFormData({ ...formData, agreement_file: null })
                    return
                  }
                  // Clear any previous errors
                  setErrors(prev => {
                    const newErrors = { ...prev }
                    delete newErrors.agreement_file
                    return newErrors
                  })
                }
                setFormData({ ...formData, agreement_file: file })
              }}
              style={inputStyle}
            />
            {errors.agreement_file && (
              <p style={errorStyle}>{errors.agreement_file}</p>
            )}
            {formData.agreement_file && !errors.agreement_file && (
              <p style={{ fontSize: 11, color: '#28A745', marginTop: 4 }}>
                Selected: {formData.agreement_file.name} ({(formData.agreement_file.size / 1024 / 1024).toFixed(2)} MB)
              </p>
            )}
          </div>

          <div style={grid2Style}>
            <div>
              <label style={labelStyle}>
                Agreement Start Date <span style={{ color: '#DC3545' }}>*</span>
              </label>
              <input
                type="date"
                required
                value={formData.agreement_start_date}
                onChange={(e) => setFormData({ ...formData, agreement_start_date: e.target.value })}
                style={inputStyle}
              />
              {errors.agreement_start_date && (
                <p style={errorStyle}>{errors.agreement_start_date}</p>
              )}
            </div>

            <div>
              <label style={labelStyle}>Agreement End Date (Optional)</label>
              <input
                type="date"
                value={formData.agreement_end_date}
                onChange={(e) => setFormData({ ...formData, agreement_end_date: e.target.value })}
                style={inputStyle}
              />
            </div>
          </div>
        </div>
      )}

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
  )

  const renderTabs = () => (
    <div style={{ display: 'flex', borderBottom: '1px solid #E2E8F0', padding: '0 24px', overflowX: 'auto' }}>
      {TABS.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          style={{
            padding: '12px 24px',
            color: activeTab === tab.id ? '#035F9E' : '#4B5563',
            fontWeight: activeTab === tab.id ? 500 : 400,
            whiteSpace: 'nowrap',
            background: 'none',
            border: 'none',
            borderBottom: activeTab === tab.id ? '2px solid #035F9E' : '2px solid transparent',
            cursor: 'pointer',
            fontSize: 13,
          }}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )

  if (asPage) {
    return (
      <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', width: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 24, borderBottom: '1px solid #E2E8F0' }}>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>Add New Employee</h2>
            <p style={{ fontSize: 13, color: '#4B5563', marginTop: 4 }}>
              Create a new employee record
            </p>
          </div>
          {!asPage && (
            <button
              onClick={onClose}
              style={{ padding: 8, borderRadius: 6, background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <X style={{ width: 24, height: 24, color: '#4B5563' }} />
            </button>
          )}
        </div>

        {/* Tabs */}
        {renderTabs()}

        {/* Form Content */}
        {renderFormContent()}

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 12, padding: 24, borderTop: '1px solid #E2E8F0' }}>
          <button
            type="button"
            onClick={() => {
              if (asPage) {
                router.push('/hr-team-management')
              } else {
                onClose()
              }
            }}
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
            {loading ? 'Creating...' : 'Create Employee'}
          </button>
        </div>
      </div>
    )
  }

  // Modal mode
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
      <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', maxWidth: 896, width: '100%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 24, borderBottom: '1px solid #E2E8F0' }}>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>Add New Employee</h2>
            <p style={{ fontSize: 13, color: '#4B5563', marginTop: 4 }}>
              Create a new employee record
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ padding: 8, borderRadius: 6, background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <X style={{ width: 24, height: 24, color: '#4B5563' }} />
          </button>
        </div>

        {/* Tabs */}
        {renderTabs()}

        {/* Form Content */}
        {renderFormContent()}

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
            {loading ? 'Creating...' : 'Create Employee'}
          </button>
        </div>
      </div>
    </div>
  )
}
