'use client'

import { useState } from 'react'
import { X, Loader2, AlertCircle, CheckCircle2, Upload } from 'lucide-react'

interface AddBenefitEnrollmentModalProps {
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

export default function AddBenefitEnrollmentModal({
  isOpen,
  onClose,
  employeeId,
  onSuccess,
}: AddBenefitEnrollmentModalProps) {
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState<string | null>(null)
  const [enrollmentFormFile, setEnrollmentFormFile] = useState<File | null>(null)

  const [formData, setFormData] = useState({
    benefit_type: 'HEALTH' as 'HEALTH' | 'DENTAL' | 'VISION' | 'LIFE' | 'DISABILITY' | 'RETIREMENT' | 'OTHER',
    plan_name: '',
    coverage_level: 'EMPLOYEE_ONLY' as 'EMPLOYEE_ONLY' | 'EMPLOYEE_SPOUSE' | 'FAMILY',
    enrollment_date: '',
    effective_date: '',
    termination_date: '',
    employee_contribution: '0',
    company_contribution: '0',
  })

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.benefit_type) {
      newErrors.benefit_type = 'Benefit type is required'
    }

    if (!formData.plan_name || formData.plan_name.length < 3) {
      newErrors.plan_name = 'Plan name is required (minimum 3 characters)'
    }

    if (!formData.coverage_level) {
      newErrors.coverage_level = 'Coverage level is required'
    }

    if (!formData.effective_date) {
      newErrors.effective_date = 'Effective date is required'
    }

    const employeeContrib = parseFloat(formData.employee_contribution)
    if (isNaN(employeeContrib) || employeeContrib < 0) {
      newErrors.employee_contribution = 'Employee contribution must be >= 0'
    }

    const companyContrib = parseFloat(formData.company_contribution)
    if (isNaN(companyContrib) || companyContrib < 0) {
      newErrors.company_contribution = 'Company contribution must be >= 0'
    }

