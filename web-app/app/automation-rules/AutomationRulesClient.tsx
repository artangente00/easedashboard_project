'use client'

import { useState, useEffect, useCallback } from 'react'
import { Zap, Plus, Edit2, Clock, ChevronDown, ChevronUp, X, Check, AlertTriangle, ToggleLeft, ToggleRight, Loader2 } from 'lucide-react'

// ── Types ────────────────────────────────────────────────────────────────────

interface AutomationRule {
  id: string
  name: string
  description: string
  trigger: string
  action: string
  enabled: boolean
  is_system: boolean
  last_run?: string | null
  run_count?: number
  trigger_badge?: string
  action_badge?: string
}

interface Condition {
  key: string
  operator: string
  value: string
}

interface NewRuleForm {
  name: string
  trigger_event: string
  conditions: Condition[]
  action_type: string
  action_value: string
}

// ── System rules preset ───────────────────────────────────────────────────────

const SYSTEM_RULES: AutomationRule[] = [
  {
    id: 'sys-1',
    name: 'Overdue Task Alert',
    description: 'When task due date passes → auto-set status to Overdue alert',
    trigger: 'task.due_date_passed',
    action: 'set_status_overdue',
    enabled: true,
    is_system: true,
    last_run: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    run_count: 142,
    trigger_badge: 'Due Date Passed',
    action_badge: 'Set Status: Overdue',
  },
  {
    id: 'sys-2',
    name: 'Project Auto-Complete',
    description: 'When all project tasks complete → mark project Done',
    trigger: 'project.all_tasks_complete',
    action: 'mark_project_done',
    enabled: true,
    is_system: true,
    last_run: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    run_count: 28,
    trigger_badge: 'All Tasks Done',
    action_badge: 'Mark Project Done',
  },
  {
    id: 'sys-3',
    name: 'License Renewal Reminder',
    description: 'When license expires in 90 days → auto-create renewal project',
    trigger: 'license.expiring_90d',
    action: 'create_renewal_project',
    enabled: true,
    is_system: true,
    last_run: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    run_count: 5,
    trigger_badge: 'License Expiring (90d)',
    action_badge: 'Create Renewal Project',
  },
  {
    id: 'sys-4',
    name: 'Task Assignment Notification',
    description: 'When task assigned → email notification to assignee',
    trigger: 'task.assigned',
    action: 'email_assignee',
    enabled: true,
    is_system: true,
    last_run: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    run_count: 317,
    trigger_badge: 'Task Assigned',
    action_badge: 'Email Assignee',
  },
  {
    id: 'sys-5',
    name: 'Client Portal Flag',
    description: 'When task status = Waiting on Client → flag in client portal',
    trigger: 'task.status_waiting_client',
    action: 'flag_client_portal',
    enabled: false,
    is_system: true,
    last_run: null,
    run_count: 0,
    trigger_badge: 'Waiting on Client',
    action_badge: 'Flag in Portal',
  },
  {
    id: 'sys-6',
    name: 'Off-Track Project Alert',
    description: 'When project health = OFF_TRACK → notify project owner',
    trigger: 'project.health_off_track',
    action: 'notify_project_owner',
    enabled: true,
    is_system: true,
    last_run: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    run_count: 11,
    trigger_badge: 'Health: OFF_TRACK',
    action_badge: 'Notify Owner',
  },
  {
    id: 'sys-7',
    name: 'New Client Onboarding',
    description: 'When new client added → create onboarding project from template',
    trigger: 'client.created',
    action: 'create_onboarding_project',
    enabled: true,
    is_system: true,
    last_run: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    run_count: 19,
    trigger_badge: 'New Client Added',
    action_badge: 'Create Onboarding Project',
  },
  {
    id: 'sys-8',
    name: 'Exam Prep Project',
    description: 'When exam notification received → create Exam Prep project',
    trigger: 'exam.notification_received',
    action: 'create_exam_prep_project',
    enabled: false,
    is_system: true,
    last_run: null,
    run_count: 0,
    trigger_badge: 'Exam Notification',
    action_badge: 'Create Exam Prep',
  },
]

