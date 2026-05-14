'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { X, ChevronDown, ChevronUp, Zap } from 'lucide-react'

// ─── EASE design tokens ───────────────────────────────────────────────────────
const T = {
  navy:   '#1B3A5C',
  blue:   '#035F9E',
  teal:   '#2E75B6',
  green:  '#16A34A',
  orange: '#F97316',
  red:    '#DC3545',
  border: '#E5E7EB',
  gray:   '#6B7280',
  white:  '#FFFFFF',
}

type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

interface Client {
  id: string
  name: string
  slug?: string
}

interface QuickTaskModalProps {
  isOpen: boolean
  onClose: () => void
  onCreated?: (task: any) => void
}

export function QuickTaskModal({ isOpen, onClose, onCreated }: QuickTaskModalProps) {
  // Form fields
  const [title, setTitle]         = useState('')
  const [clientId, setClientId]   = useState('')
  const [assignee, setAssignee]   = useState('')
  const [dueDate, setDueDate]     = useState('')
  const [priority, setPriority]   = useState<Priority>('MEDIUM')
  const [notes, setNotes]         = useState('')
  const [notesOpen, setNotesOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]         = useState<string | null>(null)
  const [success, setSuccess]     = useState(false)

  // Client search
  const [clients, setClients]           = useState<Client[]>([])
  const [clientSearch, setClientSearch] = useState('')
  const [clientDropOpen, setClientDropOpen] = useState(false)
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)
  const [clientsLoading, setClientsLoading] = useState(false)

  const titleRef = useRef<HTMLInputElement>(null)
  const modalRef = useRef<HTMLDivElement>(null)

  // Focus title input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => titleRef.current?.focus(), 50)
      setError(null)
      setSuccess(false)
    }
  }, [isOpen])

  // Reset on close
  useEffect(() => {
    if (!isOpen) {
      setTitle('')
      setClientId('')
      setClientSearch('')
      setSelectedClient(null)
      setAssignee('')
      setDueDate('')
      setPriority('MEDIUM')
      setNotes('')
      setNotesOpen(false)
      setError(null)
      setSuccess(false)
      setClientDropOpen(false)
    }
  }, [isOpen])

  // Escape to close
  useEffect(() => {
    if (!isOpen) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  // Fetch clients for dropdown
  useEffect(() => {
    if (!isOpen) return
    setClientsLoading(true)
    fetch('/api/clients?per_page=200')
      .then(r => r.json())
      .then(data => {
        const items = Array.isArray(data) ? data : data.items || data.clients || []
        setClients(items)
      })
      .catch(() => setClients([]))
      .finally(() => setClientsLoading(false))
  }, [isOpen])

  // Filtered clients
  const filteredClients = clients.filter(c =>
    !clientSearch || c.name?.toLowerCase().includes(clientSearch.toLowerCase())
  ).slice(0, 30)

  // Handle form submit
  const handleSubmit = useCallback(async () => {
    if (!title.trim()) {
      setError('Task name is required.')
      titleRef.current?.focus()
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const payload: Record<string, any> = {
        title: title.trim(),
        priority,
      }
      if (clientId)   payload.clientId  = clientId
      if (assignee)   payload.assignee  = assignee
      if (dueDate)    payload.dueDate   = dueDate
      if (notes)      payload.notes     = notes

      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || body.detail || `HTTP ${res.status}`)
      }
      const created = await res.json()
      setSuccess(true)
      onCreated?.(created)
      setTimeout(() => onClose(), 600)
    } catch (e: any) {
      setError(e.message || 'Failed to create task.')
    } finally {
      setSubmitting(false)
    }
  }, [title, clientId, assignee, dueDate, priority, notes, onClose, onCreated])

  // Enter key submits if title is filled
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && title.trim()) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const priorityOptions: { value: Priority; color: string; bg: string }[] = [
    { value: 'LOW',      color: '#374151', bg: '#F3F4F6' },
    { value: 'MEDIUM',   color: '#854D0E', bg: '#FEF9C3' },
    { value: 'HIGH',     color: '#B91C1C', bg: '#FEE2E2' },
    { value: 'CRITICAL', color: T.white,  bg: T.red },
  ]

  if (!isOpen) return null

  return (
    <>
      {/* Overlay */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.4)',
          zIndex: 9998,
          backdropFilter: 'blur(2px)',
        }}
      />

      {/* Modal */}
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label="Quick Task Capture"
        style={{
          position: 'fixed',
          top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 9999,
          width: '100%', maxWidth: 560,
          background: T.white,
          borderRadius: 12,
          boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          display: 'flex', flexDirection: 'column',
          animation: 'qtmFadeIn 0.15s ease',
          margin: '0 16px',
        }}
        onKeyDown={handleKeyDown}
      >
        {/* Header */}
        <div style={{
          padding: '16px 20px 12px',
          borderBottom: `1px solid ${T.border}`,
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <div style={{
            width: 28, height: 28, borderRadius: 6,
            background: T.blue, color: T.white,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Zap size={14} />
          </div>
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: T.navy, flex: 1 }}>
            Quick Capture
          </h2>
          {/* Cmd+K badge */}
          <span style={{
            fontSize: 10, fontWeight: 700, color: T.gray,
            background: '#F3F4F6', border: `1px solid ${T.border}`,
            padding: '2px 6px', borderRadius: 4, letterSpacing: '0.03em',
          }}>
            ⌘K
          </span>
          <button
            onClick={onClose}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: T.gray, padding: 4, borderRadius: 4,
              display: 'flex', alignItems: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Task name */}
          <div>
            <input
              ref={titleRef}
              type="text"
              placeholder="Task name…"
              value={title}
              onChange={e => { setTitle(e.target.value); setError(null) }}
              style={{
                width: '100%', padding: '10px 12px',
                fontSize: 16, fontWeight: 500, color: T.navy,
                border: `1.5px solid ${error ? T.red : T.border}`,
                borderRadius: 8, outline: 'none',
                background: T.white, boxSizing: 'border-box',
                transition: 'border-color 0.1s',
              }}
              onFocus={e => (e.currentTarget.style.borderColor = T.blue)}
              onBlur={e => (e.currentTarget.style.borderColor = error ? T.red : T.border)}
            />
            {error && (
              <div style={{ fontSize: 12, color: T.red, marginTop: 4 }}>{error}</div>
            )}
          </div>

          {/* Row: Client + Assignee */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {/* Client dropdown */}
            <div style={{ position: 'relative' }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: T.gray, display: 'block', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Client
              </label>
              <div
                onClick={() => setClientDropOpen(o => !o)}
                style={{
                  display: 'flex', alignItems: 'center',
                  padding: '7px 10px',
                  border: `1px solid ${T.border}`, borderRadius: 6,
                  cursor: 'pointer', background: '#F9FAFB',
                  fontSize: 13, color: selectedClient ? T.navy : '#9CA3AF',
                  userSelect: 'none',
                }}
              >
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {selectedClient ? selectedClient.name : 'Select client…'}
                </span>
                <ChevronDown size={13} style={{ color: T.gray, flexShrink: 0 }} />
              </div>

              {clientDropOpen && (
                <div style={{
                  position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4,
                  background: T.white, border: `1px solid ${T.border}`,
                  borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
                  zIndex: 10100, maxHeight: 220, display: 'flex', flexDirection: 'column',
                }}>
                  <div style={{ padding: '8px 8px 4px' }}>
                    <input
                      type="text"
                      placeholder="Search…"
                      value={clientSearch}
                      onChange={e => setClientSearch(e.target.value)}
                      onClick={e => e.stopPropagation()}
                      autoFocus
                      style={{
                        width: '100%', padding: '5px 8px',
                        border: `1px solid ${T.border}`, borderRadius: 6,
                        fontSize: 12, outline: 'none', boxSizing: 'border-box',
                      }}
                    />
                  </div>
                  <div style={{ overflowY: 'auto', maxHeight: 160 }}>
                    <div
                      onClick={() => { setSelectedClient(null); setClientId(''); setClientDropOpen(false); setClientSearch('') }}
                      style={{ padding: '7px 12px', fontSize: 13, color: T.gray, cursor: 'pointer' }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#F3F4F6')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      None
                    </div>
                    {clientsLoading ? (
                      <div style={{ padding: '8px 12px', fontSize: 12, color: T.gray }}>Loading…</div>
                    ) : filteredClients.map(c => (
                      <div
                        key={c.id}
                        onClick={() => { setSelectedClient(c); setClientId(c.id); setClientDropOpen(false); setClientSearch('') }}
                        style={{ padding: '7px 12px', fontSize: 13, color: T.navy, cursor: 'pointer' }}
                        onMouseEnter={e => (e.currentTarget.style.background = '#F3F4F6')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                      >
                        {c.name}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Assignee */}
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: T.gray, display: 'block', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Assignee
              </label>
              <input
                type="text"
                placeholder="Name or email…"
                value={assignee}
                onChange={e => setAssignee(e.target.value)}
                style={{
                  width: '100%', padding: '7px 10px',
                  border: `1px solid ${T.border}`, borderRadius: 6,
                  fontSize: 13, color: T.navy, background: '#F9FAFB',
                  outline: 'none', boxSizing: 'border-box',
                }}
                onFocus={e => (e.currentTarget.style.borderColor = T.blue)}
                onBlur={e => (e.currentTarget.style.borderColor = T.border)}
              />
            </div>
          </div>

          {/* Row: Due Date + Priority */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {/* Due date */}
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: T.gray, display: 'block', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                style={{
                  width: '100%', padding: '7px 10px',
                  border: `1px solid ${T.border}`, borderRadius: 6,
                  fontSize: 13, color: T.navy, background: '#F9FAFB',
                  outline: 'none', boxSizing: 'border-box',
                }}
                onFocus={e => (e.currentTarget.style.borderColor = T.blue)}
                onBlur={e => (e.currentTarget.style.borderColor = T.border)}
              />
            </div>

            {/* Priority */}
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: T.gray, display: 'block', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Priority
              </label>
              <div style={{ display: 'flex', gap: 4 }}>
                {priorityOptions.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setPriority(opt.value)}
                    style={{
                      flex: 1, padding: '5px 0',
                      border: `1.5px solid ${priority === opt.value ? opt.bg : T.border}`,
                      borderRadius: 5, cursor: 'pointer',
                      background: priority === opt.value ? opt.bg : T.white,
                      color: priority === opt.value ? opt.color : T.gray,
                      fontSize: 10, fontWeight: 700,
                      letterSpacing: '0.02em',
                      transition: 'all 0.1s',
                    }}
                  >
                    {/* Full words instead of abbreviations. The previous
                        `opt.value.slice(0, 3)` produced "LOW / MED / HIG /
                        CRIT" — inconsistent and looked like text overflow
                        rather than intentional shortening (F-034). */}
                    {opt.value === 'CRITICAL' ? '🔴 Critical' :
                      opt.value.charAt(0) + opt.value.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Notes (collapsible) */}
          <div>
            <button
              onClick={() => setNotesOpen(o => !o)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 5,
                fontSize: 11, fontWeight: 600, color: T.gray,
                textTransform: 'uppercase', letterSpacing: '0.05em',
                padding: 0, marginBottom: notesOpen ? 6 : 0,
              }}
            >
              {notesOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              Notes
            </button>
            {notesOpen && (
              <textarea
                placeholder="Add notes…"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={3}
                style={{
                  width: '100%', padding: '8px 10px',
                  border: `1px solid ${T.border}`, borderRadius: 6,
                  fontSize: 13, color: T.navy, background: '#F9FAFB',
                  outline: 'none', resize: 'vertical', boxSizing: 'border-box',
                  fontFamily: 'inherit',
                }}
                onFocus={e => (e.currentTarget.style.borderColor = T.blue)}
                onBlur={e => (e.currentTarget.style.borderColor = T.border)}
              />
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: '12px 20px',
          borderTop: `1px solid ${T.border}`,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: 10,
        }}>
          <span style={{ fontSize: 11, color: '#9CA3AF' }}>
            Press <kbd style={{ background: '#F3F4F6', border: `1px solid ${T.border}`, borderRadius: 3, padding: '1px 5px', fontSize: 11 }}>↵</kbd> to save
            <span style={{ margin: '0 4px' }}>·</span>
            <kbd style={{ background: '#F3F4F6', border: `1px solid ${T.border}`, borderRadius: 3, padding: '1px 5px', fontSize: 11 }}>Esc</kbd> to cancel
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={onClose}
              style={{
                padding: '7px 16px', borderRadius: 6,
                border: `1px solid ${T.border}`, background: T.white,
                color: T.gray, fontSize: 13, fontWeight: 500, cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting || !title.trim()}
              style={{
                padding: '7px 20px', borderRadius: 6,
                border: 'none',
                background: success ? T.green : submitting ? '#93C5FD' : title.trim() ? T.blue : '#D1D5DB',
                color: T.white,
                fontSize: 13, fontWeight: 600, cursor: title.trim() && !submitting ? 'pointer' : 'default',
                transition: 'background 0.1s',
                minWidth: 80,
              }}
            >
              {success ? '✓ Created!' : submitting ? 'Saving…' : 'Create Task'}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes qtmFadeIn {
          from { opacity: 0; transform: translate(-50%, -48%); }
          to   { opacity: 1; transform: translate(-50%, -50%); }
        }
      `}</style>
    </>
  )
}

// ─── Global keyboard hook + standalone export ─────────────────────────────────
export function useQuickTaskModal() {
  const [isOpen, setIsOpen] = useState(false)

  const open  = useCallback(() => setIsOpen(true), [])
  const close = useCallback(() => setIsOpen(false), [])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().includes('MAC')
      const trigger = isMac ? (e.metaKey && e.key === 'k') : (e.ctrlKey && e.key === 'k')
      if (trigger) {
        e.preventDefault()
        setIsOpen(o => !o)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  return { isOpen, open, close }
}

export default QuickTaskModal