    if (formData.termination_date && formData.effective_date) {
      const effectiveDate = new Date(formData.effective_date)
      const terminationDate = new Date(formData.termination_date)
      if (terminationDate <= effectiveDate) {
        newErrors.termination_date = 'Termination date must be after effective date'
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
      // If enrollment form file is provided, upload it first
      let enrollmentFormDocumentId: string | null = null

      if (enrollmentFormFile) {
        const uploadFormData = new FormData()
        uploadFormData.append('file', enrollmentFormFile)
        uploadFormData.append('employeeId', employeeId)
        uploadFormData.append('documentType', 'FORM')
        uploadFormData.append('title', `Enrollment Form - ${formData.plan_name}`)
        uploadFormData.append('description', `Enrollment form for ${formData.benefit_type} benefit`)

        const uploadResponse = await fetch('/api/hr/documents', {
          method: 'POST',
          body: uploadFormData,
        })

        if (uploadResponse.ok) {
          const uploadData = await uploadResponse.json()
          enrollmentFormDocumentId = uploadData.id
        } else {
          console.warn('Failed to upload enrollment form, continuing without it')
        }
      }

      // Create benefit enrollment
      const response = await fetch('/api/hr/benefits/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee_id: employeeId,
          benefit_type: formData.benefit_type,
          plan_name: formData.plan_name,
          coverage_level: formData.coverage_level,
          enrollment_date: formData.enrollment_date || null,
          effective_date: formData.effective_date,
          termination_date: formData.termination_date || null,
          employee_contribution: parseFloat(formData.employee_contribution),
          company_contribution: parseFloat(formData.company_contribution),
          enrollment_form_document_id: enrollmentFormDocumentId,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create benefit enrollment')
      }

      setSuccess('Benefit enrollment created successfully!')
      
      // Reset form
      setFormData({
        benefit_type: 'HEALTH',
        plan_name: '',
        coverage_level: 'EMPLOYEE_ONLY',
        enrollment_date: '',
        effective_date: '',
        termination_date: '',
        employee_contribution: '0',
        company_contribution: '0',
      })
      setEnrollmentFormFile(null)

      // Close modal and refresh after short delay
      setTimeout(() => {
        onClose()
        onSuccess()
      }, 1500)
    } catch (error: any) {
      console.error('Error creating benefit enrollment:', error)
      setErrors({ submit: error.message || 'Failed to create benefit enrollment. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  const totalMonthlyCost = parseFloat(formData.employee_contribution || '0') + parseFloat(formData.company_contribution || '0')
  const totalAnnualCost = totalMonthlyCost * 12

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
      <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', maxWidth: 768, width: '100%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 24, borderBottom: '1px solid #E2E8F0' }}>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>Add Benefit Enrollment</h2>
            <p style={{ fontSize: 13, color: '#4B5563', marginTop: 4 }}>
              Enroll employee in a new benefit plan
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
                  Benefit Type <span style={{ color: '#DC3545' }}>*</span>
                </label>
                <select
                  value={formData.benefit_type}
                  onChange={(e) => setFormData({ ...formData, benefit_type: e.target.value as any })}
                  style={inputStyle}
                  required
                >
                  <option value="HEALTH">Health Insurance</option>
                  <option value="DENTAL">Dental Insurance</option>
                  <option value="VISION">Vision Insurance</option>
                  <option value="LIFE">Life Insurance</option>
                  <option value="DISABILITY">Disability Insurance</option>
                  <option value="RETIREMENT">Retirement (401k, etc.)</option>
                  <option value="OTHER">Other</option>
                </select>
                {errors.benefit_type && (
                  <p style={errorStyle}>{errors.benefit_type}</p>
                )}
              </div>

              <div>
                <label style={labelStyle}>
                  Coverage Level <span style={{ color: '#DC3545' }}>*</span>
                </label>
                <select
                  value={formData.coverage_level}
                  onChange={(e) => setFormData({ ...formData, coverage_level: e.target.value as any })}
                  style={inputStyle}
                  required
                >
                  <option value="EMPLOYEE_ONLY">Employee Only</option>
                  <option value="EMPLOYEE_SPOUSE">Employee + Spouse</option>
                  <option value="FAMILY">Family</option>
                </select>
                {errors.coverage_level && (
                  <p style={errorStyle}>{errors.coverage_level}</p>
                )}
              </div>
            </div>

            <div>
              <label style={labelStyle}>
                Plan Name <span style={{ color: '#DC3545' }}>*</span>
              </label>
              <input
                type="text"
                required
                value={formData.plan_name}
                onChange={(e) => setFormData({ ...formData, plan_name: e.target.value })}
                style={inputStyle}
                placeholder="e.g., Blue Cross Blue Shield - Premium Plan"
              />
              {errors.plan_name && (
                <p style={errorStyle}>{errors.plan_name}</p>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
              <div>
                <label style={labelStyle}>Enrollment Date</label>
                <input
                  type="date"
                  value={formData.enrollment_date}
                  onChange={(e) => setFormData({ ...formData, enrollment_date: e.target.value })}
                  style={inputStyle}
                />
              </div>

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
                <label style={labelStyle}>Termination Date</label>
                <input
                  type="date"
                  value={formData.termination_date}
                  onChange={(e) => setFormData({ ...formData, termination_date: e.target.value })}
                  style={inputStyle}
                />
                {errors.termination_date && (
                  <p style={errorStyle}>{errors.termination_date}</p>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={labelStyle}>
                  Employee Contribution (Monthly) <span style={{ color: '#DC3545' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: 13 }}>$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.employee_contribution}
                    onChange={(e) => setFormData({ ...formData, employee_contribution: e.target.value })}
                    style={{ ...inputStyle, paddingLeft: 28 }}
                    placeholder="0.00"
                  />
                </div>
                {errors.employee_contribution && (
                  <p style={errorStyle}>{errors.employee_contribution}</p>
                )}
              </div>

              <div>
                <label style={labelStyle}>
                  Company Contribution (Monthly) <span style={{ color: '#DC3545' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: 13 }}>$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.company_contribution}
                    onChange={(e) => setFormData({ ...formData, company_contribution: e.target.value })}
                    style={{ ...inputStyle, paddingLeft: 28 }}
                    placeholder="0.00"
                  />
                </div>
                {errors.company_contribution && (
                  <p style={errorStyle}>{errors.company_contribution}</p>
                )}
              </div>
            </div>

            {/* Cost Summary */}
            {totalMonthlyCost > 0 && (
              <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 6, padding: 16 }}>
                <h4 style={{ fontSize: 13, fontWeight: 500, color: '#1E3A5F', marginBottom: 8 }}>Cost Summary</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, fontSize: 13 }}>
                  <div>
                    <p style={{ color: '#1E40AF' }}>Total Monthly Cost</p>
                    <p style={{ fontSize: 18, fontWeight: 700, color: '#1E3A5F' }}>
                      ${totalMonthlyCost.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p style={{ color: '#1E40AF' }}>Total Annual Cost</p>
                    <p style={{ fontSize: 18, fontWeight: 700, color: '#1E3A5F' }}>
                      ${totalAnnualCost.toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label style={labelStyle}>Enrollment Form Document (Optional)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', border: '1px solid #D1D5DB', borderRadius: 6, background: '#FFFFFF', color: '#111827', cursor: 'pointer', fontSize: 13 }}>
                  <Upload style={{ width: 16, height: 16 }} />
                  <span>Choose File</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => setEnrollmentFormFile(e.target.files?.[0] || null)}
                    style={{ display: 'none' }}
                  />
                </label>
                {enrollmentFormFile && (
                  <span style={{ fontSize: 13, color: '#4B5563' }}>
                    {enrollmentFormFile.name}
                  </span>
                )}
              </div>
              <p style={{ fontSize: 11, color: '#6B7280', marginTop: 4 }}>
                Upload the signed enrollment form if available
              </p>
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
            {loading ? 'Creating...' : 'Add Benefit Enrollment'}
          </button>
        </div>
      </div>
    </div>
  )
}
