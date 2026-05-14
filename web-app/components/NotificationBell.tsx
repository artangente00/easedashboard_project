'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Bell, CheckCircle, AlertCircle, Clock, X, Users, Shield, FileText, Calendar } from 'lucide-react'
import Link from 'next/link'

interface Task {
  id: string
  title: string
  due_date?: string
  assignee_name?: string
  assigneeName?: string
  status?: string
  client_name?: string
  clientName?: string
  completed_at?: string
  updated_at?: string
}

interface LeadReminder {
  id: string
  type: string
  title: string
  body: string | null
  link: string | null
  read: boolean
  entity_type: string | null
  entity_id: string | null
  created_at: string
}

interface NotificationItem {
  id: string
  type: 'overdue' | 'due_today' | 'completed'
  task: Task
  read: boolean
}

function getTimeAgo(dateStr?: string): string {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const now = new Date()
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`
  return date.toLocaleDateString()
}

// Module-level cache so notification data survives component remounts (nav changes)
// Without this, every sidebar click remounts NotificationBell, resets state to [],
// unreadCount drops to 0, and the badge flashes.
const _cache = {
  overdueItems: [] as NotificationItem[],
  dueTodayItems: [] as NotificationItem[],
  completedItems: [] as NotificationItem[],
  leadReminders: [] as LeadReminder[],
  licenseAlerts: [] as LeadReminder[],
  obligationAlerts: [] as LeadReminder[],
  calendarAlerts: [] as LeadReminder[],
  taskEvents: [] as LeadReminder[],
  ticketEvents: [] as LeadReminder[],
  readIds: new Set<string>(),
  hasFetched: false,
}

export default function NotificationBell() {
  const [overdueItems, setOverdueItems] = useState<NotificationItem[]>(_cache.overdueItems)
  const [dueTodayItems, setDueTodayItems] = useState<NotificationItem[]>(_cache.dueTodayItems)
  const [completedItems, setCompletedItems] = useState<NotificationItem[]>(_cache.completedItems)
  const [leadReminders, setLeadReminders] = useState<LeadReminder[]>(_cache.leadReminders)
  const [licenseAlerts, setLicenseAlerts] = useState<LeadReminder[]>(_cache.licenseAlerts)
  const [obligationAlerts, setObligationAlerts] = useState<LeadReminder[]>(_cache.obligationAlerts)
  const [calendarAlerts, setCalendarAlerts] = useState<LeadReminder[]>(_cache.calendarAlerts)
  const [taskEvents, setTaskEvents] = useState<LeadReminder[]>(_cache.taskEvents)
  const [ticketEvents, setTicketEvents] = useState<LeadReminder[]>(_cache.ticketEvents)
  const [readIds, setReadIds] = useState<Set<string>>(_cache.readIds)
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const fetchNotifications = useCallback(async () => {
    try {
      // Only show loading on very first fetch ever (not on remounts with cached data)
      if (!_cache.hasFetched) setLoading(true)
      const [overdueRes, dueTodayRes, leadRes] = await Promise.allSettled([
        fetch('/api/tasks?tab=overdue&per_page=20'),
        fetch('/api/tasks?tab=due-today&per_page=20'),
        fetch('/api/notifications?limit=20'),
      ])

      if (overdueRes.status === 'fulfilled' && overdueRes.value.ok) {
        const data = await overdueRes.value.json()
        const items: Task[] = Array.isArray(data) ? data : (data.items || [])
        const mapped = items.slice(0, 10).map(t => ({
          id: `overdue-${t.id}`,
          type: 'overdue' as const,
          task: t,
          read: false,
        }))
        _cache.overdueItems = mapped
        setOverdueItems(mapped)
      }

      if (dueTodayRes.status === 'fulfilled' && dueTodayRes.value.ok) {
        const data = await dueTodayRes.value.json()
        const items: Task[] = Array.isArray(data) ? data : (data.items || [])
        const mapped = items.slice(0, 10).map(t => ({
          id: `duetoday-${t.id}`,
          type: 'due_today' as const,
          task: t,
          read: false,
        }))
        _cache.dueTodayItems = mapped
        setDueTodayItems(mapped)
      }

      if (leadRes.status === 'fulfilled' && leadRes.value.ok) {
        const data = await leadRes.value.json()
        const items: LeadReminder[] = Array.isArray(data) ? data : (data.items || [])
        const complianceDeadlineTypes = new Set([
          'OBLIGATION_DUE',
          'MCR_FILING_DUE',
          'STATE_FILING_DUE',
          'POLICY_REVIEW_DUE',
          'LOAN_AUDIT_DUE',
          'TRAINING_DUE',
          'TRAINING_OVERDUE',
          'COMPLAINT_ACK_DEADLINE',
          'COMPLAINT_RESOLUTION_DEADLINE',
          'SAR_FILING_DEADLINE',
        ])
        const taskEventTypes = new Set([
          'TASK_ASSIGNED', 'TASK_COMMENT', 'TASK_MENTION',
          'PROJECT_COMMENT', 'PROJECT_MENTION',
        ])
        const ticketEventTypes = new Set(['TICKET_SLA_BREACH', 'TICKET_ESCALATED'])
        const lr = items.filter(n => n.type === 'FOLLOW_UP_REMINDER').slice(0, 10)
        const la = items.filter(n => n.type === 'LICENSE_EXPIRATION').slice(0, 10)
        const oa = items.filter(n => complianceDeadlineTypes.has(n.type)).slice(0, 20)
        const ca = items.filter(n => n.type === 'CALENDAR_REMINDER').slice(0, 10)
        const te = items.filter(n => taskEventTypes.has(n.type)).slice(0, 15)
        const tk = items.filter(n => ticketEventTypes.has(n.type)).slice(0, 15)
        _cache.leadReminders = lr; _cache.licenseAlerts = la
        _cache.obligationAlerts = oa; _cache.calendarAlerts = ca
        _cache.taskEvents = te; _cache.ticketEvents = tk
        setLeadReminders(lr); setLicenseAlerts(la)
        setObligationAlerts(oa); setCalendarAlerts(ca)
        setTaskEvents(te); setTicketEvents(tk)
      }
    } catch (e) {
      console.error('NotificationBell fetch error:', e)
    } finally {
      setLoading(false)
      _cache.hasFetched = true
    }
  }, [])

  useEffect(() => {
    if (_cache.hasFetched) {
      // Already have data from a previous mount — just refresh in the background
      // Skip the follow-up check POST to avoid redundant work on every nav click
      fetchNotifications()
    } else {
      // First time ever — trigger follow-up check, then fetch
      fetch('/api/notifications/check-follow-ups', { method: 'POST' })
        .catch(() => {})
        .finally(() => fetchNotifications())
    }
    const interval = setInterval(fetchNotifications, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [fetchNotifications])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [isOpen])

  const allItems = [...overdueItems, ...dueTodayItems, ...completedItems]
  const allAlertIds = [
    ...leadReminders.filter(r => !r.read).map(r => `lead-${r.id}`),
    ...licenseAlerts.filter(r => !r.read).map(r => `license-${r.id}`),
    ...obligationAlerts.filter(r => !r.read).map(r => `obligation-${r.id}`),
    ...calendarAlerts.filter(r => !r.read).map(r => `calendar-${r.id}`),
    ...taskEvents.filter(r => !r.read).map(r => `task-${r.id}`),
    ...ticketEvents.filter(r => !r.read).map(r => `ticket-${r.id}`),
  ]
  const unreadCount = allItems.filter(n => !readIds.has(n.id)).length + allAlertIds.filter(id => !readIds.has(id)).length

  // DB-backed notification prefixes whose numeric suffix is a real notifications.id UUID.
  // Task-based ids (overdue-*, duetoday-*, completed-*) are synthetic — no row exists to update.
  const DB_PREFIXES = ['lead-', 'license-', 'obligation-', 'calendar-', 'task-', 'ticket-']
  const toDbId = (id: string): string | null => {
    for (const p of DB_PREFIXES) if (id.startsWith(p)) return id.slice(p.length)
    return null
  }

  const markAllRead = () => {
    const ids = new Set([...allItems.map(n => n.id), ...allAlertIds])
    _cache.readIds = ids
    setReadIds(ids)
    fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ all: true }),
    }).catch(e => console.error('markAllRead persist failed:', e))
  }

  const markRead = (id: string) => {
    setReadIds(prev => {
      const next = new Set([...prev, id])
      _cache.readIds = next
      return next
    })
    const dbId = toDbId(id)
    if (dbId) {
      fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationIds: [dbId] }),
      }).catch(e => console.error('markRead persist failed:', e))
    }
  }

  const iconForType = (type: 'overdue' | 'due_today' | 'completed') => {
    if (type === 'overdue')   return { bg: '#DC3545', icon: <AlertCircle size={14} color="white" /> }
    if (type === 'due_today') return { bg: '#F5A623', icon: <Clock size={14} color="white" /> }
    return { bg: '#28A745', icon: <CheckCircle size={14} color="white" /> }
  }

  const renderSection = (
    label: string,
    items: NotificationItem[],
    emptyMsg: string,
  ) => (
    <div>
      <div style={{
        padding: '8px 16px 4px',
        fontSize: 11,
        fontWeight: 700,
        color: '#6B7280',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        background: '#F9FAFB',
        borderBottom: '1px solid #F3F4F6',
      }}>
        {label}
        <span style={{
          marginLeft: 6,
          background: '#E5E7EB',
          color: '#374151',
          borderRadius: 10,
          padding: '0px 6px',
          fontSize: 10,
          fontWeight: 600,
        }}>
          {items.length}
        </span>
      </div>
      {items.length === 0 ? (
        <div style={{ padding: '10px 16px', fontSize: 12, color: '#9CA3AF', fontStyle: 'italic' }}>
          {emptyMsg}
        </div>
      ) : (
        items.map(notif => {
          const isRead = readIds.has(notif.id)
          const { bg, icon } = iconForType(notif.type)
          const client = notif.task.clientName || notif.task.client_name
          const timeStr = notif.type === 'completed'
            ? getTimeAgo(notif.task.completed_at || notif.task.updated_at)
            : getTimeAgo(notif.task.due_date)
          return (
            <div
              key={notif.id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '10px 16px',
                borderBottom: '1px solid #F3F4F6',
                background: isRead ? 'white' : '#EFF6FF',
                opacity: isRead ? 0.75 : 1,
                cursor: 'pointer',
                transition: 'background 0.15s',
              }}
              onClick={() => markRead(notif.id)}
            >
              <div style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: 1,
              }}>
                {icon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: isRead ? 400 : 600, color: '#111827', lineHeight: 1.3 }}>
                  {notif.task.title}
                </div>
                {client && (
                  <div style={{ fontSize: 11, color: '#6B7280', marginTop: 1 }}>{client}</div>
                )}
                <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{timeStr}</div>
              </div>
              <Link
                href={`/tasks/${notif.task.id}`}
                onClick={e => { e.stopPropagation(); markRead(notif.id); setIsOpen(false) }}
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#035F9E',
                  textDecoration: 'none',
                  flexShrink: 0,
                  padding: '2px 8px',
                  border: '1px solid #DBEAFE',
                  borderRadius: 4,
                  background: 'white',
                }}
              >
                View
              </Link>
            </div>
          )
        })
      )}
    </div>
  )

  const isEmpty = allItems.length === 0 && leadReminders.length === 0 && licenseAlerts.length === 0 && obligationAlerts.length === 0 && calendarAlerts.length === 0 && taskEvents.length === 0 && ticketEvents.length === 0

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(v => !v)}
        aria-label="Notifications"
        style={{
          position: 'relative',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          padding: '6px 8px',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#6B7280',
          transition: 'background 0.15s',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = '#F3F4F6' }}
        onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: 2,
            right: 2,
            minWidth: 16,
            height: 16,
            borderRadius: 8,
            background: '#DC3545',
            color: 'white',
            fontSize: 10,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 3px',
            lineHeight: 1,
          }}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <>
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 999 }}
            onClick={() => setIsOpen(false)}
          />
          <div style={{
            position: 'absolute',
            right: 0,
            top: '100%',
            marginTop: 8,
            width: 360,
            maxHeight: 480,
            background: 'white',
            borderRadius: 12,
            boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
            border: '1px solid #E5E7EB',
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}>
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 16px',
              borderBottom: '1px solid #E5E7EB',
              background: 'white',
              flexShrink: 0,
            }}>
              <span style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>
                Notifications
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#035F9E',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '2px 6px',
                    }}
                  >
                    Mark all read
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#9CA3AF',
                    display: 'flex',
                    padding: 2,
                  }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div style={{ overflowY: 'auto', flex: 1 }}>
              {loading ? (
                <div style={{ padding: 32, textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>
                  Loading notifications…
                </div>
              ) : isEmpty ? (
                <div style={{ padding: 40, textAlign: 'center', color: '#6B7280' }}>
                  <Bell size={32} style={{ margin: '0 auto 12px', opacity: 0.3, display: 'block' }} />
                  <div style={{ fontSize: 14, fontWeight: 600 }}>You&apos;re all caught up</div>
                  <div style={{ fontSize: 12, marginTop: 4, color: '#9CA3AF' }}>No overdue or due-today tasks</div>
                </div>
              ) : (
                <>
                  {ticketEvents.length > 0 && (
                    <div>
                      <div style={{
                        padding: '8px 16px 4px',
                        fontSize: 11, fontWeight: 700, color: '#6B7280',
                        textTransform: 'uppercase', letterSpacing: '0.05em',
                        background: '#F9FAFB', borderBottom: '1px solid #F3F4F6',
                      }}>
                        Support Tickets
                        <span style={{ marginLeft: 6, background: '#FEE2E2', color: '#991B1B', borderRadius: 10, padding: '0px 6px', fontSize: 10, fontWeight: 600 }}>
                          {ticketEvents.length}
                        </span>
                      </div>
                      {ticketEvents.map(evt => {
                        const evtId = `ticket-${evt.id}`
                        const isRead = readIds.has(evtId) || evt.read
                        return (
                          <div
                            key={evt.id}
                            style={{
                              display: 'flex', alignItems: 'flex-start', gap: 10,
                              padding: '10px 16px', borderBottom: '1px solid #F3F4F6',
                              background: isRead ? 'white' : '#FEF2F2',
                              opacity: isRead ? 0.75 : 1,
                              cursor: 'pointer', transition: 'background 0.15s',
                            }}
                            onClick={() => markRead(evtId)}
                          >
                            <div style={{
                              width: 24, height: 24, borderRadius: '50%',
                              background: '#DC2626', display: 'flex',
                              alignItems: 'center', justifyContent: 'center',
                              flexShrink: 0, marginTop: 1,
                            }}>
                              <AlertCircle size={13} color="white" />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: isRead ? 400 : 600, color: '#111827', lineHeight: 1.3 }}>
                                {evt.title}
                              </div>
                              {evt.body && (
                                <div style={{ fontSize: 11, color: '#6B7280', marginTop: 1 }}>{evt.body}</div>
                              )}
                              <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{getTimeAgo(evt.created_at)}</div>
                            </div>
                            {evt.link && (
                              <Link
                                href={evt.link}
                                onClick={e => { e.stopPropagation(); markRead(evtId); setIsOpen(false) }}
                                style={{
                                  fontSize: 11, fontWeight: 600, color: '#035F9E',
                                  textDecoration: 'none', flexShrink: 0,
                                  padding: '2px 8px', border: '1px solid #DBEAFE',
                                  borderRadius: 4, background: 'white',
                                }}
                              >
                                View
                              </Link>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {taskEvents.length > 0 && (
                    <div>
                      <div style={{
                        padding: '8px 16px 4px',
                        fontSize: 11, fontWeight: 700, color: '#6B7280',
                        textTransform: 'uppercase', letterSpacing: '0.05em',
                        background: '#F9FAFB', borderBottom: '1px solid #F3F4F6',
                      }}>
                        My Tasks &amp; Projects
                        <span style={{ marginLeft: 6, background: '#DBEAFE', color: '#1E40AF', borderRadius: 10, padding: '0px 6px', fontSize: 10, fontWeight: 600 }}>
                          {taskEvents.length}
                        </span>
                      </div>
                      {taskEvents.map(evt => {
                        const evtId = `task-${evt.id}`
                        const isRead = readIds.has(evtId) || evt.read
                        return (
                          <div
                            key={evt.id}
                            style={{
                              display: 'flex', alignItems: 'flex-start', gap: 10,
                              padding: '10px 16px', borderBottom: '1px solid #F3F4F6',
                              background: isRead ? 'white' : '#EFF6FF',
                              opacity: isRead ? 0.75 : 1,
                              cursor: 'pointer', transition: 'background 0.15s',
                            }}
                            onClick={() => markRead(evtId)}
                          >
                            <div style={{
                              width: 24, height: 24, borderRadius: '50%',
                              background: '#2563EB', display: 'flex',
                              alignItems: 'center', justifyContent: 'center',
                              flexShrink: 0, marginTop: 1,
                            }}>
                              <CheckCircle size={13} color="white" />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: isRead ? 400 : 600, color: '#111827', lineHeight: 1.3 }}>
                                {evt.title}
                              </div>
                              {evt.body && (
                                <div style={{ fontSize: 11, color: '#6B7280', marginTop: 1 }}>{evt.body}</div>
                              )}
                              <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{getTimeAgo(evt.created_at)}</div>
                            </div>
                            {evt.link && (
                              <Link
                                href={evt.link}
                                onClick={e => { e.stopPropagation(); markRead(evtId); setIsOpen(false) }}
                                style={{
                                  fontSize: 11, fontWeight: 600, color: '#035F9E',
                                  textDecoration: 'none', flexShrink: 0,
                                  padding: '2px 8px', border: '1px solid #DBEAFE',
                                  borderRadius: 4, background: 'white',
                                }}
                              >
                                View
                              </Link>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {leadReminders.length > 0 && (
                    <div>
                      <div style={{
                        padding: '8px 16px 4px',
                        fontSize: 11, fontWeight: 700, color: '#6B7280',
                        textTransform: 'uppercase', letterSpacing: '0.05em',
                        background: '#F9FAFB', borderBottom: '1px solid #F3F4F6',
                      }}>
                        Lead Follow-Ups
                        <span style={{ marginLeft: 6, background: '#FEE2E2', color: '#991B1B', borderRadius: 10, padding: '0px 6px', fontSize: 10, fontWeight: 600 }}>
                          {leadReminders.length}
                        </span>
                      </div>
                      {leadReminders.map(reminder => {
                        const reminderId = `lead-${reminder.id}`
                        const isRead = readIds.has(reminderId) || reminder.read
                        return (
                          <div
                            key={reminder.id}
                            style={{
                              display: 'flex', alignItems: 'flex-start', gap: 10,
                              padding: '10px 16px', borderBottom: '1px solid #F3F4F6',
                              background: isRead ? 'white' : '#FFF7ED',
                              opacity: isRead ? 0.75 : 1,
                              cursor: 'pointer', transition: 'background 0.15s',
                            }}
                            onClick={() => markRead(reminderId)}
                          >
                            <div style={{
                              width: 24, height: 24, borderRadius: '50%',
                              background: '#F97316', display: 'flex',
                              alignItems: 'center', justifyContent: 'center',
                              flexShrink: 0, marginTop: 1,
                            }}>
                              <Users size={13} color="white" />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: isRead ? 400 : 600, color: '#111827', lineHeight: 1.3 }}>
                                {reminder.title}
                              </div>
                              {reminder.body && (
                                <div style={{ fontSize: 11, color: '#6B7280', marginTop: 1 }}>{reminder.body}</div>
                              )}
                              <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{getTimeAgo(reminder.created_at)}</div>
                            </div>
                            {reminder.link && (
                              <Link
                                href={reminder.link}
                                onClick={e => { e.stopPropagation(); markRead(reminderId); setIsOpen(false) }}
                                style={{
                                  fontSize: 11, fontWeight: 600, color: '#035F9E',
                                  textDecoration: 'none', flexShrink: 0,
                                  padding: '2px 8px', border: '1px solid #DBEAFE',
                                  borderRadius: 4, background: 'white',
                                }}
                              >
                                View
                              </Link>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {licenseAlerts.length > 0 && (
                    <div>
                      <div style={{
                        padding: '8px 16px 4px',
                        fontSize: 11, fontWeight: 700, color: '#6B7280',
                        textTransform: 'uppercase', letterSpacing: '0.05em',
                        background: '#F9FAFB', borderBottom: '1px solid #F3F4F6',
                      }}>
                        License Expirations
                        <span style={{ marginLeft: 6, background: '#FED7AA', color: '#9A3412', borderRadius: 10, padding: '0px 6px', fontSize: 10, fontWeight: 600 }}>
                          {licenseAlerts.length}
                        </span>
                      </div>
                      {licenseAlerts.map(alert => {
                        const alertId = `license-${alert.id}`
                        const isRead = readIds.has(alertId) || alert.read
                        return (
                          <div
                            key={alert.id}
                            style={{
                              display: 'flex', alignItems: 'flex-start', gap: 10,
                              padding: '10px 16px', borderBottom: '1px solid #F3F4F6',
                              background: isRead ? 'white' : '#FFF7ED',
                              opacity: isRead ? 0.75 : 1,
                              cursor: 'pointer', transition: 'background 0.15s',
                            }}
                            onClick={() => markRead(alertId)}
                          >
                            <div style={{
                              width: 24, height: 24, borderRadius: '50%',
                              background: '#F97316', display: 'flex',
                              alignItems: 'center', justifyContent: 'center',
                              flexShrink: 0, marginTop: 1,
                            }}>
                              <Shield size={13} color="white" />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: isRead ? 400 : 600, color: '#111827', lineHeight: 1.3 }}>
                                {alert.title}
                              </div>
                              {alert.body && (
                                <div style={{ fontSize: 11, color: '#6B7280', marginTop: 1 }}>{alert.body}</div>
                              )}
                              <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{getTimeAgo(alert.created_at)}</div>
                            </div>
                            {alert.link && (
                              <Link
                                href={alert.link}
                                onClick={e => { e.stopPropagation(); markRead(alertId); setIsOpen(false) }}
                                style={{
                                  fontSize: 11, fontWeight: 600, color: '#035F9E',
                                  textDecoration: 'none', flexShrink: 0,
                                  padding: '2px 8px', border: '1px solid #DBEAFE',
                                  borderRadius: 4, background: 'white',
                                }}
                              >
                                View
                              </Link>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {obligationAlerts.length > 0 && (
                    <div>
                      <div style={{
                        padding: '8px 16px 4px',
                        fontSize: 11, fontWeight: 700, color: '#6B7280',
                        textTransform: 'uppercase', letterSpacing: '0.05em',
                        background: '#F9FAFB', borderBottom: '1px solid #F3F4F6',
                      }}>
                        Compliance Deadlines
                        <span style={{ marginLeft: 6, background: '#FEE2E2', color: '#991B1B', borderRadius: 10, padding: '0px 6px', fontSize: 10, fontWeight: 600 }}>
                          {obligationAlerts.length}
                        </span>
                      </div>
                      {obligationAlerts.map(alert => {
                        const alertId = `obligation-${alert.id}`
                        const isRead = readIds.has(alertId) || alert.read
                        return (
                          <div
                            key={alert.id}
                            style={{
                              display: 'flex', alignItems: 'flex-start', gap: 10,
                              padding: '10px 16px', borderBottom: '1px solid #F3F4F6',
                              background: isRead ? 'white' : '#FEF2F2',
                              opacity: isRead ? 0.75 : 1,
                              cursor: 'pointer', transition: 'background 0.15s',
                            }}
                            onClick={() => markRead(alertId)}
                          >
                            <div style={{
                              width: 24, height: 24, borderRadius: '50%',
                              background: '#DC2626', display: 'flex',
                              alignItems: 'center', justifyContent: 'center',
                              flexShrink: 0, marginTop: 1,
                            }}>
                              <FileText size={13} color="white" />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: isRead ? 400 : 600, color: '#111827', lineHeight: 1.3 }}>
                                {alert.title}
                              </div>
                              {alert.body && (
                                <div style={{ fontSize: 11, color: '#6B7280', marginTop: 1 }}>{alert.body}</div>
                              )}
                              <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{getTimeAgo(alert.created_at)}</div>
                            </div>
                            {alert.link && (
                              <Link
                                href={alert.link}
                                onClick={e => { e.stopPropagation(); markRead(alertId); setIsOpen(false) }}
                                style={{
                                  fontSize: 11, fontWeight: 600, color: '#035F9E',
                                  textDecoration: 'none', flexShrink: 0,
                                  padding: '2px 8px', border: '1px solid #DBEAFE',
                                  borderRadius: 4, background: 'white',
                                }}
                              >
                                View
                              </Link>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {calendarAlerts.length > 0 && (
                    <div>
                      <div style={{
                        padding: '8px 16px 4px',
                        fontSize: 11, fontWeight: 700, color: '#6B7280',
                        textTransform: 'uppercase', letterSpacing: '0.05em',
                        background: '#F9FAFB', borderBottom: '1px solid #F3F4F6',
                      }}>
                        Calendar Reminders
                        <span style={{ marginLeft: 6, background: '#DBEAFE', color: '#1E40AF', borderRadius: 10, padding: '0px 6px', fontSize: 10, fontWeight: 600 }}>
                          {calendarAlerts.length}
                        </span>
                      </div>
                      {calendarAlerts.map(alert => {
                        const alertId = `calendar-${alert.id}`
                        const isRead = readIds.has(alertId) || alert.read
                        return (
                          <div
                            key={alert.id}
                            style={{
                              display: 'flex', alignItems: 'flex-start', gap: 10,
                              padding: '10px 16px', borderBottom: '1px solid #F3F4F6',
                              background: isRead ? 'white' : '#EFF6FF',
                              opacity: isRead ? 0.75 : 1,
                              cursor: 'pointer', transition: 'background 0.15s',
                            }}
                            onClick={() => markRead(alertId)}
                          >
                            <div style={{
                              width: 24, height: 24, borderRadius: '50%',
                              background: '#2563EB', display: 'flex',
                              alignItems: 'center', justifyContent: 'center',
                              flexShrink: 0, marginTop: 1,
                            }}>
                              <Calendar size={13} color="white" />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: isRead ? 400 : 600, color: '#111827', lineHeight: 1.3 }}>
                                {alert.title}
                              </div>
                              {alert.body && (
                                <div style={{ fontSize: 11, color: '#6B7280', marginTop: 1 }}>{alert.body}</div>
                              )}
                              <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{getTimeAgo(alert.created_at)}</div>
                            </div>
                            {alert.link && (
                              <Link
                                href={alert.link}
                                onClick={e => { e.stopPropagation(); markRead(alertId); setIsOpen(false) }}
                                style={{
                                  fontSize: 11, fontWeight: 600, color: '#035F9E',
                                  textDecoration: 'none', flexShrink: 0,
                                  padding: '2px 8px', border: '1px solid #DBEAFE',
                                  borderRadius: 4, background: 'white',
                                }}
                              >
                                View
                              </Link>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {renderSection('Overdue Tasks', overdueItems, 'No overdue tasks')}
                  {renderSection('Due Today', dueTodayItems, 'Nothing due today')}
                  {renderSection('Recently Completed', completedItems, 'No recently completed tasks')}
                </>
              )}
            </div>

            {/* Footer */}
            {!isEmpty && (
              <div style={{
                padding: '10px 16px',
                borderTop: '1px solid #E5E7EB',
                background: '#FAFAFA',
                textAlign: 'center',
                flexShrink: 0,
              }}>
                <Link
                  href="/tasks"
                  onClick={() => setIsOpen(false)}
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: '#035F9E',
                    textDecoration: 'none',
                  }}
                >
                  View all tasks →
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