const TRIGGER_OPTIONS = [
  { value: 'task.due_date_passed',       label: 'Task: Due date passes' },
  { value: 'task.assigned',              label: 'Task: Assigned to user' },
  { value: 'task.status_changed',        label: 'Task: Status changes' },
  { value: 'task.status_waiting_client', label: 'Task: Status = Waiting on Client' },
  { value: 'task.completed',             label: 'Task: Completed' },
  { value: 'project.all_tasks_complete', label: 'Project: All tasks complete' },
  { value: 'project.health_off_track',   label: 'Project: Health = OFF_TRACK' },
  { value: 'project.created',            label: 'Project: Created' },
  { value: 'client.created',             label: 'Client: Created' },
  { value: 'license.expiring_90d',       label: 'License: Expiring in 90 days' },
  { value: 'license.expiring_30d',       label: 'License: Expiring in 30 days' },
  { value: 'exam.notification_received', label: 'Exam: Notification received' },
]

const ACTION_OPTIONS = [
  { value: 'set_status_overdue',        label: 'Set task status to Overdue' },
  { value: 'mark_project_done',         label: 'Mark project as Done' },
  { value: 'create_renewal_project',    label: 'Create renewal project' },
  { value: 'create_onboarding_project', label: 'Create onboarding project' },
  { value: 'create_exam_prep_project',  label: 'Create Exam Prep project' },
  { value: 'email_assignee',            label: 'Email notification to assignee' },
  { value: 'email_owner',               label: 'Email notification to owner' },
  { value: 'notify_project_owner',      label: 'Notify project owner' },
  { value: 'flag_client_portal',        label: 'Flag task in client portal' },
  { value: 'send_slack',                label: 'Send Slack notification' },
  { value: 'create_task',               label: 'Create a new task' },
]

const CONDITION_OPERATORS = ['equals', 'not_equals', 'contains', 'greater_than', 'less_than', 'is_empty', 'is_not_empty']

// ── Utilities ─────────────────────────────────────────────────────────────────

