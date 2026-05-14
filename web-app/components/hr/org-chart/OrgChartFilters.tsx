'use client'

import { Search, Filter } from 'lucide-react'

interface OrgChartFiltersProps {
  search: string
  departmentFilter: string
  statusFilter: string
  classificationFilter: string
  departments: string[]
  onSearchChange: (value: string) => void
  onDepartmentChange: (value: string) => void
  onStatusChange: (value: string) => void
  onClassificationChange: (value: string) => void
}

export default function OrgChartFilters({
  search,
  departmentFilter,
  statusFilter,
  classificationFilter,
  departments,
  onSearchChange,
  onDepartmentChange,
  onStatusChange,
  onClassificationChange,
}: OrgChartFiltersProps) {
  return (
    <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 2px 4px rgba(0,0,0,0.1)', padding: 16, marginBottom: 24 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
        {/* Search */}
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ position: 'relative' }}>
            <Search style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: '#9CA3AF' }} />
            <input
              type="text"
              placeholder="Search employees..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              style={{ width: '100%', paddingLeft: 40, paddingRight: 12, paddingTop: 8, paddingBottom: 8, fontSize: 13, border: '1px solid #D1D5DB', borderRadius: 6, background: '#FFFFFF', color: '#111827', boxSizing: 'border-box' }}
            />
          </div>
        </div>

        {/* Department Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Filter style={{ width: 16, height: 16, color: '#6B7280' }} />
          <select
            value={departmentFilter}
            onChange={(e) => onDepartmentChange(e.target.value)}
            style={{ padding: '8px 12px', fontSize: 13, border: '1px solid #D1D5DB', borderRadius: 6, background: '#FFFFFF', color: '#111827' }}
          >
            <option value="all">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
          style={{ padding: '8px 12px', fontSize: 13, border: '1px solid #D1D5DB', borderRadius: 6, background: '#FFFFFF', color: '#111827' }}
        >
          <option value="all">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="ON_LEAVE">On Leave</option>
          <option value="TERMINATED">Terminated</option>
          <option value="INACTIVE">Inactive</option>
        </select>

        {/* Classification Filter */}
        <select
          value={classificationFilter}
          onChange={(e) => onClassificationChange(e.target.value)}
          style={{ padding: '8px 12px', fontSize: 13, border: '1px solid #D1D5DB', borderRadius: 6, background: '#FFFFFF', color: '#111827' }}
        >
          <option value="all">All Classifications</option>
          <option value="EMPLOYEE">Employee</option>
          <option value="INDEPENDENT_CONTRACTOR">Independent Contractor</option>
        </select>
      </div>
    </div>
  )
}
