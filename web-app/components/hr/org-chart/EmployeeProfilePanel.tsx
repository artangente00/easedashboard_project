'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { X, Mail, Phone, Briefcase, Users, User, ExternalLink, Loader2 } from 'lucide-react'

interface EmployeeProfilePanelProps {
  employeeId: string
  onClose: () => void
  onManagerClick?: (managerId: string) => void
}

interface EmployeeDetail {
  id: string
  employee_id: string
  first_name: string
  last_name: string
  email: string
  phone: string | null
  position: string | null
  department: string | null
  employment_status: string
  worker_classification: string
  manager: {
    id: string
    first_name: string
    last_name: string
    employee_id: string
  } | null
  direct_reports?: Array<{
    id: string
    first_name: string
    last_name: string
  }>
}

const getStatusStyle = (status: string): React.CSSProperties => {
  switch (status) {
    case 'ACTIVE':
      return { background: '#DCFCE7', color: '#166534' }
    case 'TERMINATED':
      return { background: '#FEE2E2', color: '#991B1B' }
    case 'ON_LEAVE':
      return { background: '#FEF9C3', color: '#92400E' }
    default:
      return { background: '#F3F4F6', color: '#374151' }
  }
}

const getClassificationStyle = (classification: string): React.CSSProperties => {
  return classification === 'EMPLOYEE'
    ? { background: '#DBEAFE', color: '#1D4ED8' }
    : { background: '#F3E8FF', color: '#6B21A8' }
}

