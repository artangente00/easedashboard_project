'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, User, DollarSign, Clock, Calendar, FileText, Briefcase, CheckSquare, Mail, Link2, AlertCircle, Plus, Edit2, Save, X, ShieldCheck } from 'lucide-react'
import AddCompensationModal from './AddCompensationModal'
import AddBenefitEnrollmentModal from './AddBenefitEnrollmentModal'
import CreateChecklistModal from './CreateChecklistModal'
import AddPTORequestModal from './AddPTORequestModal'
import { useAuth } from '@/context/AuthContext'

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
  gray700: '#374151',
  gray900: '#111827',
  white: '#fff',
}

interface EmployeeDetail {
  id: string
  employee_id: string
  first_name: string
  last_name: string
  email: string
  cell_phone: string | null
  address: string | null
  start_date: string | null
  end_date: string | null
  employment_type: string
  status: string
  classification: string
  job_title: string | null
  department: string | null
  expected_hours_per_week: number | null
  min_hours_per_week: number | null
  max_hours_per_week: number | null
  // Credentials
  nmls_id: string | null
  professional_licenses: string[] | null
  ce_credits_completed: number | null
  ce_credits_required: number | null
  user: {
    id: string
    email: string
    first_name: string | null
    last_name: string | null
    cognito_sub: string | null
  } | null
  manager: {
    id: string
    first_name: string
    last_name: string
    employee_id: string
  } | null
  employment_agreement: {
    id: string
    title: string
    agreement_status: string | null
    agreement_end_date: string | null
  } | null
  compensation_history: any[]
  time_entries: any[]
  pto_requests: any[]
  pto_balances: any[]
  benefits_enrollments: any[]
  hr_documents: any[]
  employee_checklists: any[]
}

interface EmployeeDetailViewProps {
  employeeId: string
}

