'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Search, Filter, Loader2, Trash2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { toastSuccess, toastError } from '@/components/ui/Toast'

// EASE Design Tokens
const colors = {
  navy: '#1B3A5C',
  blue: '#035F9E',
  teal: '#4BACC6',
  green: '#28A745',
  orange: '#F5A623',
  red: '#DC3545',
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray900: '#111827',
  white: '#fff',
}

interface Employee {
  id: string
  employee_id: string
  first_name: string
  last_name: string
  email: string
  cell_phone: string | null
  job_title: string | null
  department: string | null
  status: string
  classification: string
  employment_type: string
  start_date: string | null
  manager: {
    id: string
    first_name: string
    last_name: string
    employee_id: string
  } | null
}

export default function EmployeeListView() {
  const router = useRouter()
  const { user } = useAuth()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [classificationFilter, setClassificationFilter] = useState<string>('all')
  const [deleting, setDeleting] = useState<string | null>(null)

  useEffect(() => {
    loadEmployees()
  }, [departmentFilter, statusFilter, classificationFilter])

  const loadEmployees = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (departmentFilter !== 'all') params.append('department', departmentFilter)
      if (statusFilter !== 'all') params.append('status', statusFilter)
      if (classificationFilter !== 'all') params.append('classification', classificationFilter)
      if (search) params.append('search', search)

      const response = await fetch(`/api/hr/employees?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch employees')
      const data = await response.json()
      setEmployees(data)
    } catch (error) {
      console.error('Error loading employees:', error)
    } finally {
      setLoading(false)
    }
  }

  const departments = useMemo(() => {
    const depts = new Set(employees.map(e => e.department).filter((dept): dept is string => dept !== null && dept !== undefined))
    return Array.from(depts).sort()
  }, [employees])

  const filteredEmployees = useMemo(() => {
    let filtered = employees
    if (search) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(e =>
        `${e.first_name} ${e.last_name}`.toLowerCase().includes(searchLower) ||
        e.email.toLowerCase().includes(searchLower) ||
        e.employee_id.toLowerCase().includes(searchLower) ||
        (e.job_title && e.job_title.toLowerCase().includes(searchLower))
      )
    }
    return filtered
  }, [employees, search])

  const isSuperAdmin = user?.role === 'super_admin'

  const handleDeleteEmployee = async (employeeId: string, employeeName: string) => {
    if (!confirm(`Are you sure you want to permanently delete employee "${employeeName}"? This action cannot be undone.`)) return

    setDeleting(employeeId)
    try {
      const response = await fetch(`/api/hr/employees/${employeeId}`, { method: 'DELETE' })
      if (response.ok) {
        toastSuccess(`Employee "${employeeName}" deleted successfully`)
        setEmployees(prev => prev.filter(e => e.id !== employeeId))
      } else {
        const error = await response.json()
        toastError(error.error || 'Failed to delete employee')
      }
    } catch (error) {
      console.error('Error deleting employee:', error)
      toastError('Failed to delete employee. Please try again.')
    } finally {
      setDeleting(null)
    }
  }

  const getStatusBadgeStyle = (status: string): React.CSSProperties => {
    const base: React.CSSProperties = { padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 500 }
    if (status === 'ACTIVE') return { ...base, background: '#D1FAE5', color: '#065F46' }
    if (status === 'TERMINATED') return { ...base, background: '#FEE2E2', color: '#991B1B' }
    return { ...base, background: '#FEF3C7', color: '#92400E' }
  }

  const getClassificationBadgeStyle = (classification: string): React.CSSProperties => {
    const base: React.CSSProperties = { padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 500 }
    if (classification === 'EMPLOYEE') return { ...base, background: '#DBEAFE', color: '#1E40AF' }
    return { ...base, background: '#EDE9FE', color: '#5B21B6' }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 256 }}>
        <Loader2 style={{ width: 32, height: 32, color: colors.blue, animation: 'spin 1s linear infinite' }} />
        <span style={{ marginLeft: 12, color: colors.gray500 }}>Loading employees...</span>
      </div>
    )
  }

  const inputStyle: React.CSSProperties = {
    padding: '8px 12px',
    fontSize: 14,
    border: `1px solid ${colors.gray200}`,
    borderRadius: 8,
    outline: 'none',
    background: colors.white,
    color: colors.gray900,
  }

  const thStyle: React.CSSProperties = {
    padding: '12px 24px',
    textAlign: 'left',
    fontSize: 11,
    fontWeight: 500,
    color: colors.gray500,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    background: colors.gray50,
  }

  const tdStyle: React.CSSProperties = {
    padding: '16px 24px',
    whiteSpace: 'nowrap',
    fontSize: 14,
    color: colors.gray500,
    cursor: 'pointer',
    borderBottom: `1px solid ${colors.gray200}`,
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ fontSize: 24, fontWeight: 700, color: colors.navy, margin: 0 }}>Employees</h2>
        <button
          onClick={() => router.push('/hr-team-management/employees/new')}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '8px 16px', background: colors.blue, color: colors.white,
            borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 500,
          }}
        >
          <Plus style={{ width: 16, height: 16 }} />
          Add Employee
        </button>
      </div>

      {/* Filters */}
      <div style={{ background: colors.white, borderRadius: 8, boxShadow: '0 4px 6px rgba(0,0,0,0.07)', padding: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
          <div style={{ flex: 1, minWidth: 200, position: 'relative' }}>
            <Search style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: colors.gray400 }} />
            <input
              type="text"
              placeholder="Search employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ ...inputStyle, width: '100%', paddingLeft: 36, boxSizing: 'border-box' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Filter style={{ width: 16, height: 16, color: colors.gray500 }} />
            <select value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)} style={inputStyle}>
              <option value="all">All Departments</option>
              {departments.map(dept => <option key={dept} value={dept}>{dept}</option>)}
            </select>
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={inputStyle}>
            <option value="all">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="ON_LEAVE">On Leave</option>
            <option value="TERMINATED">Terminated</option>
            <option value="INACTIVE">Inactive</option>
          </select>
          <select value={classificationFilter} onChange={(e) => setClassificationFilter(e.target.value)} style={inputStyle}>
            <option value="all">All Classifications</option>
            <option value="EMPLOYEE">Employee</option>
            <option value="INDEPENDENT_CONTRACTOR">Independent Contractor</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div style={{ background: colors.white, borderRadius: 8, boxShadow: '0 4px 6px rgba(0,0,0,0.07)', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>Employee ID</th>
                <th style={thStyle}>Name</th>
                <th style={thStyle}>Email</th>
                <th style={thStyle}>Position</th>
                <th style={thStyle}>Department</th>
                <th style={thStyle}>Classification</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Manager</th>
                {isSuperAdmin && <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={isSuperAdmin ? 9 : 8} style={{ ...tdStyle, textAlign: 'center', padding: '32px 24px', color: colors.gray500 }}>
                    No employees found
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((employee) => (
                  <tr key={employee.id} style={{ cursor: 'pointer' }}
                    onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = colors.gray50}
                    onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = colors.white}
                  >
                    <td style={{ ...tdStyle, fontWeight: 500, color: colors.gray900 }}
                      onClick={() => router.push(`/hr-team-management/employees/${employee.id}`)}>
                      {employee.employee_id}
                    </td>
                    <td style={{ ...tdStyle, color: colors.gray900 }}
                      onClick={() => router.push(`/hr-team-management/employees/${employee.id}`)}>
                      {employee.first_name} {employee.last_name}
                    </td>
                    <td style={tdStyle}
                      onClick={() => router.push(`/hr-team-management/employees/${employee.id}`)}>
                      {employee.email}
                    </td>
                    <td style={tdStyle}
                      onClick={() => router.push(`/hr-team-management/employees/${employee.id}`)}>
                      {employee.job_title || '-'}
                    </td>
                    <td style={tdStyle}
                      onClick={() => router.push(`/hr-team-management/employees/${employee.id}`)}>
                      {employee.department || '-'}
                    </td>
                    <td style={tdStyle}
                      onClick={() => router.push(`/hr-team-management/employees/${employee.id}`)}>
                      <span style={getClassificationBadgeStyle(employee.classification)}>
                        {employee.classification === 'EMPLOYEE' ? 'Employee' : 'Contractor'}
                      </span>
                    </td>
                    <td style={tdStyle}
                      onClick={() => router.push(`/hr-team-management/employees/${employee.id}`)}>
                      <span style={getStatusBadgeStyle(employee.status)}>
                        {employee.status}
                      </span>
                    </td>
                    <td style={tdStyle}
                      onClick={() => router.push(`/hr-team-management/employees/${employee.id}`)}>
                      {employee.manager ? `${employee.manager.first_name} ${employee.manager.last_name}` : '-'}
                    </td>
                    {isSuperAdmin && (
                      <td style={{ ...tdStyle, textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteEmployee(employee.id, `${employee.first_name} ${employee.last_name}`)
                          }}
                          disabled={deleting === employee.id}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6,
                            padding: '6px 12px', fontSize: 13, color: colors.red,
                            background: 'transparent', border: `1px solid #FECACA`,
                            borderRadius: 8, cursor: 'pointer', opacity: deleting === employee.id ? 0.5 : 1,
                          }}
                        >
                          <Trash2 style={{ width: 16, height: 16 }} />
                          {deleting === employee.id ? 'Removing...' : 'Remove'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ fontSize: 14, color: colors.gray600 }}>
        Showing {filteredEmployees.length} of {employees.length} employees
      </div>
    </div>
  )
}
