'use client'

import { useState, useEffect, useMemo } from 'react'
import { Loader2, AlertCircle } from 'lucide-react'
import OrgChartFilters from './OrgChartFilters'
import OrgChartTree from './OrgChartTree'
import EmployeeProfilePanel from './EmployeeProfilePanel'

interface OrgTreeNode {
  id: string
  employee_id: string
  first_name: string
  last_name: string
  email: string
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
  children: OrgTreeNode[]
}

export default function OrgChartView() {
  const [orgTree, setOrgTree] = useState<OrgTreeNode[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null)
  const [selectedEmployee, setSelectedEmployee] = useState<OrgTreeNode | null>(null)

  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [classificationFilter, setClassificationFilter] = useState<string>('all')

  const [debouncedSearch, setDebouncedSearch] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const [allEmployees, setAllEmployees] = useState<any[]>([])

  useEffect(() => {
    loadDepartments()
  }, [])

  const loadDepartments = async () => {
    try {
      const response = await fetch('/api/hr/employees')
      if (response.ok) {
        const data = await response.json()
        setAllEmployees(data)
      }
    } catch (error) {
      console.error('Error loading departments:', error)
    }
  }

  const departments = useMemo(() => {
    const depts = new Set(allEmployees.map((e) => e.department).filter(Boolean))
    return Array.from(depts).sort()
  }, [allEmployees])

  useEffect(() => {
    loadOrgChart()
  }, [debouncedSearch, departmentFilter, statusFilter, classificationFilter])

  const loadOrgChart = async () => {
    try {
      setLoading(true)
      setError(null)
      const params = new URLSearchParams()
      if (departmentFilter !== 'all') params.append('department', departmentFilter)
      if (statusFilter !== 'all') params.append('status', statusFilter)
      if (classificationFilter !== 'all') params.append('classification', classificationFilter)
      if (debouncedSearch) params.append('search', debouncedSearch)

      const response = await fetch(`/api/hr/org-chart?${params.toString()}`)
      if (!response.ok) {
        throw new Error('Failed to fetch org chart')
      }
      const data = await response.json()
      setOrgTree(data)
    } catch (err: any) {
      console.error('Error loading org chart:', err)
      setError(err.message || 'Failed to load organizational chart')
    } finally {
      setLoading(false)
    }
  }

  const handleEmployeeClick = (employee: OrgTreeNode) => {
    setSelectedEmployeeId(employee.id)
    setSelectedEmployee(employee)
  }

  const handleManagerClick = (managerId: string) => {
    const findEmployee = (nodes: OrgTreeNode[]): OrgTreeNode | null => {
      for (const node of nodes) {
        if (node.id === managerId) {
          return node
        }
        const found = findEmployee(node.children)
        if (found) return found
      }
      return null
    }

    const manager = findEmployee(orgTree)
    if (manager) {
      setSelectedEmployeeId(manager.id)
      setSelectedEmployee(manager)
    }
  }

  const handleClosePanel = () => {
    setSelectedEmployeeId(null)
    setSelectedEmployee(null)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Filters */}
      <OrgChartFilters
        search={search}
        departmentFilter={departmentFilter}
        statusFilter={statusFilter}
        classificationFilter={classificationFilter}
        departments={departments}
        onSearchChange={setSearch}
        onDepartmentChange={setDepartmentFilter}
        onStatusChange={setStatusFilter}
        onClassificationChange={setClassificationFilter}
      />

      {/* Error State */}
      {error && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6, padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
          <AlertCircle style={{ width: 20, height: 20, color: '#DC3545', flexShrink: 0 }} />
          <div>
            <p style={{ fontSize: 13, fontWeight: 500, color: '#991B1B' }}>Error loading org chart</p>
            <p style={{ fontSize: 13, color: '#DC3545' }}>{error}</p>
          </div>
          <button
            onClick={loadOrgChart}
            style={{ marginLeft: 'auto', padding: '4px 12px', fontSize: 13, background: '#DC3545', color: '#FFFFFF', borderRadius: 4, border: 'none', cursor: 'pointer' }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Org Chart Tree */}
      <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 2px 4px rgba(0,0,0,0.1)', padding: 24, minHeight: 600 }}>
        <OrgChartTree
          data={orgTree}
          loading={loading}
          selectedEmployeeId={selectedEmployeeId}
          onEmployeeClick={handleEmployeeClick}
        />
      </div>

      {/* Employee Profile Panel */}
      {selectedEmployeeId && (
        <EmployeeProfilePanel
          employeeId={selectedEmployeeId}
          onClose={handleClosePanel}
          onManagerClick={handleManagerClick}
        />
      )}
    </div>
  )
}
