'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd'

interface Lead {
  id: string
  status: string
  priority: string
  full_name: string
  company_name: string
  lead_score: number
  next_follow_up_at: string | null
  proposed_mrr: number | null
  last_activity_at: string | null
}

const KANBAN_COLUMNS = [
  { key: 'LEAD_RECEIVED',  label: 'Lead Received' },
  { key: 'CONTACTED',      label: 'Contacted' },
  { key: 'IN_PROGRESS',    label: 'In Progress' },
  { key: 'PROPOSAL_SENT',  label: 'Proposal Sent' },
  { key: 'NEGOTIATION',    label: 'Negotiation' },
  { key: 'COLD',           label: 'Cold' },
]

const FOOTER_STATUSES = ['CONVERTED', 'NOT_INTERESTED']

const PRIORITY_BADGE: Record<string, React.CSSProperties> = {
  LOW:    { color: '#9CA3AF', fontWeight: 500 },
  MEDIUM: { color: '#4B5563', fontWeight: 500 },
  HIGH:   { color: '#F97316', fontWeight: 600 },
  HOT:    { color: '#DC3545', fontWeight: 600 },
}

export default function LeadsKanban() {
  const router = useRouter()
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/leads?archived=false&per_page=200')
      .then(r => r.json())
      .then(data => {
        setLeads(data.leads || [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const grouped = leads.reduce((acc, lead) => {
    if (!acc[lead.status]) acc[lead.status] = []
    acc[lead.status]!.push(lead)
    return acc
  }, {} as Record<string, Lead[]>)

  const totalMrr = KANBAN_COLUMNS.reduce((sum, col) => {
    const colLeads = grouped[col.key] || []
    return sum + colLeads.reduce((s, l) => s + (l.proposed_mrr || 0), 0)
  }, 0)

  const footerCounts = FOOTER_STATUSES.reduce((acc, s) => {
    acc[s] = (grouped[s] || []).length
    return acc
  }, {} as Record<string, number>)

  const handleDragEnd = async (result: DropResult) => {
    const { draggableId, destination } = result
    if (!destination) return

    const newStatus = destination.droppableId
    const lead = leads.find(l => l.id === draggableId)
    if (!lead || lead.status === newStatus) return

    // Optimistic update
    setLeads(prev => prev.map(l => l.id === draggableId ? { ...l, status: newStatus } : l))

    try {
      const response = await fetch(`/api/leads/${draggableId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, actor_name: 'Current User' }),
      })
      if (!response.ok) {
        // Revert on failure
        setLeads(prev => prev.map(l => l.id === draggableId ? { ...l, status: lead.status } : l))
      }
    } catch {
      setLeads(prev => prev.map(l => l.id === draggableId ? { ...l, status: lead.status } : l))
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '64px 0' }}>
        <div style={{
          width: 40, height: 40, border: '3px solid #E5E7EB',
          borderTopColor: '#035F9E', borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Pipeline MRR Summary */}
      <div style={{
        background: '#1B3A5C', borderRadius: 8, padding: '12px 20px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        color: '#fff',
      }}>
        <span style={{ fontSize: 13, fontWeight: 500, opacity: 0.85 }}>Total Pipeline MRR</span>
        <span style={{ fontSize: 22, fontWeight: 700, color: '#2E75B6' }}>
          ${totalMrr.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}/mo
        </span>
      </div>

      {/* Kanban Board with Drag & Drop */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 8, alignItems: 'flex-start' }}>
          {KANBAN_COLUMNS.map(col => {
            const colLeads = grouped[col.key] || []
            const colMrr = colLeads.reduce((s, l) => s + (l.proposed_mrr || 0), 0)

            return (
              <div
                key={col.key}
                style={{
                  minWidth: 220, maxWidth: 240, flex: '0 0 220px',
                  background: '#F9FAFB', borderRadius: 8,
                  border: '1px solid #E5E7EB',
                  overflow: 'hidden',
                  display: 'flex', flexDirection: 'column',
                }}
              >
                {/* Column Header */}
                <div style={{
                  borderTop: '3px solid #1B3A5C',
                  padding: '10px 14px',
                  background: '#fff',
                  borderBottom: '1px solid #E5E7EB',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: colMrr > 0 ? 4 : 0 }}>
                    <span style={{ fontWeight: 600, fontSize: 13, color: '#374151' }}>{col.label}</span>
                    <span style={{
                      background: '#1B3A5C', color: '#fff',
                      borderRadius: 12, padding: '1px 8px', fontSize: 11, fontWeight: 600,
                    }}>
                      {colLeads.length}
                    </span>
                  </div>
                  {colMrr > 0 && (
                    <div style={{ fontSize: 11, color: '#16A34A', fontWeight: 500 }}>
                      ${colMrr.toLocaleString()}/mo
                    </div>
                  )}
                </div>

                {/* Droppable Column */}
                <Droppable droppableId={col.key}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      style={{
                        display: 'flex', flexDirection: 'column', gap: 8,
                        padding: 10, overflowY: 'auto', maxHeight: 540, minHeight: 60,
                        background: snapshot.isDraggingOver ? '#EFF6FF' : undefined,
                        transition: 'background 0.2s',
                      }}
                    >
                      {colLeads.length === 0 && !snapshot.isDraggingOver ? (
                        <div style={{ textAlign: 'center', padding: '24px 0', color: '#9CA3AF', fontSize: 12 }}>
                          No leads
                        </div>
                      ) : colLeads.map((lead, index) => {
                        const now = new Date()
                        const followUp = lead.next_follow_up_at ? new Date(lead.next_follow_up_at) : null
                        const followUpOverdue = followUp && followUp < now
                        const isStale = lead.last_activity_at && (now.getTime() - new Date(lead.last_activity_at).getTime()) > 30 * 86400000

                        return (
                          <Draggable key={lead.id} draggableId={lead.id} index={index}>
                            {(dragProvided, dragSnapshot) => (
                              <div
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                {...dragProvided.dragHandleProps}
                                onClick={() => !dragSnapshot.isDragging && router.push(`/leads/${lead.id}`)}
                                style={{
                                  background: '#fff', borderRadius: 6, padding: 12,
                                  border: `1px solid ${dragSnapshot.isDragging ? '#2E75B6' : '#E5E7EB'}`,
                                  cursor: dragSnapshot.isDragging ? 'grabbing' : 'pointer',
                                  boxShadow: dragSnapshot.isDragging
                                    ? '0 4px 16px rgba(0,0,0,0.15)'
                                    : '0 1px 2px rgba(0,0,0,0.05)',
                                  transition: dragSnapshot.isDragging ? 'none' : 'box-shadow 0.15s, border-color 0.15s',
                                  ...dragProvided.draggableProps.style,
                                }}
                              >
                                {/* Company + Contact */}
                                <div style={{ fontWeight: 700, fontSize: 13, color: '#0F172A', marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {lead.company_name || '—'}
                                </div>
                                <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {lead.full_name}
                                </div>

                                {/* Priority + MRR row */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                                  <span style={{ fontSize: 11, textTransform: 'uppercase' as const, ...(PRIORITY_BADGE[lead.priority] || PRIORITY_BADGE.MEDIUM) }}>
                                    {lead.priority}
                                  </span>
                                  {lead.proposed_mrr != null && lead.proposed_mrr > 0 && (
                                    <span style={{ fontSize: 11, fontWeight: 600, color: '#16A34A' }}>
                                      ${lead.proposed_mrr.toLocaleString()}/mo
                                    </span>
                                  )}
                                  {isStale && (
                                    <span style={{ fontSize: 10, color: '#F97316', fontWeight: 500 }}>30d+</span>
                                  )}
                                </div>

                                {/* Follow-up + Score row */}
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11 }}>
                                  {followUp ? (
                                    <span style={{ color: followUpOverdue ? '#DC3545' : '#16A34A', fontWeight: 500 }}>
                                      {followUpOverdue ? '⚠ ' : '✓ '}
                                      {followUp.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                    </span>
                                  ) : (
                                    <span style={{ color: '#9CA3AF' }}>No follow-up</span>
                                  )}
                                  <span style={{ background: '#F3F4F6', color: '#374151', borderRadius: 4, padding: '1px 6px', fontWeight: 500 }}>
                                    {lead.lead_score}
                                  </span>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        )
                      })}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            )
          })}
        </div>
      </DragDropContext>

      {/* Footer: Converted / Not Interested counts */}
      <div style={{
        display: 'flex', gap: 12, padding: '10px 16px',
        background: '#fff', borderRadius: 8, border: '1px solid #E5E7EB',
        fontSize: 13, color: '#6B7280',
      }}>
        <span style={{ color: '#6B7280' }}>Excluded from board:</span>
        <span style={{ color: '#16A34A', fontWeight: 500 }}>
          ✓ Converted: {footerCounts['CONVERTED'] || 0}
        </span>
        <span style={{ color: '#DC3545', fontWeight: 500 }}>
          ✗ Not Interested: {footerCounts['NOT_INTERESTED'] || 0}
        </span>
      </div>
    </div>
  )
}
