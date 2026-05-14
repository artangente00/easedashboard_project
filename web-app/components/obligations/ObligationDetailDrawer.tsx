'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import {
  X, CheckCircle, Clock, Upload, ArrowRight, FileText,
  AlertTriangle, Paperclip, ChevronDown,
} from 'lucide-react'
import { api } from '@/lib/api-client'

interface Obligation {
  id: string
  obligation_type: string
  obligation_name: string
  description?: string
  frequency?: string
  due_date?: string
  compliance_status: string
  cost?: number
  responsible_party?: string
  is_recurring?: boolean
  source?: string
  evidence_required?: boolean
  state?: string
}

interface TimelineEvent {
  id: string
  event_type: 'status_change' | 'fulfillment' | 'evidence_upload'
  created_at: string
  old_status?: string
  new_status?: string
  reason?: string
  changed_by_name?: string
  notes?: string
  completed_by_name?: string
  file_name?: string
  uploaded_by_name?: string
}

interface Evidence {
  id: string
  file_name: string
  file_url: string
  file_size?: number
  mime_type?: string
  uploaded_by_name?: string
  created_at: string
  notes?: string
}

const VALID_STATUSES = [
  'Not Started', 'In Progress', 'Under Review', 'Compliant',
  'Non-Compliant', 'Waived', 'Deferred',
]

const STATUS_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  'Compliant':      { bg: 'bg-green-50',  text: 'text-green-700',  dot: 'bg-green-500' },
  'In Progress':    { bg: 'bg-yellow-50', text: 'text-yellow-700', dot: 'bg-yellow-500' },
  'Not Started':    { bg: 'bg-gray-50',   text: 'text-gray-600',   dot: 'bg-gray-400' },
  'Under Review':   { bg: 'bg-blue-50',   text: 'text-blue-700',   dot: 'bg-blue-500' },
  'Non-Compliant':  { bg: 'bg-red-50',    text: 'text-red-700',    dot: 'bg-red-500' },
  'Waived':         { bg: 'bg-purple-50', text: 'text-purple-700', dot: 'bg-purple-500' },
  'Deferred':       { bg: 'bg-orange-50', text: 'text-orange-700', dot: 'bg-orange-500' },
}

function fmt(d?: string) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function fmtTime(d?: string) {
  if (!d) return ''
  return new Date(d).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  })
}

function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000)
    return () => clearTimeout(t)
  }, [onClose])

  return (
    <div className={`fixed top-4 right-4 z-[60] px-4 py-3 rounded-md shadow-lg text-sm font-medium ${
      type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'
    }`}>
      {message}
    </div>
  )
}

