'use client'

import { User } from 'lucide-react'

interface EmployeeCardProps {
  employee: {
    id: string
    employee_id: string
    first_name: string
    last_name: string
    email: string
    position: string | null
    department: string | null
    employment_status: string
    worker_classification: string
  }
  onClick: () => void
  isSelected?: boolean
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

export default function EmployeeCard({ employee, onClick, isSelected = false }: EmployeeCardProps) {
  const fullName = `${employee.first_name} ${employee.last_name}`

  return (
    <div
      onClick={onClick}
      style={{
        background: '#FFFFFF',
        borderRadius: 6,
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        padding: 16,
        minWidth: 200,
        maxWidth: 250,
        cursor: 'pointer',
        border: isSelected ? '2px solid #035F9E' : '2px solid #E2E8F0',
        transition: 'all 0.2s',
      }}
    >
      {/* Avatar/Icon */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
        <div style={{ width: 48, height: 48, borderRadius: 9999, background: '#DBEAFE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <User style={{ width: 24, height: 24, color: '#035F9E' }} />
        </div>
      </div>

      {/* Name */}
      <h3 style={{ fontSize: 13, fontWeight: 600, color: '#111827', textAlign: 'center', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {fullName}
      </h3>

      {/* Position */}
      {employee.position && (
        <p style={{ fontSize: 11, color: '#4B5563', textAlign: 'center', marginBottom: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {employee.position}
        </p>
      )}

      {/* Department Badge */}
      {employee.department && (
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
          <span style={{ padding: '4px 8px', fontSize: 11, borderRadius: 9999, background: '#F3F4F6', color: '#374151' }}>
            {employee.department}
          </span>
        </div>
      )}

      {/* Status and Classification */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 8 }}>
        <span style={{ padding: '4px 8px', fontSize: 11, borderRadius: 9999, textAlign: 'center', ...getStatusStyle(employee.employment_status) }}>
          {employee.employment_status}
        </span>
        <span style={{ padding: '4px 8px', fontSize: 11, borderRadius: 9999, textAlign: 'center', ...getClassificationStyle(employee.worker_classification) }}>
          {employee.worker_classification === 'EMPLOYEE' ? 'Employee' : 'Contractor'}
        </span>
      </div>
    </div>
  )
}
