'use client'

import { useState } from 'react'
import ComplianceCalendar from '@/components/calendar/ComplianceCalendar'
import CalendarEventModal from '@/components/calendar/CalendarEventModal'
import EventDetailModal from '@/components/calendar/EventDetailModal'
import { CalendarEvent } from '@/components/calendar/calendarUtils'
import ClientTabHeader from './ClientTabHeader'

interface ClientCalendarViewProps {
  clientId: string
}

export default function ClientCalendarView({ clientId }: ClientCalendarViewProps) {
  const [showModal, setShowModal] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [microsoftConnected, setMicrosoftConnected] = useState(false)
  const [detailEvent, setDetailEvent] = useState<CalendarEvent | null>(null)
  const [editEvent, setEditEvent] = useState<CalendarEvent | null>(null)

  return (
    <div className="w-full">
      <ClientTabHeader
        title="Calendar"
        subtitle="Compliance events and deadlines for this client"
      />
      <div style={{ padding: 24 }}>
      <ComplianceCalendar
        key={refreshKey}
        clientId={clientId}
        onAddEvent={() => setShowModal(true)}
        onMicrosoftStatusChange={setMicrosoftConnected}
        onEventClick={(event) => setDetailEvent(event)}
      />

      {showModal && (
        <CalendarEventModal
          clientId={clientId}
          onClose={() => setShowModal(false)}
          onSaved={() => setRefreshKey(k => k + 1)}
          microsoftConnected={microsoftConnected}
        />
      )}

      {detailEvent && (
        <EventDetailModal
          event={detailEvent}
          onClose={() => setDetailEvent(null)}
          onEdit={(ev) => { setDetailEvent(null); setEditEvent(ev) }}
          onDelete={() => { setDetailEvent(null); setRefreshKey(k => k + 1) }}
          microsoftConnected={microsoftConnected}
        />
      )}

      {editEvent && (
        <CalendarEventModal
          mode="edit"
          event={editEvent}
          clientId={clientId}
          onClose={() => setEditEvent(null)}
          onSaved={() => { setEditEvent(null); setRefreshKey(k => k + 1) }}
          microsoftConnected={microsoftConnected}
        />
      )}
      </div>
    </div>
  )
}