export default function ObligationDetailDrawer({
  obligation,
  onClose,
  onUpdate,
}: {
  obligation: Obligation
  onClose: () => void
  onUpdate: () => void
}) {
  const [status, setStatus] = useState(obligation.compliance_status || 'Not Started')
  const [statusUpdating, setStatusUpdating] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [timeline, setTimeline] = useState<TimelineEvent[]>([])
  const [timelineLoading, setTimelineLoading] = useState(false)
  const [evidence, setEvidence] = useState<Evidence[]>([])
  const [evidenceLoading, setEvidenceLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const sc = STATUS_COLORS[status] ?? { bg: 'bg-gray-50', text: 'text-gray-600', dot: 'bg-gray-400' }
  const isOverdue = obligation.due_date && !['Compliant', 'Waived'].includes(status) && new Date(obligation.due_date) < new Date()

  const loadTimeline = useCallback(async () => {
    setTimelineLoading(true)
    try {
      const data = await api.get<any>(`/obligations/${obligation.id}/history`)
      setTimeline(data.timeline || [])
    } catch {
      setTimeline([])
    } finally {
      setTimelineLoading(false)
    }
  }, [obligation.id])

  const loadEvidence = useCallback(async () => {
    setEvidenceLoading(true)
    try {
      const data = await api.get<any>(`/obligations/${obligation.id}/evidence`)
      setEvidence(Array.isArray(data) ? data : (data.items || data.evidence || []))
    } catch {
      setEvidence([])
    } finally {
      setEvidenceLoading(false)
    }
  }, [obligation.id])

  useEffect(() => {
    loadTimeline()
    loadEvidence()
  }, [loadTimeline, loadEvidence])

  const handleStatusChange = async (newStatus: string) => {
    if (newStatus === status) return
    setStatusUpdating(true)
    try {
      await fetch(`/api/obligations/${obligation.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      setStatus(newStatus)
      setToast({ message: `Status updated to ${newStatus}`, type: 'success' })
      onUpdate()
      loadTimeline()
    } catch {
      setToast({ message: 'Failed to update status', type: 'error' })
    } finally {
      setStatusUpdating(false)
    }
  }

  const handleComplete = async () => {
    setCompleting(true)
    try {
      const res = await fetch(`/api/obligations/${obligation.id}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      if (!res.ok) {
        const data = await res.json()
        if (res.status === 422) {
          setToast({ message: data.error || 'Evidence is required before marking complete', type: 'error' })
          return
        }
        throw new Error(data.error || 'Failed to complete')
      }
      setStatus('Compliant')
      setToast({ message: 'Obligation marked as Compliant', type: 'success' })
      onUpdate()
      loadTimeline()
    } catch {
      setToast({ message: 'Failed to mark obligation complete', type: 'error' })
    } finally {
      setCompleting(false)
    }
  }

  const handleFileUpload = async (file: File) => {
    setUploading(true)
    try {
      const presignedRes = await fetch(`/api/obligations/${obligation.id}/evidence/presigned`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file_name: file.name, content_type: file.type }),
      })
      if (!presignedRes.ok) throw new Error('Failed to get upload URL')
      const { upload_url, file_key } = await presignedRes.json()

      await fetch(upload_url, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      })

      await fetch(`/api/obligations/${obligation.id}/evidence`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_name: file.name,
          file_url: file_key,
          file_size: file.size,
          mime_type: file.type,
        }),
      })

      setToast({ message: `Uploaded ${file.name}`, type: 'success' })
      loadEvidence()
      loadTimeline()
    } catch {
      setToast({ message: 'Failed to upload evidence', type: 'error' })
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const canComplete = status !== 'Compliant' && (!obligation.evidence_required || evidence.length > 0)

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 w-[480px] bg-white shadow-2xl border-l border-gray-200 z-50 flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 text-sm truncate">{obligation.obligation_name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${sc.bg} ${sc.text}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                {status}
              </span>
              {obligation.state && <span className="text-xs text-gray-400">{obligation.state}</span>}
              {obligation.obligation_type && <span className="text-xs text-gray-400">{obligation.obligation_type}</span>}
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 ml-2 flex-shrink-0">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Details */}
          <div>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-gray-100">
                {obligation.due_date && (
                  <tr>
                    <td className="py-2 pr-4 text-xs text-gray-400 w-32">Due Date</td>
                    <td className="py-2">
                      <span className={`text-xs ${isOverdue ? 'text-red-600 font-medium' : 'text-gray-700'}`}>
                        {fmt(obligation.due_date)}
                        {isOverdue && ` (${Math.abs(Math.ceil((new Date(obligation.due_date).getTime() - Date.now()) / 86400000))}d overdue)`}
                      </span>
                    </td>
                  </tr>
                )}
                {obligation.frequency && (
                  <tr>
                    <td className="py-2 pr-4 text-xs text-gray-400 w-32">Frequency</td>
                    <td className="py-2 text-xs text-gray-700">{obligation.frequency}</td>
                  </tr>
                )}
                {obligation.responsible_party && (
                  <tr>
                    <td className="py-2 pr-4 text-xs text-gray-400 w-32">Responsible</td>
                    <td className="py-2 text-xs text-gray-700">{obligation.responsible_party}</td>
                  </tr>
                )}
                {obligation.cost != null && obligation.cost > 0 && (
                  <tr>
                    <td className="py-2 pr-4 text-xs text-gray-400 w-32">Cost</td>
                    <td className="py-2 text-xs text-gray-700">${obligation.cost.toLocaleString()}</td>
                  </tr>
                )}
                {obligation.description && (
                  <tr>
                    <td className="py-2 pr-4 text-xs text-gray-400 w-32">Description</td>
                    <td className="py-2 text-xs text-gray-700 leading-relaxed">{obligation.description}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Status change */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Change Status</p>
            <div className="flex items-center gap-2">
              <select
                value={status}
                onChange={e => handleStatusChange(e.target.value)}
                disabled={statusUpdating}
                className="flex-1 text-xs border border-gray-200 rounded-md px-2 py-1.5 bg-white text-gray-700 outline-none"
                style={{ opacity: statusUpdating ? 0.5 : 1 }}
              >
                {VALID_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <button
                onClick={handleComplete}
                disabled={!canComplete || completing}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  canComplete && !completing
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                <CheckCircle size={12} />
                {completing ? 'Completing...' : 'Mark Complete'}
              </button>
            </div>
            {obligation.evidence_required && evidence.length === 0 && status !== 'Compliant' && (
              <p className="text-xs text-amber-600 mt-1.5 flex items-center gap-1">
                <AlertTriangle size={10} />Evidence must be uploaded before marking complete
              </p>
            )}
          </div>

          {/* Evidence upload */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Paperclip size={10} />Evidence Documents
            </p>
            <div
              className="border border-dashed border-gray-300 rounded-md px-4 py-3 text-center cursor-pointer hover:border-[#035F9E] hover:bg-blue-50/30 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} className="mx-auto text-gray-400 mb-1" />
              <p className="text-xs text-gray-500">
                {uploading ? 'Uploading...' : 'Click to upload evidence'}
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={e => {
                const file = e.target.files?.[0]
                if (file) handleFileUpload(file)
              }}
            />
            {evidenceLoading ? (
              <div className="flex justify-center py-3">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#035F9E]" />
              </div>
            ) : evidence.length > 0 ? (
              <div className="mt-2 space-y-1.5">
                {evidence.map(ev => (
                  <div key={ev.id} className="flex items-center gap-2 bg-gray-50 rounded-md px-3 py-2 border border-gray-100">
                    <FileText size={14} className="text-gray-400 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-800 font-medium truncate">{ev.file_name}</p>
                      <p className="text-xs text-gray-400">
                        {fmt(ev.created_at)}
                        {ev.uploaded_by_name && ` by ${ev.uploaded_by_name}`}
                        {ev.file_size && ` \u00b7 ${(ev.file_size / 1024).toFixed(0)} KB`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400 mt-2">No evidence uploaded yet</p>
            )}
          </div>

          {/* Timeline */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Clock size={10} />Activity Timeline
            </p>
            {timelineLoading ? (
              <div className="flex justify-center py-3">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#035F9E]" />
              </div>
            ) : timeline.length === 0 ? (
              <p className="text-xs text-gray-400 py-2">No activity yet</p>
            ) : (
              <div className="space-y-0">
                {timeline.map((event, idx) => (
                  <div key={event.id} className="flex gap-3 pb-3">
                    <div className="flex flex-col items-center">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                        event.event_type === 'status_change' ? 'bg-blue-100' :
                        event.event_type === 'fulfillment' ? 'bg-green-100' : 'bg-gray-100'
                      }`}>
                        {event.event_type === 'status_change' && <ArrowRight size={10} className="text-blue-600" />}
                        {event.event_type === 'fulfillment' && <CheckCircle size={10} className="text-green-600" />}
                        {event.event_type === 'evidence_upload' && <Paperclip size={10} className="text-gray-600" />}
                      </div>
                      {idx < timeline.length - 1 && <div className="w-px flex-1 bg-gray-200 mt-1" />}
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <p className="text-xs text-gray-800">
                        {event.event_type === 'status_change' && (
                          <>Status changed{event.old_status ? ` from ${event.old_status}` : ''} to <span className="font-medium">{event.new_status}</span></>
                        )}
                        {event.event_type === 'fulfillment' && (
                          <><span className="font-medium">Marked complete</span>{event.completed_by_name && ` by ${event.completed_by_name}`}</>
                        )}
                        {event.event_type === 'evidence_upload' && (
                          <>Evidence uploaded: <span className="font-medium">{event.file_name}</span>{event.uploaded_by_name && ` by ${event.uploaded_by_name}`}</>
                        )}
                      </p>
                      {(event.reason || event.notes) && (
                        <p className="text-xs text-gray-400 mt-0.5">{event.reason || event.notes}</p>
                      )}
                      <p className="text-xs text-gray-300 mt-0.5">{fmtTime(event.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-xs text-gray-500 hover:text-gray-700"
          >
            Close
          </button>
        </div>
      </div>
    </>
  )
}
