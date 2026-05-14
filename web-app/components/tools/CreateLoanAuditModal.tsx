'use client'

// CreateLoanAuditModal component for creating loan audits
import React, { useState, useEffect } from 'react'
import { X, Plus, Trash2, Upload, FileText, Users } from 'lucide-react'

interface CreateLoanAuditModalProps {
  isOpen: boolean
  onClose: () => void
  clientId: string
  onSuccess?: () => void
}

interface LoanData {
  loanNumber: string
  applicationDate?: string
  closingDate?: string
  borrowerNames?: string
  occupancy?: string
  brokerName?: string
  brokerNmlsId?: string
  lender?: string
  propertyAddress?: string
  dueDate?: string
  assignedUserId?: string
  loanOfficerId?: string
}

interface Cycle {
  id: string
  cycle_label: string | null
  cycle_period_start: string
  cycle_period_end: string
}

interface TeamMember {
  id: string
  first_name: string | null
  last_name: string | null
  email: string
}

export default function CreateLoanAuditModal({
  isOpen,
  onClose,
  clientId,
  onSuccess,
}: CreateLoanAuditModalProps) {
  const [mode, setMode] = useState<'single' | 'bulk' | 'csv'>('single')
  const [cycles, setCycles] = useState<Cycle[]>([])
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [loanOfficers, setLoanOfficers] = useState<any[]>([])
  const [selectedCycleId, setSelectedCycleId] = useState<string>('')
  const [assignmentStrategy, setAssignmentStrategy] = useState<'single' | 'round-robin' | 'manual'>('single')
  const [singleAssignee, setSingleAssignee] = useState<string>('')
  const [roundRobinAssignees, setRoundRobinAssignees] = useState<string[]>([])
  const [defaultDueDate, setDefaultDueDate] = useState<string>('')
  const [loans, setLoans] = useState<LoanData[]>([
    {
      loanNumber: '',
      assignedUserId: '',
    },
  ])
  const [csvContent, setCsvContent] = useState<string>('')
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [availableClosedLoans, setAvailableClosedLoans] = useState<any[]>([])
  const [clientConfig, setClientConfig] = useState<any>(null)
  const [isAutoSelecting, setIsAutoSelecting] = useState(false)

  useEffect(() => {
    if (isOpen) {
      loadCycles()
      loadTeamMembers()
      loadLoanOfficers()
      loadClientConfig()
    }
  }, [isOpen, clientId])

  useEffect(() => {
    if (selectedCycleId && cycles.length > 0) {
      loadAvailableClosedLoans()
    }
  }, [selectedCycleId, cycles])

  const loadCycles = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}/loan-audit-cycles`)
      if (response.ok) {
        const data = await response.json()
        setCycles(data.cycles || [])
        if (data.cycles && data.cycles.length > 0) {
          setSelectedCycleId(data.cycles[0].id)
        } else {
          // Auto-create cycle for current quarter if none exists
          await createCurrentQuarterCycle()
        }
      }
    } catch (error) {
      console.error('Error loading cycles:', error)
    }
  }

  const createCurrentQuarterCycle = async () => {
    try {
      // Calculate current quarter
      const now = new Date()
      const year = now.getFullYear()
      const month = now.getMonth()
      
      let quarter: number
      if (month < 3) quarter = 1
      else if (month < 6) quarter = 2
      else if (month < 9) quarter = 3
      else quarter = 4
      
      const quarterStartMonth = (quarter - 1) * 3
      const start = new Date(year, quarterStartMonth, 1)
      const end = new Date(year, quarterStartMonth + 3, 0)
      const label = `${year}-Q${quarter}`

      const response = await fetch(`/api/clients/${clientId}/loan-audit-cycles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cyclePeriodStart: start.toISOString().split('T')[0],
          cyclePeriodEnd: end.toISOString().split('T')[0],
          cycleLabel: label,
          status: 'PLANNED',
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setCycles([data.cycle])
        setSelectedCycleId(data.cycle.id)
      }
    } catch (error) {
      console.error('Error creating cycle:', error)
    }
  }

  const loadTeamMembers = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}/loan-audits/team-members`)
      if (response.ok) {
        const data = await response.json()
        setTeamMembers(data.teamMembers || [])
      }
    } catch (error) {
      console.error('Error loading team members:', error)
    }
  }

  const loadLoanOfficers = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}/people`)
      if (response.ok) {
        const data = await response.json()
        // Filter to only Loan Officers with Active employment status
        const officers = data.filter((person: any) => 
          person.role === 'Loan Officer' && person.employmentStatus === 'Active'
        )
        setLoanOfficers(officers)
      }
    } catch (error) {
      console.error('Error loading loan officers:', error)
    }
  }

  const loadClientConfig = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}/loan-audit-config`)
      if (response.ok) {
        const data = await response.json()
        setClientConfig(data.config)
      }
    } catch (error) {
      console.error('Error loading client config:', error)
    }
  }

  const loadAvailableClosedLoans = async () => {
    const cycle = cycles.find(c => c.id === selectedCycleId)
    if (!cycle) return

    try {
      const response = await fetch(
        `/api/clients/${clientId}/closed-loans?start=${cycle.cycle_period_start}&end=${cycle.cycle_period_end}&audited=false`
      )
      if (response.ok) {
        const data = await response.json()
        setAvailableClosedLoans(data.closedLoans || [])
      }
    } catch (error) {
      console.error('Error loading available closed loans:', error)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) {
      setCsvFile(null)
      setCsvContent('')
      return
    }

    if (!file.name.endsWith('.csv')) {
      setErrors({ csv: 'Please select a CSV file (.csv)' })
      setCsvFile(null)
      return
    }

    setCsvFile(file)
    setErrors({})

    // Read file content
    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target?.result as string
      setCsvContent(content)
    }
    reader.onerror = () => {
      setErrors({ csv: 'Error reading file. Please try again.' })
      setCsvFile(null)
      setCsvContent('')
    }
    reader.readAsText(file)
  }

  const handleImportClosedLoans = async () => {
    if (!csvFile) {
      setErrors({ csv: 'Please select a CSV file' })
      return
    }

    if (!csvContent.trim()) {
      setErrors({ csv: 'File appears to be empty. Please check your CSV file.' })
      return
    }

    setIsSubmitting(true)
    setErrors({})
    try {
      const response = await fetch(`/api/clients/${clientId}/closed-loans/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvContent }),
      })

      if (response.ok) {
        const data = await response.json()
        alert(`Successfully imported ${data.imported} closed loan(s)!`)
        setCsvContent('')
        setCsvFile(null)
        // Reset file input
        const fileInput = document.querySelector('input[type="file"][accept=".csv"]') as HTMLInputElement
        if (fileInput) fileInput.value = ''
        loadAvailableClosedLoans() // Refresh available loans
        onSuccess?.()
      } else {
        const error = await response.json()
        setErrors({ csv: error.error || 'Failed to import closed loans' })
      }
    } catch (error: any) {
      setErrors({ csv: error.message || 'Failed to import closed loans' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAutoSelectLoans = async () => {
    if (!selectedCycleId) {
      setErrors({ submit: 'Please select a cycle' })
      return
    }

    setIsAutoSelecting(true)
    setErrors({})
    try {
      const response = await fetch(
        `/api/clients/${clientId}/loan-audit-cycles/${selectedCycleId}/auto-select`,
        { method: 'POST' }
      )

      if (response.ok) {
        const data = await response.json()
        alert(`Successfully created ${data.auditsCreated} loan audit(s) from closed loans!`)
        onSuccess?.()
        onClose()
        resetForm()
      } else {
        const error = await response.json()
        setErrors({ submit: error.error || 'Failed to auto-select loans' })
      }
    } catch (error: any) {
      setErrors({ submit: error.message || 'Failed to auto-select loans' })
    } finally {
      setIsAutoSelecting(false)
    }
  }

  const handleAddLoan = () => {
    setLoans([
      ...loans,
      {
        loanNumber: '',
        assignedUserId: assignmentStrategy === 'manual' ? '' : undefined,
      },
    ])
  }

  const handleRemoveLoan = (index: number) => {
    setLoans(loans.filter((_: LoanData, i: number) => i !== index))
  }

  const handleLoanChange = (index: number, field: keyof LoanData, value: string) => {
    const updated = [...loans]
    updated[index] = { ...updated[index]!, [field]: value }
    setLoans(updated)
  }

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target?.result as string
      setCsvContent(content)
    }
    reader.readAsText(file)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    if (!selectedCycleId) {
      setErrors({ cycle: 'Please select a cycle' })
      return
    }

    setIsSubmitting(true)

    try {
      if (mode === 'single') {
        // Single loan creation
        const loan = loans[0]!
        if (!loan.loanNumber) {
          setErrors({ loanNumber: 'Loan number is required' })
          setIsSubmitting(false)
          return
        }

        const response = await fetch(`/api/clients/${clientId}/loan-audits`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cycleId: selectedCycleId,
            loanNumber: loan.loanNumber,
            assignedUserId: assignmentStrategy === 'single' ? singleAssignee : loan.assignedUserId,
            loanOfficerId: loan.loanOfficerId,
            dueDate: loan.dueDate || defaultDueDate,
            applicationDate: loan.applicationDate,
            closingDate: loan.closingDate,
            borrowerNames: loan.borrowerNames,
            occupancy: loan.occupancy,
            brokerName: loan.brokerName,
            brokerNmlsId: loan.brokerNmlsId,
            lender: loan.lender,
            propertyAddress: loan.propertyAddress,
          }),
        })

        if (response.ok) {
          onSuccess?.()
          onClose()
          resetForm()
        } else {
          const error = await response.json()
          setErrors({ submit: error.error || 'Failed to create audit' })
        }
      } else {
        // Bulk creation
        let loanData: LoanData[] = []
        
        if (mode === 'csv' && csvContent) {
          // Parse CSV
          try {
            const lines = csvContent.trim().split('\n')
            const headers = (lines[0] ?? '').split(',').map((h: string) => h.trim().toLowerCase())

            for (let i = 1; i < lines.length; i++) {
              const values = (lines[i] ?? '').split(',').map((v: string) => v.trim())
              const loan: LoanData = { loanNumber: '' }
              
              headers.forEach((header: string, idx: number) => {
                const value = values[idx]
                if (!value) return
                
                switch (header) {
                  case 'loan_number':
                  case 'loan number':
                    loan.loanNumber = value
                    break
                  case 'application_date':
                  case 'application date':
                    loan.applicationDate = value
                    break
                  case 'closing_date':
                  case 'closing date':
                    loan.closingDate = value
                    break
                  case 'borrower_names':
                  case 'borrower names':
                    loan.borrowerNames = value
                    break
                  case 'occupancy':
                    loan.occupancy = value
                    break
                  case 'broker_name':
                  case 'broker name':
                    loan.brokerName = value
                    break
                  case 'broker_nmls_id':
                  case 'broker nmls id':
                    loan.brokerNmlsId = value
                    break
                  case 'lender':
                    loan.lender = value
                    break
                  case 'property_address':
                  case 'property address':
                    loan.propertyAddress = value
                    break
                  case 'due_date':
                  case 'due date':
                    loan.dueDate = value
                    break
                }
              })
              
              if (loan.loanNumber) {
                loanData.push(loan)
              }
            }
          } catch (error: any) {
            setErrors({ csv: `CSV parsing error: ${error.message}` })
            setIsSubmitting(false)
            return
          }
        } else {
          // Manual bulk entry
          loanData = loans.filter((loan: LoanData) => loan.loanNumber)
        }

        if (loanData.length === 0) {
          setErrors({ submit: 'At least one loan is required' })
          setIsSubmitting(false)
          return
        }

        if (loanData.length > 100) {
          setErrors({ submit: 'Maximum 100 loans can be created at once' })
          setIsSubmitting(false)
          return
        }

        const response = await fetch(`/api/clients/${clientId}/loan-audits/bulk`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cycleId: selectedCycleId,
            loans: loanData,
            csvContent: mode === 'csv' ? csvContent : undefined,
            assignmentStrategy,
            assignedUserId: assignmentStrategy === 'single' ? singleAssignee : undefined,
            assigneeIds: assignmentStrategy === 'round-robin' ? roundRobinAssignees : undefined,
            defaultDueDate: defaultDueDate || undefined,
          }),
        })

        if (response.ok) {
          const data = await response.json()
          onSuccess?.()
          onClose()
          resetForm()
          alert(`Successfully created ${data.count} loan audit(s)`)
        } else {
          const error = await response.json()
          setErrors({ submit: error.error || 'Failed to create audits' })
        }
      }
    } catch (error: any) {
      console.error('Error creating loan audit(s):', error)
      setErrors({ submit: error.message || 'Failed to create loan audit(s)' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setMode('single')
    setSelectedCycleId('')
    setAssignmentStrategy('single')
    setSingleAssignee('')
    setRoundRobinAssignees([])
    setDefaultDueDate('')
    setLoans([{ loanNumber: '', assignedUserId: '' }])
    setCsvContent('')
    setCsvFile(null)
    setErrors({})
    setAvailableClosedLoans([])
    setIsAutoSelecting(false)
  }

  const formatName = (member: TeamMember) => {
    if (member.first_name || member.last_name) {
      return `${member.first_name || ''} ${member.last_name || ''}`.trim()
    }
    return member.email
  }

  if (!isOpen) {
    return null
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Create Loan Audit</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {mode === 'single' ? 'Create a single loan audit' : 
               mode === 'bulk' ? 'Create multiple loan audits' : 
               'Upload CSV to create loan audits'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-700 px-6">
          {[
            { id: 'single', label: 'Single Audit', icon: FileText },
            { id: 'bulk', label: 'Bulk Entry', icon: Plus },
            { id: 'csv', label: 'CSV Upload', icon: Upload },
          ].map((tab: { id: string; label: string; icon: any }) => (
            <button
              key={tab.id}
              onClick={() => {
                setMode(tab.id as any)
                if (tab.id === 'single') {
                  setLoans([{ loanNumber: '', assignedUserId: '' }])
                }
              }}
              className={`flex items-center gap-2 px-6 py-3 border-b-2 transition-colors ${
                mode === tab.id
                  ? 'border-[#035F9E] text-[#035F9E] font-medium'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Helper Text */}
        <div className="bg-gray-50 dark:bg-gray-900 p-4 mx-6 mt-4 rounded-lg">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            <strong>Tip:</strong> Most clients have automated loan selection configured. 
            Loans are automatically selected from closed loans based on your configuration 
            (fixed count or percentage) at the start of each quarter.
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            Use this form to manually create audits or import closed loans for automatic selection.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Cycle Selection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Audit Cycle <span className="text-red-500">*</span>
                </label>
                {cycles.length === 0 && (
                  <button
                    type="button"
                    onClick={createCurrentQuarterCycle}
                    className="text-xs text-[#035F9E] hover:text-blue-700 dark:hover:text-blue-400"
                  >
                    Create Current Quarter Cycle
                  </button>
                )}
              </div>
              <select
                value={selectedCycleId}
                onChange={(e) => setSelectedCycleId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              >
                <option value="">Select a cycle</option>
                {cycles.map((cycle: Cycle) => (
                  <option key={cycle.id} value={cycle.id}>
                    {cycle.cycle_label || `${cycle.cycle_period_start} - ${cycle.cycle_period_end}`}
                  </option>
                ))}
              </select>
              {errors.cycle && <p className="text-red-500 text-xs mt-1">{errors.cycle}</p>}
              {cycles.length === 0 && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  No cycles found. Click "Create Current Quarter Cycle" above to create one.
                </p>
              )}
            </div>

            {/* Cycle Info Panel */}
            {selectedCycleId && (
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">
                      Cycle: {cycles.find(c => c.id === selectedCycleId)?.cycle_label || 'N/A'}
                    </h3>
                    {clientConfig?.loan_audit_selection_method && (
                      <div className="text-sm text-blue-800 dark:text-blue-300 mb-2">
                        <p>
                          <strong>Selection Method:</strong>{' '}
                          {clientConfig.loan_audit_selection_method === 'FIXED_COUNT'
                            ? `Fixed Count (${clientConfig.loan_audit_fixed_count} loans)`
                            : `Percentage (${clientConfig.loan_audit_percentage}%)`}
                        </p>
                        <p className="mt-1">
                          <strong>Available Closed Loans:</strong> {availableClosedLoans.length} (not yet audited)
                        </p>
                      </div>
                    )}
                    {clientConfig?.loan_audit_selection_method && availableClosedLoans.length > 0 && (
                      <button
                        type="button"
                        onClick={handleAutoSelectLoans}
                        disabled={isAutoSelecting}
                        className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isAutoSelecting ? 'Selecting...' : 'Auto-Select Loans for This Cycle'}
                      </button>
                    )}
                    {!clientConfig?.loan_audit_selection_method && (
                      <p className="text-sm text-blue-800 dark:text-blue-300">
                        Configure loan selection method in the Configuration tab to enable auto-selection.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

          {/* Assignment Strategy (for bulk) */}
          {(mode === 'bulk' || mode === 'csv') && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Assignment Strategy
              </label>
              <select
                value={assignmentStrategy}
                onChange={(e) => setAssignmentStrategy(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="single">Assign All to One Person</option>
                <option value="round-robin">Distribute Evenly (Round-Robin)</option>
                <option value="manual">Manual Assignment Per Loan</option>
              </select>

              {assignmentStrategy === 'single' && (
                <div className="mt-3">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Assign To
                  </label>
                  <select
                    value={singleAssignee}
                    onChange={(e) => setSingleAssignee(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="">Select team member</option>
                    {teamMembers.map((member: TeamMember) => (
                      <option key={member.id} value={member.id}>
                        {formatName(member)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {assignmentStrategy === 'round-robin' && (
                <div className="mt-3">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Select Team Members (will distribute evenly)
                  </label>
                  <div className="space-y-2 max-h-40 overflow-y-auto border border-gray-300 dark:border-gray-600 rounded-lg p-2">
                    {teamMembers.map((member: TeamMember) => (
                      <label key={member.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={roundRobinAssignees.includes(member.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setRoundRobinAssignees([...roundRobinAssignees, member.id])
                            } else {
                              setRoundRobinAssignees(roundRobinAssignees.filter((id: string) => id !== member.id))
                            }
                          }}
                          className="rounded"
                        />
                        <span className="text-sm text-gray-900 dark:text-white">{formatName(member)}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Default Due Date (for bulk) */}
          {(mode === 'bulk' || mode === 'csv') && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Default Due Date (optional)
              </label>
              <input
                type="date"
                value={defaultDueDate}
                onChange={(e) => setDefaultDueDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          )}

          {/* Import Closed Loans Section - Only for CSV Upload mode */}
          {mode === 'csv' && selectedCycleId && (
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg space-y-4">
              <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-300">
                Import Closed Loans
              </h4>
              <p className="text-xs text-blue-800 dark:text-blue-300">
                Upload a CSV file with closed loans for this cycle period. These loans will be available for automatic selection.
              </p>
              
              {/* CSV Template Example */}
              <div className="bg-white dark:bg-gray-800 p-3 rounded border border-blue-200 dark:border-blue-800">
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">CSV Format (example):</p>
                <pre className="text-xs text-gray-600 dark:text-gray-400 font-mono overflow-x-auto">
{`loan_number,closing_date,application_date,borrower_names,property_address,occupancy,broker_name,broker_nmls_id,lender,loan_amount
LOAN-001,2025-01-15,2024-12-01,"John & Jane Doe","123 Main St, City, ST 12345",Primary Residence,ABC Mortgage,123456,ABC Bank,250000.00
LOAN-002,2025-01-20,2024-12-05,"Bob Smith","456 Oak Ave, City, ST 12345",Investment Property,XYZ Lending,789012,XYZ Bank,180000.00`}
                </pre>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  <strong>Required columns:</strong> loan_number, closing_date<br />
                  <strong>Optional columns:</strong> application_date, borrower_names, property_address, occupancy, broker_name, broker_nmls_id, lender, loan_amount
                </p>
              </div>

              <div>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                />
                {csvFile && (
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                    Selected: {csvFile.name}
                  </p>
                )}
                {errors.csv && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.csv}</p>
                )}
              </div>

              <button
                type="button"
                onClick={handleImportClosedLoans}
                disabled={isSubmitting || !csvFile}
                className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Importing...' : 'Import Closed Loans'}
              </button>
            </div>
          )}

          {/* CSV Upload */}
          {mode === 'csv' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Upload CSV File
              </label>
              <input
                type="file"
                accept=".csv"
                onChange={handleCsvUpload}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
              {csvContent && (
                <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    CSV loaded. Expected columns: loan_number, application_date, closing_date, borrower_names, occupancy, broker_name, broker_nmls_id, lender, property_address, due_date
                  </p>
                </div>
              )}
              {errors.csv && <p className="text-red-500 text-xs mt-1">{errors.csv}</p>}
            </div>
          )}

          {/* Loan Forms */}
          {mode !== 'csv' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Loan Details
                </label>
                {mode === 'bulk' && (
                  <button
                    type="button"
                    onClick={handleAddLoan}
                    className="flex items-center gap-2 px-3 py-1 text-sm bg-[#035F9E] text-white rounded-lg hover:bg-blue-700"
                  >
                    <Plus className="w-4 h-4" />
                    Add Another Loan
                  </button>
                )}
              </div>

              {loans.map((loan: LoanData, index: number) => (
                <div key={index} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg space-y-3">
                  {mode === 'bulk' && (
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Loan {index + 1}</span>
                      {loans.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveLoan(index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Loan Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={loan.loanNumber}
                        onChange={(e) => handleLoanChange(index, 'loanNumber', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        required
                      />
                    </div>

                    {assignmentStrategy === 'manual' && (
                      <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Assign To
                        </label>
                        <select
                          value={loan.assignedUserId || ''}
                          onChange={(e) => handleLoanChange(index, 'assignedUserId', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        >
                          <option value="">Select assignee</option>
                          {teamMembers.map((member: TeamMember) => (
                            <option key={member.id} value={member.id}>
                              {formatName(member)}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Application Date
                      </label>
                      <input
                        type="date"
                        value={loan.applicationDate || ''}
                        onChange={(e) => handleLoanChange(index, 'applicationDate', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Closing Date
                      </label>
                      <input
                        type="date"
                        value={loan.closingDate || ''}
                        onChange={(e) => handleLoanChange(index, 'closingDate', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Borrower Names
                      </label>
                      <input
                        type="text"
                        value={loan.borrowerNames || ''}
                        onChange={(e) => handleLoanChange(index, 'borrowerNames', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Due Date
                      </label>
                      <input
                        type="date"
                        value={loan.dueDate || ''}
                        onChange={(e) => handleLoanChange(index, 'dueDate', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Property Address
                      </label>
                      <input
                        type="text"
                        value={loan.propertyAddress || ''}
                        onChange={(e) => handleLoanChange(index, 'propertyAddress', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Lender
                      </label>
                      <input
                        type="text"
                        value={loan.lender || ''}
                        onChange={(e) => handleLoanChange(index, 'lender', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Loan Officer
                      </label>
                      <select
                        value={loan.loanOfficerId || ''}
                        onChange={(e) => handleLoanChange(index, 'loanOfficerId', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      >
                        <option value="">Select Loan Officer</option>
                        {loanOfficers.map((officer: any) => (
                          <option key={officer.id} value={officer.id}>
                            {officer.fullName || officer.full_name} {officer.nmlsId || officer.nmls_id ? `(${officer.nmlsId || officer.nmls_id})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {errors.submit && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-800 dark:text-red-300">{errors.submit}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-white bg-[#035F9E] rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Creating...' : mode === 'single' ? 'Create Audit' : `Create ${loans.length} Audit${loans.length !== 1 ? 's' : ''}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

