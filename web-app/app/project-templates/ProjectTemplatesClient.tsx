'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Lock, Plus, Eye, CheckCircle, X, ChevronDown, ChevronRight, Clock, Users, CheckSquare, FileText } from 'lucide-react'

// ─── Design Tokens ────────────────────────────────────────────────────────────
const NAVY   = '#1B3A5C'
const BLUE   = '#035F9E'
const TEAL   = '#2E75B6'
const GREEN  = '#16A34A'
const ORANGE = '#F97316'
const RED    = '#DC3545'

// ─── Types ────────────────────────────────────────────────────────────────────
interface TemplateTask {
  id: string
  title: string
  sortOrder: number
  dayOffset: number
  estimatedHours?: number | null
  waitingOn?: string | null
  clientVisible: boolean
  description?: string | null
}

interface ProjectTemplate {
  id: string
  name: string
  category: string
  description?: string | null
  estimatedDays: number
  taskCount: number
  isSystem: boolean
  tasks?: TemplateTask[]
}

interface Client {
  id: string
  name: string
}

// ─── Category helpers ─────────────────────────────────────────────────────────
function categoryColor(category: string): string {
  switch (category.toUpperCase()) {
    case 'LICENSING':  return BLUE
    case 'AUDIT':      return TEAL
    case 'FILINGS':    return ORANGE
    case 'COMPLIANCE': return NAVY
    case 'TRAINING':   return GREEN
    case 'HR':         return '#8B5CF6'
    default:           return '#6B7280'
  }
}

function CategoryBadge({ category }: { category: string }) {
  const bg = categoryColor(category)
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 10px',
      borderRadius: 9999,
      fontSize: 11,
      fontWeight: 600,
      letterSpacing: '0.04em',
      color: '#fff',
      background: bg,
      textTransform: 'uppercase',
    }}>
      {category}
    </span>
  )
}

