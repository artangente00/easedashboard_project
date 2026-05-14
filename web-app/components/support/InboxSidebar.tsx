'use client'

import { useState, useEffect } from 'react'
import {
  Inbox, UserX, AlertCircle, Clock,
  Mail, FileText, Folder, AlertTriangle,
  GraduationCap, ClipboardCheck, CreditCard,
  Megaphone, UserPlus, type LucideIcon,
} from 'lucide-react'
import { api } from '@/lib/api-client'

// ── Types ────────────────────────────────────────────────────────────────────

export interface InboxStats {
  inbox_key: string
  label: string
  from_addr: string
  total: number
  open: number
  unread: number
  high_priority: number
  sla_breached: number
}

export interface InboxStatsResponse {
  inboxes: InboxStats[]
  totals: {
    total: number
    open: number
    unread: number
    unassigned: number
    high_priority: number
    sla_breached: number
  }
}

interface Props {
  selectedInbox: string
  onSelectInbox: (key: string) => void
}

// ── Inbox metadata ───────────────────────────────────────────────────────────

const INBOX_ICONS: Record<string, LucideIcon> = {
  support: Mail,
  licensing: FileText,
  filings: Folder,
  exams: AlertTriangle,
  complaints: AlertTriangle,
  training: GraduationCap,
  auditdesk: ClipboardCheck,
  billing: CreditCard,
  marketing: Megaphone,
  onboarding: UserPlus,
}

const INBOX_COLORS: Record<string, string> = {
  support: '#6B7280',
  licensing: '#035F9E',
  filings: '#4F46E5',
  exams: '#DC3545',
  complaints: '#DC3545',
  training: '#16A34A',
  auditdesk: '#7C3AED',
  billing: '#D97706',
  marketing: '#0D9488',
  onboarding: '#035F9E',
}

// ── Component ────────────────────────────────────────────────────────────────

export default function InboxSidebar({ selectedInbox, onSelectInbox }: Props) {
  const [stats, setStats] = useState<InboxStatsResponse | null>(null)
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const data = await api.get<InboxStatsResponse>('/tickets/inbox-stats')
        if (!cancelled) setStats(data)
      } catch (err) {
        console.error('Failed to load inbox stats:', err)
      }
    }
    load()
    const interval = setInterval(load, 30_000)
    return () => { cancelled = true; clearInterval(interval) }
  }, [])

  const totals = stats?.totals ?? { total: 0, open: 0, unread: 0, unassigned: 0, high_priority: 0, sla_breached: 0 }

  // ── Special items ────────────────────────────────────────────────────────

  const specialItems: {
    key: string
    label: string
    Icon: LucideIcon
    count: number
    unread: number
    highPriority: number
    slaBreach: number
  }[] = [
    { key: 'all', label: 'All Inboxes', Icon: Inbox, count: totals.total, unread: totals.unread, highPriority: 0, slaBreach: 0 },
    { key: 'unassigned', label: 'Unassigned', Icon: UserX, count: totals.unassigned, unread: 0, highPriority: 0, slaBreach: 0 },
    { key: 'high_priority', label: 'High Priority', Icon: AlertCircle, count: totals.high_priority, unread: 0, highPriority: totals.high_priority, slaBreach: 0 },
    { key: 'sla_breached', label: 'SLA Breached', Icon: Clock, count: totals.sla_breached, unread: 0, highPriority: 0, slaBreach: totals.sla_breached },
  ]

  const renderItem = (
    key: string,
    label: string,
    Icon: LucideIcon,
    count: number,
    unread: number,
    highPriority: number,
    slaBreach: number,
    iconColor?: string,
  ) => {
    const isActive = selectedInbox === key
    const isHovered = hoveredKey === key

    return (
      <button
        key={key}
        onClick={() => onSelectInbox(key)}
        onMouseEnter={() => setHoveredKey(key)}
        onMouseLeave={() => setHoveredKey(null)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          width: '100%',
          padding: '8px 12px',
          border: 'none',
          borderLeft: isActive ? '3px solid #035F9E' : '3px solid transparent',
          background: isActive ? '#EFF6FF' : isHovered ? '#F9FAFB' : '#FFFFFF',
          color: isActive ? '#035F9E' : '#374151',
          cursor: 'pointer',
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: 13,
          fontWeight: isActive ? 600 : 400,
          textAlign: 'left',
          transition: 'background 0.15s, color 0.15s',
        }}
      >
        <Icon size={16} color={isActive ? '#035F9E' : (iconColor || '#6B7280')} />
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {label}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {slaBreach > 0 && (
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#D97706',
                display: 'inline-block',
                flexShrink: 0,
              }}
              title={`${slaBreach} SLA breached`}
            />
          )}
          {highPriority > 0 && (
            <span
              style={{
                height: 18,
                padding: '0 6px',
                borderRadius: 9,
                background: '#FEE2E2',
                color: '#DC3545',
                fontSize: 11,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                lineHeight: 1,
                flexShrink: 0,
              }}
            >
              {highPriority}
            </span>
          )}
          {unread > 0 && (
            <span
              style={{
                height: 18,
                padding: '0 6px',
                borderRadius: 9,
                background: '#DBEAFE',
                color: '#035F9E',
                fontSize: 11,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                lineHeight: 1,
                flexShrink: 0,
              }}
            >
              {unread}
            </span>
          )}
          {count > 0 && unread === 0 && highPriority === 0 && (
            <span
              style={{
                height: 18,
                padding: '0 6px',
                borderRadius: 9,
                background: '#F3F4F6',
                color: '#6B7280',
                fontSize: 11,
                fontWeight: 500,
                display: 'inline-flex',
                alignItems: 'center',
                lineHeight: 1,
                flexShrink: 0,
              }}
            >
              {count}
            </span>
          )}
        </span>
      </button>
    )
  }

  return (
    <div
      style={{
        width: 240,
        minWidth: 240,
        maxWidth: 240,
        borderRight: '1px solid #E5E7EB',
        background: '#FFFFFF',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
        fontFamily: 'Plus Jakarta Sans, sans-serif',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '16px 12px 8px',
          fontSize: 11,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: '#9CA3AF',
        }}
      >
        Inboxes
      </div>

      {/* Scrollable list */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {/* Special items */}
        {specialItems.map((item) =>
          renderItem(item.key, item.label, item.Icon, item.count, item.unread, item.highPriority, item.slaBreach)
        )}

        {/* Divider */}
        <div style={{ height: 1, background: '#E5E7EB', margin: '8px 12px' }} />

        {/* Inbox rows */}
        {(stats?.inboxes ?? []).map((inbox) =>
          renderItem(
            inbox.inbox_key,
            inbox.label,
            INBOX_ICONS[inbox.inbox_key] || Mail,
            inbox.total,
            inbox.unread,
            inbox.high_priority,
            inbox.sla_breached,
            INBOX_COLORS[inbox.inbox_key],
          )
        )}
      </div>
    </div>
  )
}

export { INBOX_COLORS }
