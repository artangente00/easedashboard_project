'use client'

import { useState } from 'react'
import { X, Clock, MapPin, Users, Link2, FileText, Building2, ExternalLink, Trash2, Pencil } from 'lucide-react'
import { CalendarEvent, EVENT_TYPE_COLORS, EVENT_TYPE_LABELS, formatTime12h, formatDateLong } from './calendarUtils'

interface EventDetailModalProps {
  event: CalendarEvent
  clients?: Array<{ id: string; name: string }>
  onClose: () => void
  onEdit: (event: CalendarEvent) => void
  onDelete: (eventId: string) => void
  microsoftConnected?: boolean
}

export default function EventDetailModal({
  event,
  onClose,
  onEdit,
  onDelete,
}: EventDetailModalProps) {
  const [deleting, setDeleting] = useState(false)
  const color = event.color || EVENT_TYPE_COLORS[event.event_type] || '#6B7280'
  const typeLabel = EVENT_TYPE_LABELS[event.event_type] || event.event_type

  const startDate = new Date(event.start_date + 'T00:00:00')

  let dateStr = formatDateLong(startDate)
  if (event.end_date && event.end_date !== event.start_date) {
    const endDate = new Date(event.end_date + 'T00:00:00')
    dateStr += ` \u2013 ${formatDateLong(endDate)}`
  }

  let timeStr = ''
  if (!event.all_day && event.start_time) {
    timeStr = formatTime12h(event.start_time)
    if (event.end_time) {
      timeStr += ` \u2013 ${formatTime12h(event.end_time)}`
    }
  }

  async function handleDelete() {
    if (!window.confirm('Are you sure you want to delete this event?')) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/calendar/events/${event.id}`, { method: 'DELETE' })
      if (res.ok) {
        onDelete(event.id)
        onClose()
      }
    } catch {
      // ignore
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999,
      }}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: 12, width: 440, maxHeight: '90vh',
          overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px', borderBottom: '1px solid #E5E7EB',
        }}>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
            background: color + '18', color: color, border: `1px solid ${color}30`,
          }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: color }} />
            {typeLabel}
          </span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 4 }}>
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Title */}
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#111827', lineHeight: 1.3 }}>
            {event.title}
          </h2>

          {/* Date & Time */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <Clock size={15} color="#6B7280" style={{ marginTop: 2, flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 13, color: '#111827', fontWeight: 500 }}>{dateStr}</div>
              {timeStr && (
                <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>{timeStr}</div>
              )}
              {event.all_day && (
                <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>All day</div>
              )}
            </div>
          </div>

          {/* Location */}
          {event.location && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <MapPin size={15} color="#6B7280" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: '#111827' }}>{event.location}</span>
            </div>
          )}

          {/* Meeting Link */}
          {event.online_meeting_url && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Link2 size={15} color="#6B7280" style={{ flexShrink: 0 }} />
              <a
                href={event.online_meeting_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  fontSize: 13, color: '#035F9E', textDecoration: 'underline',
                }}
              >
                Join Meeting <ExternalLink size={12} />
              </a>
            </div>
          )}

          {/* Attendees */}
          {event.attendees && event.attendees.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <Users size={15} color="#6B7280" style={{ marginTop: 2, flexShrink: 0 }} />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {event.attendees.map(a => (
                  <span
                    key={a.email}
                    style={{
                      padding: '2px 8px', fontSize: 12, color: '#1E40AF',
                      background: '#EFF6FF', border: '1px solid #BFDBFE',
                      borderRadius: 20,
                    }}
                  >
                    {a.name || a.email}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Client */}
          {event.client_name && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Building2 size={15} color="#6B7280" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: '#111827' }}>{event.client_name}</span>
            </div>
          )}

          {/* State */}
          {event.state && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <MapPin size={15} color="#6B7280" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: '#111827' }}>{event.state}</span>
            </div>
          )}

          {/* Description */}
          {event.description && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <FileText size={15} color="#6B7280" style={{ marginTop: 2, flexShrink: 0 }} />
              <p style={{
                margin: 0, fontSize: 13, color: '#374151', lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
              }}>
                {event.description}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '12px 20px', borderTop: '1px solid #E5E7EB',
        }}>
          <button
            onClick={handleDelete}
            disabled={deleting}
            style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '7px 14px', fontSize: 13, fontWeight: 500,
              background: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA',
              borderRadius: 6, cursor: 'pointer',
            }}
          >
            <Trash2 size={14} />
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
          <button
            onClick={() => onEdit(event)}
            style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '7px 14px', fontSize: 13, fontWeight: 500,
              background: '#035F9E', color: '#fff', border: 'none',
              borderRadius: 6, cursor: 'pointer',
            }}
          >
            <Pencil size={14} />
            Edit
          </button>
        </div>
      </div>
    </div>
  )
}