// ─── Preview Modal ─────────────────────────────────────────────────────────────
function PreviewModal({ template, onClose }: { template: ProjectTemplate; onClose: () => void }) {
  const [tasks, setTasks] = useState<TemplateTask[]>(template.tasks || [])
  const [loading, setLoading] = useState(!template.tasks)

  useEffect(() => {
    if (!template.tasks) {
      fetch(`/api/project-templates/${template.id}`)
        .then(r => r.json())
        .then(d => setTasks(d.tasks || []))
        .catch(() => {})
        .finally(() => setLoading(false))
    }
  }, [template.id, template.tasks])

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div style={{
        background: '#fff', borderRadius: 12, width: '100%', maxWidth: 640,
        maxHeight: '85vh', display: 'flex', flexDirection: 'column',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
      }}>
        {/* Header */}
        <div style={{ padding: '24px 28px 16px', borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div>
            <div style={{ marginBottom: 8 }}><CategoryBadge category={template.category} /></div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: NAVY }}>{template.name}</h2>
            <div style={{ display: 'flex', gap: 16, marginTop: 6 }}>
              <span style={{ fontSize: 13, color: '#6B7280', display: 'flex', alignItems: 'center', gap: 4 }}><CheckSquare size={12} color="#6B7280" />{template.taskCount} tasks</span>
              <span style={{ fontSize: 13, color: '#6B7280' }}>~{template.estimatedDays} days</span>
            </div>
            {template.description && (
              <p style={{ margin: '8px 0 0', fontSize: 13, color: '#374151' }}>{template.description}</p>
            )}
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', padding: 4 }}>
            <X size={20} />
          </button>
        </div>

        {/* Task list */}
        <div style={{ overflowY: 'auto', flex: 1, padding: '16px 28px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 32, color: '#9CA3AF' }}>Loading tasks…</div>
          ) : tasks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 32, color: '#9CA3AF' }}>No tasks defined.</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #E5E7EB' }}>
                  <th style={{ padding: '6px 8px', textAlign: 'left', color: '#6B7280', fontWeight: 600 }}>#</th>
                  <th style={{ padding: '6px 8px', textAlign: 'left', color: '#6B7280', fontWeight: 600 }}>Task</th>
                  <th style={{ padding: '6px 8px', textAlign: 'left', color: '#6B7280', fontWeight: 600 }}>Offset</th>
                  <th style={{ padding: '6px 8px', textAlign: 'left', color: '#6B7280', fontWeight: 600 }}>Est. Hrs</th>
                  <th style={{ padding: '6px 8px', textAlign: 'left', color: '#6B7280', fontWeight: 600 }}>Waiting</th>
                  <th style={{ padding: '6px 8px', textAlign: 'center', color: '#6B7280', fontWeight: 600 }}>Client</th>
                </tr>
              </thead>
              <tbody>
                {tasks.sort((a, b) => a.sortOrder - b.sortOrder).map((task) => (
                  <tr key={task.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '8px', color: '#9CA3AF', fontWeight: 600 }}>{task.sortOrder}</td>
                    <td style={{ padding: '8px', color: '#111827', fontWeight: 500 }}>{task.title}</td>
                    <td style={{ padding: '8px', color: BLUE, whiteSpace: 'nowrap' }}>
                      {task.dayOffset > 0 ? `+${task.dayOffset} days` : task.dayOffset === 0 ? 'Day 0' : `${task.dayOffset} days`}
                    </td>
                    <td style={{ padding: '8px', color: '#374151' }}>{task.estimatedHours ?? '—'}</td>
                    <td style={{ padding: '8px' }}>
                      {task.waitingOn ? (
                        <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 9999, background: '#FEF3C7', color: '#92400E', fontWeight: 500 }}>
                          {task.waitingOn}
                        </span>
                      ) : '—'}
                    </td>
                    <td style={{ padding: '8px', textAlign: 'center' }}>
                      {task.clientVisible ? (
                        <span title="Client visible" style={{ color: GREEN }}>👁</span>
                      ) : (
                        <span style={{ color: '#D1D5DB' }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div style={{ padding: '16px 28px', borderTop: '1px solid #E5E7EB', textAlign: 'right' }}>
          <button onClick={onClose} style={{
            padding: '8px 20px', borderRadius: 8, border: `1px solid #D1D5DB`,
            background: '#F9FAFB', color: '#374151', fontWeight: 500, cursor: 'pointer'
          }}>Close</button>
        </div>
      </div>
    </div>
  )
}

// ─── Apply Template Modal ─────────────────────────────────────────────────────
function ApplyModal({
  template,
  onClose,
}: {
  template: ProjectTemplate
  onClose: () => void
}) {
  const router = useRouter()
  const [clients, setClients] = useState<Client[]>([])
  const [selectedClientId, setSelectedClientId] = useState('')
  const [selectedClientName, setSelectedClientName] = useState('')
  const [projectName, setProjectName] = useState(template.name)
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0])
  const [tasks, setTasks] = useState<TemplateTask[]>(template.tasks || [])
  const [tasksOpen, setTasksOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/clients?per_page=200')
      .then(r => r.json())
      .then(d => setClients(Array.isArray(d) ? d : (d.clients || d.data || [])))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!template.tasks) {
      fetch(`/api/project-templates/${template.id}`)
        .then(r => r.json())
        .then(d => setTasks(d.tasks || []))
        .catch(() => {})
    }
  }, [template.id, template.tasks])

  // Auto-update project name when client changes
  useEffect(() => {
    if (selectedClientName) {
      setProjectName(`${template.name} — ${selectedClientName}`)
    } else {
      setProjectName(template.name)
    }
  }, [selectedClientName, template.name])

  const handleClientChange = (clientId: string) => {
    const client = clients.find(c => c.id === clientId)
    setSelectedClientId(clientId)
    setSelectedClientName(client?.name || '')
  }

  const handleSubmit = async () => {
    if (!selectedClientId) { setError('Please select a client.'); return }
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch(`/api/project-templates/${template.id}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: selectedClientId, projectName, startDate }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to create project')
      }
      const data = await res.json()
      const newId = data.id || data.projectId || data.project?.id
      if (newId) {
        router.push(`/projects/${newId}`)
      } else {
        router.push('/projects')
      }
    } catch (err: any) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div style={{
        background: '#fff', borderRadius: 12, width: '100%', maxWidth: 560,
        maxHeight: '90vh', display: 'flex', flexDirection: 'column',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
      }}>
        {/* Header */}
        <div style={{ padding: '24px 28px 16px', borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: NAVY }}>Apply Template</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6B7280' }}>{template.name}</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', padding: 4 }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ overflowY: 'auto', flex: 1, padding: '20px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && (
            <div style={{ padding: '10px 14px', borderRadius: 8, background: '#FEE2E2', color: RED, fontSize: 13 }}>
              {error}
            </div>
          )}

          {/* Client */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
              Client <span style={{ color: RED }}>*</span>
            </label>
            <select
              value={selectedClientId}
              onChange={e => handleClientChange(e.target.value)}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: 8,
                border: '1px solid #D1D5DB', fontSize: 14, color: '#111827', background: '#fff'
              }}
            >
              <option value="">Select a client…</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          {/* Project Name */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
              Project Name
            </label>
            <input
              type="text"
              value={projectName}
              onChange={e => setProjectName(e.target.value)}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: 8, boxSizing: 'border-box',
                border: '1px solid #D1D5DB', fontSize: 14, color: '#111827'
              }}
            />
          </div>

          {/* Start Date */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              style={{
                padding: '10px 12px', borderRadius: 8,
                border: '1px solid #D1D5DB', fontSize: 14, color: '#111827'
              }}
            />
          </div>

          {/* Task Preview Accordion */}
          <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
            <button
              onClick={() => setTasksOpen(o => !o)}
              style={{
                width: '100%', padding: '12px 16px', background: '#F9FAFB',
                border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center',
                justifyContent: 'space-between', fontSize: 13, fontWeight: 600, color: '#374151'
              }}
            >
              <span>Tasks that will be created ({tasks.length})</span>
              {tasksOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            {tasksOpen && (
              <div style={{ maxHeight: 240, overflowY: 'auto' }}>
                {tasks.sort((a, b) => a.sortOrder - b.sortOrder).map((task, i) => (
                  <div key={task.id} style={{
                    padding: '8px 16px', borderTop: '1px solid #F3F4F6',
                    display: 'flex', alignItems: 'center', gap: 10, fontSize: 13
                  }}>
                    <span style={{ color: '#9CA3AF', minWidth: 20, fontWeight: 600 }}>{task.sortOrder}</span>
                    <span style={{ flex: 1, color: '#111827' }}>{task.title}</span>
                    <span style={{ color: BLUE, whiteSpace: 'nowrap', fontSize: 12 }}>
                      {task.dayOffset > 0 ? `+${task.dayOffset}d` : `Day ${task.dayOffset}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: '16px 28px', borderTop: '1px solid #E5E7EB',
          display: 'flex', justifyContent: 'flex-end', gap: 10
        }}>
          <button
            onClick={onClose}
            disabled={submitting}
            style={{
              padding: '9px 20px', borderRadius: 8, border: '1px solid #D1D5DB',
              background: '#F9FAFB', color: '#374151', fontWeight: 500, cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting || !selectedClientId}
            style={{
              padding: '9px 20px', borderRadius: 8, border: 'none',
              background: submitting || !selectedClientId ? '#9CA3AF' : NAVY,
              color: '#fff', fontWeight: 600, cursor: submitting || !selectedClientId ? 'not-allowed' : 'pointer'
            }}
          >
            {submitting ? 'Creating…' : 'Create Project'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Template Card ────────────────────────────────────────────────────────────
function TemplateCard({
  template,
  onApply,
  onPreview,
}: {
  template: ProjectTemplate
  onApply: (t: ProjectTemplate) => void
  onPreview: (t: ProjectTemplate) => void
}) {
  return (
    <div style={{
      background: '#fff', borderRadius: 12, border: '1px solid #E5E7EB',
      padding: '20px', display: 'flex', flexDirection: 'column', gap: 12,
      boxShadow: '0 1px 3px rgba(0,0,0,0.05)', position: 'relative',
      transition: 'box-shadow 0.15s'
    }}
      onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)')}
      onMouseLeave={e => (e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05)')}
    >
      {/* System lock badge */}
      {template.isSystem && (
        <div style={{ position: 'absolute', top: 14, right: 14, color: '#9CA3AF' }} title="System template — view only">
          <Lock size={15} />
        </div>
      )}

      <div>
        <CategoryBadge category={template.category} />
      </div>

      <div>
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: NAVY, paddingRight: template.isSystem ? 24 : 0 }}>
          {template.name}
        </h3>
        {template.description && (
          <p style={{ margin: '4px 0 0', fontSize: 12, color: '#6B7280', lineHeight: 1.4 }}>{template.description}</p>
        )}
      </div>

      <div style={{ display: 'flex', gap: 14, fontSize: 12, color: '#6B7280' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <CheckCircle size={12} color={GREEN} /> {template.taskCount} tasks
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Clock size={12} color={BLUE} /> ~{template.estimatedDays} days
        </span>
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
        <button
          onClick={() => onApply(template)}
          style={{
            flex: 1, padding: '8px 0', borderRadius: 8, border: 'none',
            background: BLUE, color: '#fff', fontWeight: 600, fontSize: 13, cursor: 'pointer'
          }}
        >
          Apply to Client
        </button>
        <button
          onClick={() => onPreview(template)}
          style={{
            flex: 1, padding: '8px 0', borderRadius: 8,
            border: `1px solid ${NAVY}`, background: '#fff',
            color: NAVY, fontWeight: 600, fontSize: 13, cursor: 'pointer'
          }}
        >
          Preview
        </button>
      </div>
    </div>
  )
}

// ─── New Template Modal ───────────────────────────────────────────────────────
function NewTemplateModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('LICENSING')
  const [description, setDescription] = useState('')
  const [estimatedDays, setEstimatedDays] = useState(30)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const CATEGORIES = ['LICENSING', 'AUDIT', 'FILINGS', 'COMPLIANCE', 'TRAINING', 'HR', 'OTHER']

  const handleSubmit = async () => {
    if (!name.trim()) { setError('Name is required.'); return }
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch('/api/project-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, category, description, estimatedDays, isSystem: false }),
      })
      if (!res.ok) {
        const d = await res.json()
        throw new Error(d.error || 'Failed to create template')
      }
      onCreated()
      onClose()
    } catch (err: any) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 480, padding: '28px', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: NAVY }}>New Template</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280' }}><X size={20} /></button>
        </div>

        {error && <div style={{ padding: '10px 14px', borderRadius: 8, background: '#FEE2E2', color: RED, fontSize: 13, marginBottom: 16 }}>{error}</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Name *</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. State Licensing Application"
              style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #D1D5DB', fontSize: 14, boxSizing: 'border-box' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Category</label>
            <select value={category} onChange={e => setCategory(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #D1D5DB', fontSize: 14 }}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3}
              style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #D1D5DB', fontSize: 14, resize: 'vertical', boxSizing: 'border-box' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Estimated Days</label>
            <input type="number" value={estimatedDays} onChange={e => setEstimatedDays(Number(e.target.value))} min={1}
              style={{ width: 120, padding: '10px 12px', borderRadius: 8, border: '1px solid #D1D5DB', fontSize: 14 }} />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
          <button onClick={onClose} disabled={submitting}
            style={{ padding: '9px 20px', borderRadius: 8, border: '1px solid #D1D5DB', background: '#F9FAFB', color: '#374151', fontWeight: 500, cursor: 'pointer' }}>
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={submitting}
            style={{ padding: '9px 20px', borderRadius: 8, border: 'none', background: submitting ? '#9CA3AF' : NAVY, color: '#fff', fontWeight: 600, cursor: submitting ? 'not-allowed' : 'pointer' }}>
            {submitting ? 'Creating…' : 'Create Template'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ProjectTemplatesClient() {
  const [templates, setTemplates] = useState<ProjectTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [previewTemplate, setPreviewTemplate] = useState<ProjectTemplate | null>(null)
  const [applyTemplate, setApplyTemplate] = useState<ProjectTemplate | null>(null)
  const [showNewModal, setShowNewModal] = useState(false)

  const CATEGORIES = ['ALL', 'LICENSING', 'AUDIT', 'FILINGS', 'COMPLIANCE', 'TRAINING', 'HR', 'OTHER']

  const loadTemplates = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/project-templates')
      if (res.ok) {
        const data = await res.json()
        setTemplates(Array.isArray(data) ? data : (data.templates || data.data || []))
      }
    } catch (e) {
      console.error('Failed to load templates', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadTemplates() }, [loadTemplates])

  const filtered = templates.filter(t => {
    const matchSearch = !search || t.name.toLowerCase().includes(search.toLowerCase())
    const matchCat = categoryFilter === 'ALL' || t.category.toUpperCase() === categoryFilter
    return matchSearch && matchCat
  })

  const systemTemplates = filtered.filter(t => t.isSystem)
  const customTemplates = filtered.filter(t => !t.isSystem)

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', background: '#F9FAFB' }}>
      {/* Page Header */}
      <div style={{ background: '#fff', padding: '24px 32px 20px', borderBottom: '1px solid #E5E7EB' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: NAVY }}>Project Templates</h1>
            <p style={{ margin: '4px 0 0', fontSize: 14, color: '#6B7280' }}>
              Reusable project blueprints with pre-built task sequences
            </p>
          </div>
          <button
            onClick={() => setShowNewModal(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '10px 20px', borderRadius: 8, border: 'none',
              background: NAVY, color: '#fff', fontWeight: 600, fontSize: 14, cursor: 'pointer'
            }}
          >
            <Plus size={16} /> New Template
          </button>
        </div>

        {/* Filter bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <input
            type="text"
            placeholder="Search templates…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              padding: '8px 14px', borderRadius: 8, border: '1px solid #D1D5DB',
              fontSize: 14, width: 260, color: '#111827'
            }}
          />
          <div style={{ display: 'flex', gap: 6 }}>
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                style={{
                  padding: '6px 14px', borderRadius: 9999, fontSize: 12, fontWeight: 600,
                  border: categoryFilter === cat ? 'none' : '1px solid #E5E7EB',
                  background: categoryFilter === cat ? BLUE : '#fff',
                  color: categoryFilter === cat ? '#fff' : '#6B7280',
                  cursor: 'pointer', transition: 'all 0.15s'
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '28px 32px', flex: 1 }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 64, color: '#9CA3AF' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
            Loading templates…
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 64, color: '#9CA3AF' }}>
            <FileText size={40} color="#9CA3AF" style={{ marginBottom: 12 }} />
            <div style={{ fontSize: 16, fontWeight: 600, color: '#374151' }}>No templates found</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>Try adjusting your search or filters</div>
          </div>
        ) : (
          <>
            {systemTemplates.length > 0 && (
              <section style={{ marginBottom: 36 }}>
                <h2 style={{ margin: '0 0 16px', fontSize: 14, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Lock size={13} /> System Templates
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                  {systemTemplates.map(t => (
                    <TemplateCard key={t.id} template={t} onApply={setApplyTemplate} onPreview={setPreviewTemplate} />
                  ))}
                </div>
              </section>
            )}

            {customTemplates.length > 0 && (
              <section>
                <h2 style={{ margin: '0 0 16px', fontSize: 14, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Custom Templates
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                  {customTemplates.map(t => (
                    <TemplateCard key={t.id} template={t} onApply={setApplyTemplate} onPreview={setPreviewTemplate} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {/* Modals */}
      {previewTemplate && (
        <PreviewModal template={previewTemplate} onClose={() => setPreviewTemplate(null)} />
      )}
      {applyTemplate && (
        <ApplyModal template={applyTemplate} onClose={() => setApplyTemplate(null)} />
      )}
      {showNewModal && (
        <NewTemplateModal onClose={() => setShowNewModal(false)} onCreated={loadTemplates} />
      )}
    </div>
  )
}
