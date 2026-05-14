'use client'

import { useState, useEffect } from 'react'
import { X, Search } from 'lucide-react'

interface Filters {
  employeeIds: string[]
  departments: string[]
  requestTypes: string[]
  statuses: string[]
  includeDenied: boolean
}

interface PTOCalendarFiltersProps {
  filters: Filters
  onFiltersChange: (filters: Filters) => void
  onClose: () => void
}

export default function PTOCalendarFilters({
  filters,
  onFiltersChange,
  onClose,
}: PTOCalendarFiltersProps) {
  const [employees, setEmployees] = useState<Array<{ id: string; name: string; department: string | null }>>([])
  const [departments, setDepartments] = useState<string[]>([])
  const [employeeSearch, setEmployeeSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadEmployeesAndDepartments()
  }, [])

  const loadEmployeesAndDepartments = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/hr/employees?status=ACTIVE')
      if (response.ok) {
        const data = await response.json()
        setEmployees(
          data.map((emp: any) => ({
            id: emp.id,
            name: `${emp.first_name} ${emp.last_name}`,
            department: emp.department,
          }))
        )
        const uniqueDepts = new Set<string>()
        data.forEach((emp: any) => {
          if (emp.department) {
            uniqueDepts.add(emp.department)
          }
        })
        setDepartments(Array.from(uniqueDepts).sort())
      }
    } catch (error) {
      console.error('Error loading employees:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredEmployees = employees.filter(emp =>
    emp.name.toLowerCase().includes(employeeSearch.toLowerCase())
  )

  const toggleEmployee = (employeeId: string) => {
    const newEmployeeIds = filters.employeeIds.includes(employeeId)
      ? filters.employeeIds.filter(id => id !== employeeId)
      : [...filters.employeeIds, employeeId]
    onFiltersChange({ ...filters, employeeIds: newEmployeeIds })
  }

  const toggleDepartment = (department: string) => {
    const newDepartments = filters.departments.includes(department)
      ? filters.departments.filter(d => d !== department)
      : [...filters.departments, department]
    onFiltersChange({ ...filters, departments: newDepartments })
  }

  const toggleRequestType = (type: string) => {
    const newTypes = filters.requestTypes.includes(type)
      ? filters.requestTypes.filter(t => t !== type)
      : [...filters.requestTypes, type]
    onFiltersChange({ ...filters, requestTypes: newTypes })
  }

  const toggleStatus = (status: string) => {
    const newStatuses = filters.statuses.includes(status)
      ? filters.statuses.filter(s => s !== status)
      : [...filters.statuses, status]
    onFiltersChange({ ...filters, statuses: newStatuses })
  }

  const clearAllFilters = () => {
    onFiltersChange({
      employeeIds: [],
      departments: [],
      requestTypes: [],
      statuses: [],
      includeDenied: false,
    })
  }

  const hasActiveFilters =
    filters.employeeIds.length > 0 ||
    filters.departments.length > 0 ||
    filters.requestTypes.length > 0 ||
    filters.statuses.length > 0 ||
    filters.includeDenied

  return (
    <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 2px 4px rgba(0,0,0,0.1)', padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h3 style={{ fontSize: 18, fontWeight: 600, color: '#111827' }}>Filters</h3>
        <button
          onClick={onClose}
          style={{ padding: 4, borderRadius: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
        >
          <X style={{ width: 20, height: 20, color: '#4B5563' }} />
        </button>
      </div>

      {hasActiveFilters && (
        <button
          onClick={clearAllFilters}
          style={{ width: '100%', marginBottom: 16, padding: '8px 12px', fontSize: 13, color: '#035F9E', borderRadius: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
        >
          Clear All Filters
        </button>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxHeight: 'calc(100vh - 300px)', overflowY: 'auto' }}>
        {/* Employees */}
        <div>
          <h4 style={{ fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 8 }}>Employees</h4>
          <div style={{ position: 'relative', marginBottom: 8 }}>
            <Search style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: '#9CA3AF' }} />
            <input
              type="text"
              value={employeeSearch}
              onChange={(e) => setEmployeeSearch(e.target.value)}
              placeholder="Search employees..."
              style={{ width: '100%', paddingLeft: 40, paddingRight: 12, paddingTop: 8, paddingBottom: 8, fontSize: 13, border: '1px solid #D1D5DB', borderRadius: 6, background: '#FFFFFF', color: '#111827', boxSizing: 'border-box' }}
            />
          </div>
          <div style={{ maxHeight: 192, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
            {loading ? (
              <p style={{ fontSize: 13, color: '#6B7280' }}>Loading...</p>
            ) : filteredEmployees.length === 0 ? (
              <p style={{ fontSize: 13, color: '#6B7280' }}>No employees found</p>
            ) : (
              filteredEmployees.map(emp => (
                <label
                  key={emp.id}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, borderRadius: 4, cursor: 'pointer' }}
                >
                  <input
                    type="checkbox"
                    checked={filters.employeeIds.includes(emp.id)}
                    onChange={() => toggleEmployee(emp.id)}
                  />
                  <span style={{ fontSize: 13, color: '#374151' }}>{emp.name}</span>
                </label>
              ))
            )}
          </div>
        </div>

        {/* Departments */}
        <div>
          <h4 style={{ fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 8 }}>Departments</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 192, overflowY: 'auto' }}>
            {departments.map(dept => (
              <label
                key={dept}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, borderRadius: 4, cursor: 'pointer' }}
              >
                <input
                  type="checkbox"
                  checked={filters.departments.includes(dept)}
                  onChange={() => toggleDepartment(dept)}
                />
                <span style={{ fontSize: 13, color: '#374151' }}>{dept}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Request Types */}
        <div>
          <h4 style={{ fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 8 }}>Request Types</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {['PTO', 'SICK', 'UNPAID', 'HOLIDAY'].map(type => (
              <label
                key={type}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, borderRadius: 4, cursor: 'pointer' }}
              >
                <input
                  type="checkbox"
                  checked={filters.requestTypes.includes(type)}
                  onChange={() => toggleRequestType(type)}
                />
                <span style={{ fontSize: 13, color: '#374151' }}>{type}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Statuses */}
        <div>
          <h4 style={{ fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 8 }}>Status</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {['SUBMITTED', 'PENDING_APPROVAL', 'APPROVED', 'DENIED', 'CANCELLED'].map(status => (
              <label
                key={status}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, borderRadius: 4, cursor: 'pointer' }}
              >
                <input
                  type="checkbox"
                  checked={filters.statuses.includes(status)}
                  onChange={() => toggleStatus(status)}
                />
                <span style={{ fontSize: 13, color: '#374151' }}>
                  {status.replace('_', ' ')}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Include Denied */}
        <div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, borderRadius: 4, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={filters.includeDenied}
              onChange={(e) => onFiltersChange({ ...filters, includeDenied: e.target.checked })}
            />
            <span style={{ fontSize: 13, color: '#374151' }}>Include Denied Requests</span>
          </label>
        </div>
      </div>
    </div>
  )
}