export default function EmployeeDetailView({ employeeId }: EmployeeDetailViewProps) {
  const router = useRouter()
  const { user } = useAuth()
  const [employee, setEmployee] = useState<EmployeeDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'compensation' | 'time' | 'pto' | 'benefits' | 'credentials' | 'documents' | 'checklists'>('overview')
  const [sendingInvitation, setSendingInvitation] = useState(false)
  const [linkingUser, setLinkingUser] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Modal states
  const [showCompensationModal, setShowCompensationModal] = useState(false)
  const [showBenefitModal, setShowBenefitModal] = useState(false)
  const [showChecklistModal, setShowChecklistModal] = useState(false)
  const [checklistType, setChecklistType] = useState<'ONBOARDING' | 'OFFBOARDING'>('ONBOARDING')
  const [showPTOModal, setShowPTOModal] = useState(false)

  // Permission check
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'
  const canCreatePTORequest = isAdmin || (user?.id && employee?.user?.id === user.id)

  // PTO balance editing state
  const [editingBalance, setEditingBalance] = useState(false)
  const [savingBalance, setSavingBalance] = useState(false)
  const [balanceFormData, setBalanceFormData] = useState({ pto_balance: '0', sick_balance: '0' })

  // Credentials editing state
  const [editingNmls, setEditingNmls] = useState(false)
  const [nmlsValue, setNmlsValue] = useState('')
  const [savingNmls, setSavingNmls] = useState(false)
  const [newLicense, setNewLicense] = useState('')
  const [savingLicense, setSavingLicense] = useState(false)

  useEffect(() => { loadEmployee() }, [employeeId])

  const loadEmployee = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/hr/employees/${employeeId}`)
      if (!response.ok) throw new Error('Failed to fetch employee')
      const data = await response.json()
      setEmployee(data)
      if (data.pto_balances && data.pto_balances.length > 0) {
        setBalanceFormData({
          pto_balance: parseFloat(data.pto_balances[0]?.pto_balance?.toString() || '0').toFixed(1),
          sick_balance: parseFloat(data.pto_balances[0]?.sick_balance?.toString() || '0').toFixed(1),
        })
      }
      setNmlsValue(data.nmls_id || '')
    } catch (error) {
      console.error('Error loading employee:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveBalance = async () => {
    if (!employee) return
    setSavingBalance(true)
    try {
      const currentYear = new Date().getFullYear()
      const response = await fetch(`/api/hr/pto-balances/${employeeId}?year=${currentYear}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pto_balance: parseFloat(balanceFormData.pto_balance),
          sick_balance: parseFloat(balanceFormData.sick_balance),
        }),
      })
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update balance')
      }
      setMessage({ type: 'success', text: 'PTO balance updated successfully!' })
      setEditingBalance(false)
      await loadEmployee()
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to update balance' })
    } finally {
      setSavingBalance(false)
    }
  }

  const handleCancelEditBalance = () => {
    if (employee?.pto_balances && employee.pto_balances.length > 0) {
      setBalanceFormData({
        pto_balance: parseFloat(employee.pto_balances[0]?.pto_balance?.toString() || '0').toFixed(1),
        sick_balance: parseFloat(employee.pto_balances[0]?.sick_balance?.toString() || '0').toFixed(1),
      })
    }
    setEditingBalance(false)
  }

  const handleSendInvitation = async () => {
    if (!employee) return
    setSendingInvitation(true)
    setMessage(null)
    try {
      const response = await fetch(`/api/hr/employees/${employeeId}/send-invitation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'team_member' }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Failed to send invitation')
      setMessage({ type: 'success', text: 'Invitation sent successfully! The employee will receive an email to create their account.' })
      await loadEmployee()
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to send invitation' })
    } finally {
      setSendingInvitation(false)
    }
  }

  const handleLinkUser = async (email: string) => {
    if (!employee) return
    setLinkingUser(true)
    setMessage(null)
    try {
      const response = await fetch(`/api/hr/employees/${employeeId}/link-user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Failed to link user')
      setMessage({ type: 'success', text: 'Employee linked to user account successfully!' })
      await loadEmployee()
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to link user' })
    } finally {
      setLinkingUser(false)
    }
  }

  const handleSaveNmls = async () => {
    if (!employee) return
    setSavingNmls(true)
    try {
      const response = await fetch(`/api/hr/employees/${employeeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nmls_id: nmlsValue || null }),
      })
      if (!response.ok) throw new Error('Failed to update NMLS ID')
      setMessage({ type: 'success', text: 'NMLS ID updated successfully!' })
      setEditingNmls(false)
      await loadEmployee()
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to update NMLS ID' })
    } finally {
      setSavingNmls(false)
    }
  }

  const handleAddLicense = async () => {
    if (!employee || !newLicense.trim()) return
    setSavingLicense(true)
    try {
      const current = employee.professional_licenses || []
      const updated = [...current, newLicense.trim()]
      const response = await fetch(`/api/hr/employees/${employeeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ professional_licenses: updated }),
      })
      if (!response.ok) throw new Error('Failed to add license')
      setNewLicense('')
      await loadEmployee()
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to add license' })
    } finally {
      setSavingLicense(false)
    }
  }

  const handleRemoveLicense = async (license: string) => {
    if (!employee) return
    try {
      const updated = (employee.professional_licenses || []).filter(l => l !== license)
      const response = await fetch(`/api/hr/employees/${employeeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ professional_licenses: updated }),
      })
      if (!response.ok) throw new Error('Failed to remove license')
      await loadEmployee()
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to remove license' })
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 256 }}>
        <Loader2 style={{ width: 32, height: 32, color: colors.blue, animation: 'spin 1s linear infinite' }} />
        <span style={{ marginLeft: 12, color: colors.gray500 }}>Loading employee...</span>
      </div>
    )
  }

  if (!employee) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 0' }}>
        <p style={{ color: colors.gray500 }}>Employee not found</p>
        <button onClick={() => router.back()} style={{ marginTop: 16, color: colors.blue, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>
          Go back
        </button>
      </div>
    )
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: User },
    { id: 'compensation', label: 'Compensation', icon: DollarSign },
    { id: 'time', label: 'Time & Attendance', icon: Clock },
    { id: 'pto', label: 'PTO', icon: Calendar },
    { id: 'benefits', label: 'Benefits', icon: Briefcase },
    { id: 'credentials', label: 'Credentials', icon: ShieldCheck },
    { id: 'documents', label: 'Documents', icon: FileText },
    { id: 'checklists', label: 'Checklists', icon: CheckSquare },
  ]

  const inputStyle: React.CSSProperties = {
    padding: '8px 12px', fontSize: 14, border: `1px solid ${colors.gray200}`,
    borderRadius: 8, outline: 'none', background: colors.white, color: colors.gray900, width: '100%', boxSizing: 'border-box',
  }

  const btnPrimary: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', gap: 8,
    padding: '8px 16px', background: colors.blue, color: colors.white,
    borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 500,
  }

  const cardStyle: React.CSSProperties = {
    background: colors.white, borderRadius: 8, boxShadow: '0 4px 6px rgba(0,0,0,0.07)', padding: 24,
  }

  const getStatusBadge = (status: string): React.CSSProperties => {
    const base: React.CSSProperties = { padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 500 }
    if (status === 'ACTIVE') return { ...base, background: '#D1FAE5', color: '#065F46' }
    if (status === 'TERMINATED') return { ...base, background: '#FEE2E2', color: '#991B1B' }
    return { ...base, background: '#FEF3C7', color: '#92400E' }
  }

  const ceCompleted = employee.ce_credits_completed ?? 0
  const ceRequired = employee.ce_credits_required ?? 0
  const cePercent = ceRequired > 0 ? Math.min(100, Math.round((ceCompleted / ceRequired) * 100)) : 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div>
        <button onClick={() => router.back()} style={{ color: colors.blue, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', marginBottom: 16, fontSize: 14 }}>
          ← Back to Employees
        </button>
        <h2 style={{ fontSize: 24, fontWeight: 700, color: colors.navy, margin: 0 }}>
          {employee.first_name} {employee.last_name}
        </h2>
        <p style={{ color: colors.gray600, marginTop: 4 }}>
          {employee.employee_id} • {employee.job_title || 'No position'}
        </p>
      </div>

      {/* Tabs */}
      <div style={{ borderBottom: `1px solid ${colors.gray200}` }}>
        <nav style={{ display: 'flex', gap: 0, overflowX: 'auto' }}>
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '16px 4px', marginRight: 32,
                borderBottom: activeTab === id ? `2px solid ${colors.blue}` : '2px solid transparent',
                color: activeTab === id ? colors.blue : colors.gray500,
                fontWeight: 500, fontSize: 14,
                background: 'none', borderTop: 'none', borderLeft: 'none', borderRight: 'none',
                cursor: 'pointer', whiteSpace: 'nowrap',
              }}
            >
              <Icon style={{ width: 16, height: 16 }} />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div style={cardStyle}>
        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Clerk Account Status */}
            {employee.classification === 'EMPLOYEE' && (
              <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 8, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <h3 style={{ fontSize: 14, fontWeight: 500, color: '#1E3A5F', marginBottom: 4 }}>System Access Status</h3>
                    {employee.user ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                        <div style={{ width: 8, height: 8, background: colors.green, borderRadius: '50%' }} />
                        <p style={{ fontSize: 14, color: '#1E40AF' }}>
                          Linked to user account: {employee.user.email}
                          {employee.user.cognito_sub && (
                            <span style={{ fontSize: 12, marginLeft: 8 }}>(Cognito sub: {employee.user.cognito_sub.slice(0, 8)}...)</span>
                          )}
                        </p>
                      </div>
                    ) : (
                      <p style={{ fontSize: 14, color: '#1E40AF', marginTop: 8 }}>No system access. Employee record only.</p>
                    )}
                  </div>
                  {!employee.user && (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={handleSendInvitation} disabled={sendingInvitation}
                        style={{ ...btnPrimary, opacity: sendingInvitation ? 0.6 : 1, fontSize: 13 }}>
                        {sendingInvitation ? <><Loader2 style={{ width: 14, height: 14 }} /> Sending...</> : <><Mail style={{ width: 14, height: 14 }} /> Send Invitation</>}
                      </button>
                      <button onClick={() => handleLinkUser(employee.email)} disabled={linkingUser}
                        style={{ ...btnPrimary, background: colors.gray700, opacity: linkingUser ? 0.6 : 1, fontSize: 13 }}>
                        {linkingUser ? <><Loader2 style={{ width: 14, height: 14 }} /> Linking...</> : <><Link2 style={{ width: 14, height: 14 }} /> Link Existing User</>}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Message */}
            {message && (
              <div style={{
                borderRadius: 8, padding: 16,
                background: message.type === 'success' ? '#F0FDF4' : '#FEF2F2',
                border: `1px solid ${message.type === 'success' ? '#BBF7D0' : '#FECACA'}`,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {message.type === 'error' && <AlertCircle style={{ width: 18, height: 18, color: colors.red }} />}
                  <p style={{ fontSize: 14, color: message.type === 'success' ? '#166534' : '#991B1B' }}>{message.text}</p>
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
              {[
                { label: 'Email', value: employee.email },
                { label: 'Phone', value: employee.cell_phone || '-' },
                { label: 'Department', value: employee.department || '-' },
                { label: 'Manager', value: employee.manager ? `${employee.manager.first_name} ${employee.manager.last_name}` : '-' },
                { label: 'Hire Date', value: employee.start_date ? new Date(employee.start_date).toLocaleDateString() : '-' },
                { label: 'Expected Hours/Week', value: employee.expected_hours_per_week ? `${employee.expected_hours_per_week}h${employee.min_hours_per_week && employee.max_hours_per_week ? ` (${employee.min_hours_per_week}-${employee.max_hours_per_week})` : ''}` : '-' },
              ].map(({ label, value }) => (
                <div key={label}>
                  <h3 style={{ fontSize: 13, fontWeight: 500, color: colors.gray500, marginBottom: 4 }}>{label}</h3>
                  <p style={{ color: colors.gray900 }}>{value}</p>
                </div>
              ))}
              <div>
                <h3 style={{ fontSize: 13, fontWeight: 500, color: colors.gray500, marginBottom: 4 }}>Worker Classification</h3>
                <span style={{
                  padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 500,
                  background: employee.classification === 'EMPLOYEE' ? '#DBEAFE' : '#EDE9FE',
                  color: employee.classification === 'EMPLOYEE' ? '#1E40AF' : '#5B21B6',
                }}>
                  {employee.classification === 'EMPLOYEE' ? 'Employee' : 'Independent Contractor'}
                </span>
              </div>
              <div>
                <h3 style={{ fontSize: 13, fontWeight: 500, color: colors.gray500, marginBottom: 4 }}>Employment Status</h3>
                <span style={getStatusBadge(employee.status)}>{employee.status}</span>
              </div>
            </div>

            {employee.employment_agreement && (
              <div style={{ borderTop: `1px solid ${colors.gray200}`, paddingTop: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, color: colors.navy, marginBottom: 16 }}>Employment Agreement</h3>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 16, background: colors.gray50, borderRadius: 8 }}>
                  <div>
                    <p style={{ fontWeight: 500, color: colors.gray900 }}>{employee.employment_agreement.title}</p>
                    <p style={{ fontSize: 13, color: colors.gray500 }}>
                      Status: {employee.employment_agreement.agreement_status || 'Pending'}
                    </p>
                  </div>
                  {employee.employment_agreement.agreement_end_date && (
                    <p style={{ fontSize: 13, color: colors.gray500 }}>
                      Expires: {new Date(employee.employment_agreement.agreement_end_date).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* COMPENSATION */}
        {activeTab === 'compensation' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: colors.navy, margin: 0 }}>Compensation History</h3>
              {isAdmin && (
                <button onClick={() => setShowCompensationModal(true)} style={btnPrimary}>
                  <Plus style={{ width: 16, height: 16 }} /> Add Compensation
                </button>
              )}
            </div>
            {employee.compensation_history.length === 0 ? (
              <p style={{ color: colors.gray500 }}>No compensation history</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {employee.compensation_history.map((comp) => (
                  <div key={comp.id} style={{ padding: 16, border: `1px solid ${colors.gray200}`, borderRadius: 8 }}>
                    <p style={{ fontWeight: 500, color: colors.gray900 }}>
                      ${parseFloat(comp.pay_rate.toString()).toFixed(2)} / {comp.pay_frequency.toLowerCase()}
                    </p>
                    <p style={{ fontSize: 13, color: colors.gray500 }}>
                      {comp.pay_type} • Effective: {new Date(comp.effective_date).toLocaleDateString()}
                      {comp.end_date && ` - ${new Date(comp.end_date).toLocaleDateString()}`}
                    </p>
                    {comp.notes && <p style={{ fontSize: 13, color: colors.gray600, marginTop: 4 }}>{comp.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TIME */}
        {activeTab === 'time' && (
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 600, color: colors.navy, marginBottom: 16 }}>Time Entries</h3>
            {employee.time_entries.length === 0 ? (
              <p style={{ color: colors.gray500 }}>No time entries</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {employee.time_entries.map((entry) => (
                  <div key={entry.id} style={{ padding: 16, border: `1px solid ${colors.gray200}`, borderRadius: 8 }}>
                    <p style={{ fontWeight: 500, color: colors.gray900 }}>Week of {new Date(entry.week_start_date).toLocaleDateString()}</p>
                    <p style={{ fontSize: 13, color: colors.gray500 }}>{parseFloat(entry.total_hours.toString())} hours • {entry.status}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PTO */}
        {activeTab === 'pto' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: colors.navy, margin: 0 }}>PTO</h3>
              {canCreatePTORequest && (
                <button onClick={() => setShowPTOModal(true)} style={btnPrimary}>
                  <Calendar style={{ width: 16, height: 16 }} /> Request Time Off
                </button>
              )}
            </div>
            {employee.pto_balances.length > 0 && (
              <div style={{ marginBottom: 24, padding: 16, background: '#EFF6FF', borderRadius: 8, border: '1px solid #BFDBFE' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <h4 style={{ fontWeight: 500, color: colors.gray900, margin: 0 }}>Current Balance ({new Date().getFullYear()})</h4>
                  {isAdmin && !editingBalance && (
                    <button onClick={() => setEditingBalance(true)}
                      style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 8px', fontSize: 13, color: colors.blue, background: 'none', border: 'none', cursor: 'pointer' }}>
                      <Edit2 style={{ width: 14, height: 14 }} /> Edit
                    </button>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <p style={{ fontSize: 13, color: colors.gray600, marginBottom: 4 }}>PTO Balance</p>
                    {editingBalance ? (
                      <input type="number" step="0.1" min="0" value={balanceFormData.pto_balance}
                        onChange={(e) => setBalanceFormData({ ...balanceFormData, pto_balance: e.target.value })}
                        style={{ ...inputStyle, fontSize: 20, fontWeight: 700, color: colors.blue }} />
                    ) : (
                      <p style={{ fontSize: 24, fontWeight: 700, color: colors.blue }}>
                        {parseFloat(employee.pto_balances[0]?.pto_balance?.toString() || '0').toFixed(1)} days
                      </p>
                    )}
                  </div>
                  <div>
                    <p style={{ fontSize: 13, color: colors.gray600, marginBottom: 4 }}>Sick Balance</p>
                    {editingBalance ? (
                      <input type="number" step="0.1" min="0" value={balanceFormData.sick_balance}
                        onChange={(e) => setBalanceFormData({ ...balanceFormData, sick_balance: e.target.value })}
                        style={{ ...inputStyle, fontSize: 20, fontWeight: 700, color: colors.green }} />
                    ) : (
                      <p style={{ fontSize: 24, fontWeight: 700, color: colors.green }}>
                        {parseFloat(employee.pto_balances[0]?.sick_balance?.toString() || '0').toFixed(1)} days
                      </p>
                    )}
                  </div>
                </div>
                {editingBalance && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16, paddingTop: 16, borderTop: '1px solid #BFDBFE' }}>
                    <button onClick={handleCancelEditBalance} disabled={savingBalance}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', fontSize: 13, color: colors.gray700, background: colors.white, border: `1px solid ${colors.gray200}`, borderRadius: 8, cursor: 'pointer' }}>
                      <X style={{ width: 14, height: 14 }} /> Cancel
                    </button>
                    <button onClick={handleSaveBalance} disabled={savingBalance}
                      style={{ ...btnPrimary, fontSize: 13, opacity: savingBalance ? 0.6 : 1 }}>
                      {savingBalance ? <><Loader2 style={{ width: 14, height: 14 }} /> Saving...</> : <><Save style={{ width: 14, height: 14 }} /> Save</>}
                    </button>
                  </div>
                )}
              </div>
            )}
            <h4 style={{ fontWeight: 500, color: colors.gray900, marginBottom: 8 }}>Recent Requests</h4>
            {employee.pto_requests.length === 0 ? (
              <p style={{ color: colors.gray500 }}>No PTO requests</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {employee.pto_requests.map((request) => {
                  const statusColors: Record<string, React.CSSProperties> = {
                    SUBMITTED: { background: '#DBEAFE', color: '#1E40AF' },
                    PENDING_APPROVAL: { background: '#FEF3C7', color: '#92400E' },
                    APPROVED: { background: '#D1FAE5', color: '#065F46' },
                    DENIED: { background: '#FEE2E2', color: '#991B1B' },
                    CANCELLED: { background: colors.gray100, color: colors.gray600 },
                  }
                  const badge = statusColors[request.status] || statusColors.SUBMITTED
                  return (
                    <div key={request.id} style={{ padding: 16, border: `1px solid ${colors.gray200}`, borderRadius: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <p style={{ fontWeight: 500, color: colors.gray900 }}>
                          {new Date(request.start_date).toLocaleDateString()} - {new Date(request.end_date).toLocaleDateString()}
                        </p>
                        <span style={{ padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 500, ...badge }}>
                          {request.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p style={{ fontSize: 13, color: colors.gray500 }}>
                        {parseFloat(request.total_days.toString())} {parseFloat(request.total_days.toString()) === 1 ? 'day' : 'days'} • {request.request_type}
                      </p>
                      {request.reason && <p style={{ fontSize: 13, color: colors.gray600, marginTop: 4 }}>{request.reason}</p>}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* BENEFITS */}
        {activeTab === 'benefits' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: colors.navy, margin: 0 }}>Benefits Enrollments</h3>
              {isAdmin && (
                <button onClick={() => setShowBenefitModal(true)} style={btnPrimary}>
                  <Plus style={{ width: 16, height: 16 }} /> Add Benefit Enrollment
                </button>
              )}
            </div>
            {employee.benefits_enrollments.length === 0 ? (
              <p style={{ color: colors.gray500 }}>No active benefits enrollments</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {employee.benefits_enrollments.map((benefit) => (
                  <div key={benefit.id} style={{ padding: 16, border: `1px solid ${colors.gray200}`, borderRadius: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <div>
                        <p style={{ fontWeight: 500, color: colors.gray900 }}>{benefit.plan_name}</p>
                        <p style={{ fontSize: 13, color: colors.gray500 }}>{benefit.benefit_type} • {benefit.coverage_level}</p>
                        <p style={{ fontSize: 13, color: colors.gray600, marginTop: 4 }}>
                          Employee: ${parseFloat(benefit.employee_contribution?.toString() || '0').toFixed(2)}/mo •{' '}
                          Company: ${parseFloat(benefit.company_contribution?.toString() || '0').toFixed(2)}/mo
                        </p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <p style={{ fontSize: 13, color: colors.gray500 }}>Effective</p>
                        <p style={{ fontSize: 13, fontWeight: 500, color: colors.gray900 }}>{new Date(benefit.effective_date).toLocaleDateString()}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CREDENTIALS */}
        {activeTab === 'credentials' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 600, color: colors.navy, margin: 0 }}>Credentials & Licensing</h3>

            {/* NMLS ID */}
            <div style={{ padding: 20, border: `1px solid ${colors.gray200}`, borderRadius: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <h4 style={{ fontSize: 14, fontWeight: 600, color: colors.navy, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck style={{ width: 16, height: 16, color: colors.teal }} />
                  NMLS ID
                </h4>
                {isAdmin && !editingNmls && (
                  <button onClick={() => { setEditingNmls(true); setNmlsValue(employee.nmls_id || '') }}
                    style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 8px', fontSize: 13, color: colors.blue, background: 'none', border: 'none', cursor: 'pointer' }}>
                    <Edit2 style={{ width: 14, height: 14 }} /> Edit
                  </button>
                )}
              </div>
              {editingNmls ? (
                <div style={{ display: 'flex', gap: 8 }}>
                  <input type="text" value={nmlsValue} onChange={(e) => setNmlsValue(e.target.value)}
                    placeholder="Enter NMLS ID..." style={{ ...inputStyle, maxWidth: 200 }} />
                  <button onClick={handleSaveNmls} disabled={savingNmls}
                    style={{ ...btnPrimary, fontSize: 13, opacity: savingNmls ? 0.6 : 1 }}>
                    {savingNmls ? 'Saving...' : <><Save style={{ width: 14, height: 14 }} /> Save</>}
                  </button>
                  <button onClick={() => setEditingNmls(false)}
                    style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '8px 12px', fontSize: 13, color: colors.gray600, background: colors.white, border: `1px solid ${colors.gray200}`, borderRadius: 8, cursor: 'pointer' }}>
                    <X style={{ width: 14, height: 14 }} /> Cancel
                  </button>
                </div>
              ) : (
                <p style={{ fontSize: 22, fontWeight: 700, color: employee.nmls_id ? colors.navy : colors.gray400 }}>
                  {employee.nmls_id || 'Not set'}
                </p>
              )}
            </div>

            {/* Professional Licenses */}
            <div style={{ padding: 20, border: `1px solid ${colors.gray200}`, borderRadius: 8 }}>
              <h4 style={{ fontSize: 14, fontWeight: 600, color: colors.navy, margin: '0 0 12px 0' }}>Professional Licenses</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                {(employee.professional_licenses || []).length === 0 ? (
                  <p style={{ color: colors.gray400, fontSize: 14 }}>No licenses on file</p>
                ) : (
                  (employee.professional_licenses || []).map((license) => (
                    <span key={license} style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '4px 12px', background: '#EFF6FF', color: colors.blue,
                      borderRadius: 16, fontSize: 13, fontWeight: 500,
                    }}>
                      {license}
                      {isAdmin && (
                        <button onClick={() => handleRemoveLicense(license)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, lineHeight: 1, color: '#93C5FD' }}>
                          <X style={{ width: 12, height: 12 }} />
                        </button>
                      )}
                    </span>
                  ))
                )}
              </div>
              {isAdmin && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <input type="text" value={newLicense} onChange={(e) => setNewLicense(e.target.value)}
                    placeholder="Add license (e.g. MLO, Series 7)..."
                    style={{ ...inputStyle, maxWidth: 280 }}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddLicense()} />
                  <button onClick={handleAddLicense} disabled={!newLicense.trim() || savingLicense}
                    style={{ ...btnPrimary, fontSize: 13, opacity: !newLicense.trim() || savingLicense ? 0.5 : 1 }}>
                    <Plus style={{ width: 14, height: 14 }} /> Add
                  </button>
                </div>
              )}
            </div>

            {/* CE Credits */}
            <div style={{ padding: 20, border: `1px solid ${colors.gray200}`, borderRadius: 8 }}>
              <h4 style={{ fontSize: 14, fontWeight: 600, color: colors.navy, margin: '0 0 16px 0' }}>Continuing Education Credits</h4>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 14, color: colors.gray600 }}>Progress</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: colors.navy }}>
                  {ceCompleted} / {ceRequired} credits
                </span>
              </div>
              <div style={{ background: colors.gray100, borderRadius: 8, height: 12, overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${cePercent}%`,
                  background: cePercent >= 100 ? colors.green : colors.teal,
                  borderRadius: 8,
                  transition: 'width 0.4s ease',
                }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
                <span style={{ fontSize: 12, color: colors.gray500 }}>{cePercent}% complete</span>
                {cePercent >= 100 && (
                  <span style={{ fontSize: 12, fontWeight: 600, color: colors.green }}>✓ Requirement met</span>
                )}
              </div>
            </div>

            {/* Message */}
            {message && (
              <div style={{
                borderRadius: 8, padding: 16,
                background: message.type === 'success' ? '#F0FDF4' : '#FEF2F2',
                border: `1px solid ${message.type === 'success' ? '#BBF7D0' : '#FECACA'}`,
              }}>
                <p style={{ fontSize: 14, color: message.type === 'success' ? '#166534' : '#991B1B', margin: 0 }}>{message.text}</p>
              </div>
            )}
          </div>
        )}

        {/* DOCUMENTS */}
        {activeTab === 'documents' && (
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 600, color: colors.navy, marginBottom: 16 }}>Documents</h3>
            {employee.hr_documents.length === 0 ? (
              <p style={{ color: colors.gray500 }}>No documents</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {employee.hr_documents.map((doc) => (
                  <div key={doc.id} style={{ padding: 16, border: `1px solid ${colors.gray200}`, borderRadius: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <p style={{ fontWeight: 500, color: colors.gray900 }}>{doc.title}</p>
                        <p style={{ fontSize: 13, color: colors.gray500 }}>
                          {doc.document_type} • {doc.signed_date ? `Signed ${new Date(doc.signed_date).toLocaleDateString()}` : 'Not signed'}
                        </p>
                      </div>
                      {doc.file_url && (
                        <a href={doc.file_url} target="_blank" rel="noopener noreferrer"
                          style={{ color: colors.blue, textDecoration: 'underline', fontSize: 13 }}>
                          View
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CHECKLISTS */}
        {activeTab === 'checklists' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: colors.navy, margin: 0 }}>Checklists</h3>
              {isAdmin && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => { setChecklistType('ONBOARDING'); setShowChecklistModal(true) }} style={btnPrimary}>
                    <Plus style={{ width: 16, height: 16 }} /> Create Onboarding Checklist
                  </button>
                  <button onClick={() => { setChecklistType('OFFBOARDING'); setShowChecklistModal(true) }}
                    style={{ ...btnPrimary, background: colors.orange }}>
                    <Plus style={{ width: 16, height: 16 }} /> Create Offboarding Checklist
                  </button>
                </div>
              )}
            </div>
            {employee.employee_checklists.length === 0 ? (
              <p style={{ color: colors.gray500 }}>No checklists</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {employee.employee_checklists.map((checklist) => (
                  <div key={checklist.id} style={{ padding: 16, border: `1px solid ${colors.gray200}`, borderRadius: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                      <div>
                        <p style={{ fontWeight: 500, color: colors.gray900 }}>
                          {checklist.checklist_type === 'ONBOARDING' ? 'Onboarding' : 'Offboarding'} Checklist
                        </p>
                        <span style={{
                          padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 500, marginTop: 4, display: 'inline-block',
                          background: checklist.status === 'COMPLETED' ? '#D1FAE5' : checklist.status === 'IN_PROGRESS' ? '#FEF3C7' : colors.gray100,
                          color: checklist.status === 'COMPLETED' ? '#065F46' : checklist.status === 'IN_PROGRESS' ? '#92400E' : colors.gray600,
                        }}>
                          {checklist.status}
                        </span>
                      </div>
                    </div>
                    {checklist.items && checklist.items.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {checklist.items.map((item: any) => (
                          <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 14, padding: '6px 8px', borderRadius: 6 }}>
                            <input type="checkbox" checked={item.status === 'COMPLETED'}
                              onChange={async () => {
                                if (item.status !== 'COMPLETED') {
                                  try {
                                    const response = await fetch(`/api/hr/checklists/${checklist.id}/items/${item.id}/complete`, {
                                      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}),
                                    })
                                    if (response.ok) await loadEmployee()
                                  } catch (error) { console.error('Error completing item:', error) }
                                }
                              }}
                              disabled={item.status === 'COMPLETED'} style={{ cursor: 'pointer' }} />
                            <div style={{ flex: 1 }}>
                              <span style={{ textDecoration: item.status === 'COMPLETED' ? 'line-through' : 'none', color: item.status === 'COMPLETED' ? colors.gray400 : colors.gray900 }}>
                                {item.item_text}
                              </span>
                              <span style={{ marginLeft: 8, fontSize: 12, color: colors.gray500 }}>({item.category})</span>
                            </div>
                          </div>
                        ))}
                        <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${colors.gray200}` }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
                            <span style={{ color: colors.gray600 }}>Progress</span>
                            <span style={{ fontWeight: 500, color: colors.gray900 }}>
                              {checklist.items.filter((i: any) => i.status === 'COMPLETED').length} / {checklist.items.length} items
                            </span>
                          </div>
                          <div style={{ background: colors.gray100, borderRadius: 8, height: 8 }}>
                            <div style={{
                              height: '100%', borderRadius: 8, background: colors.blue, transition: 'width 0.3s',
                              width: `${(checklist.items.filter((i: any) => i.status === 'COMPLETED').length / checklist.items.length) * 100}%`,
                            }} />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      <AddCompensationModal isOpen={showCompensationModal} onClose={() => setShowCompensationModal(false)} employeeId={employeeId} onSuccess={loadEmployee} />
      <AddBenefitEnrollmentModal isOpen={showBenefitModal} onClose={() => setShowBenefitModal(false)} employeeId={employeeId} onSuccess={loadEmployee} />
      <CreateChecklistModal isOpen={showChecklistModal} onClose={() => setShowChecklistModal(false)} employeeId={employeeId} checklistType={checklistType} onSuccess={loadEmployee} />
      <AddPTORequestModal isOpen={showPTOModal} onClose={() => setShowPTOModal(false)} employeeId={employeeId} onSuccess={loadEmployee} />
    </div>
  )
}