function formatRelative(iso?: string | null): string {
  if (!iso) return 'Never'
  const date = new Date(iso)
  const now = new Date()
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (diff < 60)   return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

// ── Sub-components ─────────────────────────────────────────────────────────

function Badge({ label, color }: { label: string; color: string }) {
  const palettes: Record<string, { bg: string; text: string }> = {
    blue:   { bg: '#EFF6FF', text: '#035F9E' },
    green:  { bg: '#ECFDF5', text: '#16A34A' },
    orange: { bg: '#FFF7ED', text: '#F97316' },
    red:    { bg: '#FEF2F2', text: '#DC3545' },
    gray:   { bg: '#F3F4F6', text: '#6B7280' },
    teal:   { bg: '#E0F7FA', text: '#2E75B6' },
  }
  const p = palettes[color] ?? palettes.gray ?? { bg: '#F3F4F6', text: '#6B7280' }
  return (
    <span style={{
      fontSize: 11,
      fontWeight: 600,
      padding: '2px 8px',
      borderRadius: 10,
      background: p.bg,
      color: p.text,
      whiteSpace: 'nowrap',
    }}>
      {label}
    </span>
  )
}

function ToggleSwitch({ enabled, onChange, loading }: { enabled: boolean; onChange: () => void; loading: boolean }) {
  return (
    <button
      onClick={onChange}
      disabled={loading}
      title={enabled ? 'Click to disable' : 'Click to enable'}
      style={{
        background: 'transparent',
        border: 'none',
        cursor: loading ? 'not-allowed' : 'pointer',
        padding: 0,
        display: 'flex',
        alignItems: 'center',
        opacity: loading ? 0.5 : 1,
      }}
    >
      {loading
        ? <Loader2 size={24} style={{ color: '#9CA3AF', animation: 'spin 1s linear infinite' }} />
        : enabled
          ? <ToggleRight size={28} style={{ color: '#035F9E' }} />
          : <ToggleLeft size={28} style={{ color: '#9CA3AF' }} />
      }
    </button>
  )
}

// ── Rule Card ─────────────────────────────────────────────────────────────────

function RuleCard({
  rule,
  onToggle,
  onEdit,
  toggling,
}: {
  rule: AutomationRule
  onToggle: (id: string) => void
  onEdit: (rule: AutomationRule) => void
  toggling: boolean
}) {
  return (
    <div style={{
      background: 'white',
      borderRadius: 10,
      border: rule.enabled ? '1px solid #DBEAFE' : '1px solid #E5E7EB',
      padding: '16px 20px',
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      transition: 'box-shadow 0.15s, border-color 0.15s',
      boxShadow: rule.enabled ? '0 1px 6px rgba(37,99,235,0.06)' : '0 1px 3px rgba(0,0,0,0.04)',
    }}>
      {/* Top row: name + toggle */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
            <Zap size={14} style={{ color: rule.enabled ? '#F97316' : '#9CA3AF', flexShrink: 0 }} />
            <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>{rule.name}</span>
            {rule.is_system && (
              <Badge label="System" color="gray" />
            )}
          </div>
          <p style={{ fontSize: 12, color: '#6B7280', margin: 0, lineHeight: 1.4 }}>
            {rule.description}
          </p>
        </div>
        <ToggleSwitch enabled={rule.enabled} onChange={() => onToggle(rule.id)} loading={toggling} />
      </div>

      {/* Badges row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {rule.trigger_badge && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 10, color: '#9CA3AF', fontWeight: 500 }}>TRIGGER</span>
            <Badge label={rule.trigger_badge} color="orange" />
          </div>
        )}
        {rule.action_badge && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: 4 }}>
            <span style={{ fontSize: 10, color: '#9CA3AF', fontWeight: 500 }}>ACTION</span>
            <Badge label={rule.action_badge} color="blue" />
          </div>
        )}
      </div>

      {/* Footer row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid #F3F4F6' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 11, color: '#9CA3AF', display: 'flex', alignItems: 'center', gap: 4 }}>
            <Clock size={11} />
            Last run: {formatRelative(rule.last_run)}
          </span>
          {rule.run_count !== undefined && rule.run_count > 0 && (
            <span style={{ fontSize: 11, color: '#9CA3AF' }}>
              {rule.run_count.toLocaleString()} runs
            </span>
          )}
        </div>
        <button
          onClick={() => onEdit(rule)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 12,
            fontWeight: 600,
            color: '#035F9E',
            background: 'transparent',
            border: '1px solid #DBEAFE',
            borderRadius: 6,
            padding: '3px 10px',
            cursor: 'pointer',
          }}
        >
          <Edit2 size={11} />
          Edit
        </button>
      </div>
    </div>
  )
}

// ── Add Custom Rule Modal ──────────────────────────────────────────────────────

function AddRuleModal({ onClose, onSave }: { onClose: () => void; onSave: (rule: AutomationRule) => void }) {
  const [form, setForm] = useState<NewRuleForm>({
    name: '',
    trigger_event: '',
    conditions: [],
    action_type: '',
    action_value: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const addCondition = () => {
    setForm(f => ({ ...f, conditions: [...f.conditions, { key: '', operator: 'equals', value: '' }] }))
  }

  const removeCondition = (i: number) => {
    setForm(f => ({ ...f, conditions: f.conditions.filter((_, idx) => idx !== i) }))
  }

  const updateCondition = (i: number, field: keyof Condition, value: string) => {
    setForm(f => ({
      ...f,
      conditions: f.conditions.map((c, idx) => idx === i ? { ...c, [field]: value } : c),
    }))
  }

  const handleSave = async () => {
    if (!form.name.trim()) { setError('Rule name is required'); return }
    if (!form.trigger_event)  { setError('Trigger event is required'); return }
    if (!form.action_type)    { setError('Action type is required'); return }

    setSaving(true)
    setError('')
    try {
      const res = await fetch('/api/automation-rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          trigger: form.trigger_event,
          action: form.action_type,
          action_value: form.action_value,
          conditions: form.conditions,
          enabled: true,
          is_system: false,
        }),
      })

      const data = res.ok ? await res.json() : null
      const newRule: AutomationRule = data || {
        id: `custom-${Date.now()}`,
        name: form.name,
        description: `${TRIGGER_OPTIONS.find(t => t.value === form.trigger_event)?.label || form.trigger_event} → ${ACTION_OPTIONS.find(a => a.value === form.action_type)?.label || form.action_type}`,
        trigger: form.trigger_event,
        action: form.action_type,
        enabled: true,
        is_system: false,
        last_run: null,
        run_count: 0,
        trigger_badge: TRIGGER_OPTIONS.find(t => t.value === form.trigger_event)?.label,
        action_badge: ACTION_OPTIONS.find(a => a.value === form.action_type)?.label,
      }
      onSave(newRule)
    } catch {
      setError('Failed to save rule. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '8px 12px',
    border: '1px solid #D1D5DB',
    borderRadius: 6,
    fontSize: 13,
    color: '#111827',
    background: 'white',
    outline: 'none',
    boxSizing: 'border-box',
  }

  const labelStyle: React.CSSProperties = {
    fontSize: 12,
    fontWeight: 600,
    color: '#374151',
    marginBottom: 4,
    display: 'block',
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 2000,
      background: 'rgba(0,0,0,0.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20,
    }}>
      <div style={{
        background: 'white',
        borderRadius: 12,
        width: '100%',
        maxWidth: 560,
        maxHeight: '90vh',
        overflow: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
      }}>
        {/* Modal header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '18px 24px',
          borderBottom: '1px solid #E5E7EB',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Zap size={18} style={{ color: '#F97316' }} />
            <span style={{ fontSize: 16, fontWeight: 700, color: '#111827' }}>Create Automation Rule</span>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#9CA3AF' }}>
            <X size={20} />
          </button>
        </div>

        {/* Modal body */}
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Rule name */}
          <div>
            <label style={labelStyle}>Rule Name *</label>
            <input
              style={inputStyle}
              placeholder="e.g. Alert when license expires"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            />
          </div>

          {/* Trigger */}
          <div>
            <label style={labelStyle}>Trigger Event *</label>
            <select
              style={inputStyle}
              value={form.trigger_event}
              onChange={e => setForm(f => ({ ...f, trigger_event: e.target.value }))}
            >
              <option value="">— Select trigger —</option>
              {TRIGGER_OPTIONS.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          {/* Conditions */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <label style={{ ...labelStyle, marginBottom: 0 }}>Conditions (optional)</label>
              <button
                onClick={addCondition}
                style={{
                  fontSize: 12, fontWeight: 600,
                  color: '#035F9E', background: 'transparent',
                  border: '1px solid #DBEAFE', borderRadius: 5,
                  padding: '2px 10px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 4,
                }}
              >
                <Plus size={12} /> Add Condition
              </button>
            </div>
            {form.conditions.length === 0 && (
              <p style={{ fontSize: 12, color: '#9CA3AF', margin: 0 }}>No conditions — rule runs for all events</p>
            )}
            {form.conditions.map((cond, i) => (
              <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center' }}>
                <input
                  style={{ ...inputStyle, flex: 2 }}
                  placeholder="Field (e.g. status)"
                  value={cond.key}
                  onChange={e => updateCondition(i, 'key', e.target.value)}
                />
                <select
                  style={{ ...inputStyle, flex: 1.5 }}
                  value={cond.operator}
                  onChange={e => updateCondition(i, 'operator', e.target.value)}
                >
                  {CONDITION_OPERATORS.map(op => (
                    <option key={op} value={op}>{op.replace(/_/g, ' ')}</option>
                  ))}
                </select>
                <input
                  style={{ ...inputStyle, flex: 2 }}
                  placeholder="Value"
                  value={cond.value}
                  onChange={e => updateCondition(i, 'value', e.target.value)}
                />
                <button
                  onClick={() => removeCondition(i)}
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#DC3545', flexShrink: 0 }}
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>

          {/* Action */}
          <div>
            <label style={labelStyle}>Action *</label>
            <select
              style={inputStyle}
              value={form.action_type}
              onChange={e => setForm(f => ({ ...f, action_type: e.target.value }))}
            >
              <option value="">— Select action —</option>
              {ACTION_OPTIONS.map(a => (
                <option key={a.value} value={a.value}>{a.label}</option>
              ))}
            </select>
          </div>

          {/* Action value (optional) */}
          {form.action_type && (
            <div>
              <label style={labelStyle}>Action Value (optional)</label>
              <input
                style={inputStyle}
                placeholder="e.g. template ID, email address, channel name"
                value={form.action_value}
                onChange={e => setForm(f => ({ ...f, action_value: e.target.value }))}
              />
            </div>
          )}

          {error && (
            <div style={{
              padding: '10px 14px',
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: 6,
              fontSize: 13,
              color: '#DC3545',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}>
              <AlertTriangle size={14} />
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '14px 24px',
          borderTop: '1px solid #E5E7EB',
          display: 'flex',
          justifyContent: 'flex-end',
          gap: 10,
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '8px 20px',
              fontSize: 13, fontWeight: 600,
              border: '1px solid #D1D5DB',
              borderRadius: 7, background: 'white',
              color: '#374151', cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              padding: '8px 20px',
              fontSize: 13, fontWeight: 600,
              border: 'none', borderRadius: 7,
              background: saving ? '#93C5FD' : '#035F9E',
              color: 'white', cursor: saving ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            {saving ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Check size={14} />}
            {saving ? 'Saving…' : 'Create Rule'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function AutomationRulesClient() {
  const [rules, setRules] = useState<AutomationRule[]>(SYSTEM_RULES)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingRule, setEditingRule] = useState<AutomationRule | null>(null)
  const [filter, setFilter] = useState<'all' | 'enabled' | 'disabled'>('all')
  const [search, setSearch] = useState('')

  // Fetch server-side rules and merge with presets
  useEffect(() => {
    ;(async () => {
      try {
        const res = await fetch('/api/automation-rules')
        if (res.ok) {
          const data = await res.json()
          const serverRules: AutomationRule[] = Array.isArray(data) ? data : (data.items || [])
          // Only merge non-system rules from server (system ones use local presets for display)
          const customServerRules = serverRules.filter((r: AutomationRule) => !r.is_system)
          if (customServerRules.length > 0) {
            setRules(prev => {
              const ids = new Set(prev.map(r => r.id))
              return [...prev, ...customServerRules.filter((r: AutomationRule) => !ids.has(r.id))]
            })
          }
        }
      } catch { /* silent */ }
    })()
  }, [])

  const handleToggle = useCallback(async (id: string) => {
    const rule = rules.find(r => r.id === id)
    if (!rule) return
    setTogglingId(id)
    try {
      await fetch(`/api/automation-rules/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !rule.enabled }),
      })
      setRules(prev => prev.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r))
    } catch { /* silent — optimistic toggle failed */ } finally {
      setTogglingId(null)
    }
  }, [rules])

  const handleRuleSaved = (rule: AutomationRule) => {
    setRules(prev => [...prev, rule])
    setShowAddModal(false)
  }

  const filteredRules = rules.filter(r => {
    const matchesFilter = filter === 'all' || (filter === 'enabled' ? r.enabled : !r.enabled)
    const matchesSearch = !search || r.name.toLowerCase().includes(search.toLowerCase()) || r.description.toLowerCase().includes(search.toLowerCase())
    return matchesFilter && matchesSearch
  })

  const systemRules  = filteredRules.filter(r => r.is_system)
  const customRules  = filteredRules.filter(r => !r.is_system)
  const enabledCount = rules.filter(r => r.enabled).length

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1000, margin: '0 auto' }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <Zap size={22} style={{ color: '#F97316' }} />
            <h1 style={{ fontSize: 24, fontWeight: 800, color: '#1B3A5C', margin: 0 }}>
              Automation Rules
            </h1>
          </div>
          <p style={{ fontSize: 14, color: '#6B7280', margin: 0 }}>
            Configure automated triggers and actions to streamline compliance workflows
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 18px',
            background: '#035F9E',
            color: 'white',
            border: 'none',
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          <Plus size={16} />
          Add Custom Rule
        </button>
      </div>

      {/* Stats bar */}
      <div style={{
        display: 'flex',
        gap: 16,
        marginBottom: 20,
        flexWrap: 'wrap',
      }}>
        {[
          { label: 'Total Rules', value: rules.length, color: '#035F9E' },
          { label: 'Active',      value: enabledCount, color: '#16A34A' },
          { label: 'Inactive',    value: rules.length - enabledCount, color: '#6B7280' },
          { label: 'Custom',      value: customRules.length, color: '#F97316' },
        ].map(stat => (
          <div key={stat.label} style={{
            flex: '1 1 140px',
            background: 'white',
            border: '1px solid #E5E7EB',
            borderRadius: 8,
            padding: '12px 16px',
          }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: stat.color }}>{stat.value}</div>
            <div style={{ fontSize: 12, color: '#6B7280', fontWeight: 500 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Search + filter bar */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <input
          style={{
            flex: '1 1 200px',
            padding: '8px 12px',
            border: '1px solid #D1D5DB',
            borderRadius: 7,
            fontSize: 13,
            color: '#111827',
            outline: 'none',
          }}
          placeholder="Search rules…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        {(['all', 'enabled', 'disabled'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: '8px 16px',
              fontSize: 13,
              fontWeight: 600,
              borderRadius: 7,
              border: '1px solid',
              borderColor: filter === f ? '#035F9E' : '#D1D5DB',
              background: filter === f ? '#EFF6FF' : 'white',
              color: filter === f ? '#035F9E' : '#6B7280',
              cursor: 'pointer',
              textTransform: 'capitalize',
            }}
          >
            {f}
          </button>
        ))}
      </div>

      {/* System rules section */}
      {systemRules.length > 0 && (
        <section style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: 13, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
            System Rules ({systemRules.length})
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(420px, 1fr))', gap: 14 }}>
            {systemRules.map(rule => (
              <RuleCard
                key={rule.id}
                rule={rule}
                onToggle={handleToggle}
                onEdit={setEditingRule}
                toggling={togglingId === rule.id}
              />
            ))}
          </div>
        </section>
      )}

      {/* Custom rules section */}
      {customRules.length > 0 && (
        <section style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: 13, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
            Custom Rules ({customRules.length})
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(420px, 1fr))', gap: 14 }}>
            {customRules.map(rule => (
              <RuleCard
                key={rule.id}
                rule={rule}
                onToggle={handleToggle}
                onEdit={setEditingRule}
                toggling={togglingId === rule.id}
              />
            ))}
          </div>
        </section>
      )}

      {filteredRules.length === 0 && (
        <div style={{ padding: '60px 0', textAlign: 'center', color: '#9CA3AF' }}>
          <Zap size={36} style={{ margin: '0 auto 12px', opacity: 0.3, display: 'block' }} />
          <p style={{ fontSize: 15, fontWeight: 600, margin: '0 0 4px' }}>No rules found</p>
          <p style={{ fontSize: 13, margin: 0 }}>Try adjusting your search or filter</p>
        </div>
      )}

      {/* Modals */}
      {showAddModal && (
        <AddRuleModal onClose={() => setShowAddModal(false)} onSave={handleRuleSaved} />
      )}
      {editingRule && (
        <AddRuleModal
          onClose={() => setEditingRule(null)}
          onSave={updated => {
            setRules(prev => prev.map(r => r.id === updated.id ? updated : r))
            setEditingRule(null)
          }}
        />
      )}
    </div>
  )
}
