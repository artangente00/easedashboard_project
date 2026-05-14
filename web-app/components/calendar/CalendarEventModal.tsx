'use client'

import { useState } from 'react'
import { X, UserPlus, Link2 } from 'lucide-react'
import { CalendarEvent } from './calendarUtils'

interface CalendarEventModalProps {
  clientId?: string
  clients?: Array<{ id: string; name: string }>
  onClose: () => void
  onSaved: () => void
  microsoftConnected?: boolean
  mode?: 'create' | 'edit'
  event?: CalendarEvent
}

const EVENT_TYPES = [
  { value: 'meeting', label: 'Meeting' },
  { value: 'filing_deadline', label: 'Filing Deadline' },
  { value: 'custom', label: 'Custom Event' },
]

export default function CalendarEventModal({
  clientId,
  clients = [],
  onClose,
  onSaved,
  microsoftConnected = false,
  mode = 'create',
  event,
}: CalendarEventModalProps) {
  const isEdit = mode === 'edit' && !!event
  const [title, setTitle] = useState(event?.title || '')
  const [description, setDescription] = useState(event?.description || '')
  const [eventType, setEventType] = useState(event?.event_type || 'meeting')
  const [startDate, setStartDate] = useState(event?.start_date || new Date().toISOString().split('T')[0])
  const [endDate, setEndDate] = useState(event?.end_date || '')
  const [startTime, setStartTime] = useState(event?.start_time || '09:00')
  const [endTime, setEndTime] = useState(event?.end_time || '10:00')
  const [allDay, setAllDay] = useState(event?.all_day ?? false)
  const [selectedClientId, setSelectedClientId] = useState(event?.client_id || clientId || '')
  const [location, setLocation] = useState(event?.location || '')
  const [createTeamsMeeting, setCreateTeamsMeeting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [attendees, setAttendees] = useState<Array<{ email: string; name?: string }>>(event?.attendees || [])
  const [attendeeInput, setAttendeeInput] = useState('')
  const [error, setError] = useState('')
  const [meetingLink, setMeetingLink] = useState(event?.online_meeting_url || '')

  function addAttendee() {
    const email = attendeeInput.trim().toLowerCase()
    if (!email || !email.includes('@')) return
    if (attendees.some(a => a.email === email)) return
    setAttendees([...attendees, { email }])
    setAttendeeInput('')
  }

  function removeAttendee(email: string) {
    setAttendees(attendees.filter(a => a.email !== email))
  }

  function handleAttendeeKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault()
      addAttendee()
    }
  }

  async function handleSave() {
    if (!title.trim()) return
    setSaving(true)
    setError('')
    try {
      const body: any = {
        title: title.trim(),
        description: description.trim() || undefined,
        event_type: eventType,
        start_date: startDate,
        end_date: endDate || undefined,
        all_day: allDay,
        client_id: selectedClientId || undefined,
        location: location.trim() || undefined,
        attendees: attendees.length > 0 ? attendees : undefined,
      }
      if (!allDay) {
        body.start_time = startTime
        body.end_time = endTime
      }
      if (createTeamsMeeting) {
        body.create_teams_meeting = true
      }
      if (meetingLink.trim() && !createTeamsMeeting) {
        body.online_meeting_url = meetingLink.trim()
      }

      const url = isEdit ? `/api/calendar/events/${event!.id}` : '/api/calendar/events'
      const method = isEdit ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) {
        onSaved()
        onClose()
      } else {
        const errData = await res.json().catch(() => ({}))
        setError(errData.error || `Failed to ${isEdit ? 'update' : 'create'} event (${res.status})`)
      }
    } catch (e: any) {
      console.error(`Failed to ${isEdit ? 'update' : 'create'} event:`, e)
      setError(e.message || `Failed to ${isEdit ? 'update' : 'create'} event. Please try again.`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999,
    }} onClick={onClose}>
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: 12, width: 480, maxHeight: '90vh',
          overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px', borderBottom: '1px solid #E5E7EB',
        }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#111827' }}>
            {isEdit ? 'Edit Event' : 'Add Calendar Event'}
          </h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 4 }}>
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Title */}
          <div>
            <label style={labelStyle}>Title *</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Meeting title or event name"
              style={inputStyle}
            />
          </div>

          {/* Event Type */}
          <div>
            <label style={labelStyle}>Event Type</label>
            <select value={eventType} onChange={e => setEventType(e.target.value)} style={inputStyle}>
              {EVENT_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          {/* Client */}
          {!clientId && (
            <div>
              <label style={labelStyle}>Client</label>
              <select value={selectedClientId} onChange={e => setSelectedClientId(e.target.value)} style={inputStyle}>
                <option value="">No client (global)</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* All Day Toggle */}
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#374151', cursor: 'pointer' }}>
            <input type="checkbox" checked={allDay} onChange={e => setAllDay(e.target.checked)} />
            All day event
          </label>

          {/* Date/Time */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={labelStyle}>Start Date *</label>
              <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>End Date</label>
              <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} style={inputStyle} />
            </div>
          </div>

          {!allDay && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={labelStyle}>Start Time</label>
                <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>End Time</label>
                <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} style={inputStyle} />
              </div>
            </div>
          )}

          {/* Location */}
          <div>
            <label style={labelStyle}>Location</label>
            <input
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="Office, conference room, or address"
              style={inputStyle}
            />
          </div>

          {/* Attendees */}
          <div>
            <label style={labelStyle}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <UserPlus size={12} /> Attendees
              </span>
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                value={attendeeInput}
                onChange={e => setAttendeeInput(e.target.value)}
                onKeyDown={handleAttendeeKeyDown}
                placeholder="Enter email address"
                type="email"
                style={{ ...inputStyle, flex: 1 }}
              />
              <button
                onClick={addAttendee}
                type="button"
                style={{
                  padding: '8px 14px', fontSize: 12, fontWeight: 500,
                  background: '#035F9E', color: '#fff', border: 'none',
                  borderRadius: 6, cursor: 'pointer', whiteSpace: 'nowrap',
                }}
              >
                Add
              </button>
            </div>
            {attendees.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {attendees.map(a => (
                  <span
                    key={a.email}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      padding: '3px 8px 3px 10px', fontSize: 12, color: '#1E40AF',
                      background: '#EFF6FF', border: '1px solid #BFDBFE',
                      borderRadius: 20,
                    }}
                  >
                    {a.email}
                    <button
                      onClick={() => removeAttendee(a.email)}
                      style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        color: '#93C5FD', padding: 0, lineHeight: 1, display: 'flex',
                      }}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label style={labelStyle}>Description</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Notes or details about this event"
              rows={3}
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          {/* Meeting Link (manual) */}
          {(eventType === 'meeting' || eventType === 'custom') && !createTeamsMeeting && (
            <div>
              <label style={labelStyle}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Link2 size={12} /> Meeting Link
                </span>
              </label>
              <input
                value={meetingLink}
                onChange={e => setMeetingLink(e.target.value)}
                placeholder="Paste a Teams, Zoom, or Google Meet link"
                type="url"
                style={inputStyle}
              />
            </div>
          )}

          {/* Teams Meeting */}
          {eventType === 'meeting' && microsoftConnected && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#374151', cursor: 'pointer', padding: '8px 12px', background: '#F0F9FF', borderRadius: 6, border: '1px solid #BAE6FD' }}>
              <input type="checkbox" checked={createTeamsMeeting} onChange={e => setCreateTeamsMeeting(e.target.checked)} />
              Create Microsoft Teams meeting
            </label>
          )}

          {/* Microsoft hint when not connected */}
          {eventType === 'meeting' && !microsoftConnected && (
            <div style={{
              fontSize: 12, color: '#6B7280', padding: '8px 12px',
              background: '#F9FAFB', borderRadius: 6, border: '1px solid #E5E7EB',
            }}>
              Connect Microsoft 365 in the calendar header to create Teams meetings automatically.
            </div>
          )}
        </div>

        {/* Error banner */}
        {error && (
          <div style={{
            margin: '0 20px 12px', padding: '10px 14px',
            background: '#FEF2F2', border: '1px solid #FECACA',
            borderRadius: 6, fontSize: 13, color: '#991B1B',
          }}>
            {error}
          </div>
        )}

        {/* Footer */}
        <div style={{
          display: 'flex', justifyContent: 'flex-end', gap: 8,
          padding: '12px 20px', borderTop: '1px solid #E5E7EB',
        }}>
          <button onClick={onClose} style={cancelBtnStyle}>Cancel</button>
          <button onClick={handleSave} disabled={saving || !title.trim()} style={saveBtnStyle}>
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Event'}
          </button>
        </div>
      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 12, fontWeight: 600, color: '#374151',
  marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em',
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 10px', fontSize: 13, border: '1px solid #D1D5DB',
  borderRadius: 6, background: '#fff', color: '#111827', outline: 'none',
  boxSizing: 'border-box',
}

const cancelBtnStyle: React.CSSProperties = {
  padding: '8px 16px', fontSize: 13, border: '1px solid #D1D5DB',
  borderRadius: 6, background: '#fff', color: '#374151', cursor: 'pointer',
}

const saveBtnStyle: React.CSSProperties = {
  padding: '8px 16px', fontSize: 13, border: 'none',
  borderRadius: 6, background: '#035F9E', color: '#fff', cursor: 'pointer', fontWeight: 500,
}