export default function EmployeeProfilePanel({
  employeeId,
  onClose,
  onManagerClick,
}: EmployeeProfilePanelProps) {
  const router = useRouter()
  const [employee, setEmployee] = useState<EmployeeDetail | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadEmployee()
  }, [employeeId])

  const loadEmployee = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/hr/employees/${employeeId}`)
      if (!response.ok) throw new Error('Failed to fetch employee')
      const data = await response.json()
      setEmployee(data)
    } catch (error) {
      console.error('Error loading employee:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <>
        <div
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 40 }}
          onClick={onClose}
        />
        <div style={{ position: 'fixed', top: 0, bottom: 0, right: 0, width: '100%', maxWidth: 672, background: '#FFFFFF', boxShadow: '0 8px 16px rgba(0,0,0,0.15)', zIndex: 50, overflowY: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            <Loader2 style={{ width: 32, height: 32, color: '#035F9E', animation: 'spin 1s linear infinite' }} />
          </div>
        </div>
      </>
    )
  }

  if (!employee) {
    return (
      <>
        <div
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 40 }}
          onClick={onClose}
        />
        <div style={{ position: 'fixed', top: 0, bottom: 0, right: 0, width: '100%', maxWidth: 672, background: '#FFFFFF', boxShadow: '0 8px 16px rgba(0,0,0,0.15)', zIndex: 50, overflowY: 'auto' }}>
          <div style={{ padding: 24 }}>
            <p style={{ color: '#6B7280' }}>Employee not found</p>
          </div>
        </div>
      </>
    )
  }

  const fullName = `${employee.first_name} ${employee.last_name}`
  const directReportsCount = employee.direct_reports?.length || 0

  return (
    <>
      {/* Backdrop */}
      <div
        style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 40 }}
        onClick={onClose}
      />

      {/* Panel */}
      <div style={{ position: 'fixed', top: 0, bottom: 0, right: 0, width: '100%', maxWidth: 672, background: '#FFFFFF', boxShadow: '0 8px 16px rgba(0,0,0,0.15)', zIndex: 50, overflowY: 'auto' }}>
        {/* Header */}
        <div style={{ position: 'sticky', top: 0, background: '#FFFFFF', borderBottom: '1px solid #E2E8F0', padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>
              {fullName}
            </h2>
            <p style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>
              {employee.employee_id}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ padding: 8, borderRadius: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
            aria-label="Close panel"
          >
            <X style={{ width: 24, height: 24, color: '#6B7280' }} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Status Badges */}
          <div style={{ display: 'flex', gap: 8 }}>
            <span style={{ padding: '4px 12px', fontSize: 13, borderRadius: 9999, ...getStatusStyle(employee.employment_status) }}>
              {employee.employment_status}
            </span>
            <span style={{ padding: '4px 12px', fontSize: 13, borderRadius: 9999, ...getClassificationStyle(employee.worker_classification) }}>
              {employee.worker_classification === 'EMPLOYEE' ? 'Employee' : 'Independent Contractor'}
            </span>
          </div>

          {/* Contact Information */}
          <div>
            <h3 style={{ fontSize: 18, fontWeight: 600, color: '#111827', marginBottom: 16 }}>
              Contact Information
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Mail style={{ width: 20, height: 20, color: '#9CA3AF' }} />
                <a
                  href={`mailto:${employee.email}`}
                  style={{ color: '#035F9E', textDecoration: 'none' }}
                >
                  {employee.email}
                </a>
              </div>
              {employee.phone && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Phone style={{ width: 20, height: 20, color: '#9CA3AF' }} />
                  <a
                    href={`tel:${employee.phone}`}
                    style={{ color: '#111827', textDecoration: 'none' }}
                  >
                    {employee.phone}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Position & Department */}
          <div>
            <h3 style={{ fontSize: 18, fontWeight: 600, color: '#111827', marginBottom: 16 }}>
              Position
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {employee.position && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Briefcase style={{ width: 20, height: 20, color: '#9CA3AF' }} />
                  <span style={{ color: '#111827' }}>{employee.position}</span>
                </div>
              )}
              {employee.department && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Users style={{ width: 20, height: 20, color: '#9CA3AF' }} />
                  <span style={{ color: '#111827' }}>{employee.department}</span>
                </div>
              )}
            </div>
          </div>

          {/* Reporting Structure */}
          <div>
            <h3 style={{ fontSize: 18, fontWeight: 600, color: '#111827', marginBottom: 16 }}>
              Reporting Structure
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Manager */}
              {employee.manager ? (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <User style={{ width: 16, height: 16, color: '#9CA3AF' }} />
                    <span style={{ fontSize: 13, fontWeight: 500, color: '#6B7280' }}>
                      Manager
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      if (onManagerClick) {
                        onManagerClick(employee.manager!.id)
                      }
                    }}
                    style={{ color: '#035F9E', background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, fontSize: 15 }}
                  >
                    {employee.manager.first_name} {employee.manager.last_name}
                  </button>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <User style={{ width: 16, height: 16, color: '#9CA3AF' }} />
                    <span style={{ fontSize: 13, fontWeight: 500, color: '#6B7280' }}>
                      Manager
                    </span>
                  </div>
                  <span style={{ color: '#6B7280' }}>No manager assigned</span>
                </div>
              )}

              {/* Direct Reports */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Users style={{ width: 16, height: 16, color: '#9CA3AF' }} />
                  <span style={{ fontSize: 13, fontWeight: 500, color: '#6B7280' }}>
                    Direct Reports
                  </span>
                </div>
                <p style={{ color: '#111827' }}>
                  {directReportsCount} {directReportsCount === 1 ? 'report' : 'reports'}
                </p>
                {directReportsCount > 0 && employee.direct_reports && (
                  <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {employee.direct_reports.map((report) => (
                      <div
                        key={report.id}
                        style={{ fontSize: 13, color: '#4B5563' }}
                      >
                        &bull; {report.first_name} {report.last_name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div style={{ paddingTop: 16, borderTop: '1px solid #E2E8F0' }}>
            <button
              onClick={() => {
                router.push(`/hr-team-management/employees/${employee.id}`)
                onClose()
              }}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: '#035F9E', color: '#FFFFFF', borderRadius: 6, border: 'none', cursor: 'pointer' }}
            >
              <ExternalLink style={{ width: 16, height: 16 }} />
              View Full Profile
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
