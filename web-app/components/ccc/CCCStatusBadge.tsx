import { normalizeStatus, daysUntil, fmt } from './helpers'

export function StatusBadge({ status }: { status: string }) {
  const norm = normalizeStatus(status)
  const cfg: Record<string, { dot: string; text: string; label: string }> = {
    ACTIVE:             { dot: 'bg-[#16A34A]', text: 'text-[#16A34A]', label: 'Active' },
    APPROVED_DEFICIENT: { dot: 'bg-[#F97316]', text: 'text-[#F97316]', label: 'Approved - Deficient' },
    PENDING:            { dot: 'bg-[#FBBF24]', text: 'text-[#FBBF24]', label: 'Pending' },
    PENDING_DEFICIENT:  { dot: 'bg-[#F97316]', text: 'text-[#F97316]', label: 'Pending - Deficient' },
    EXPIRED:            { dot: 'bg-[#DC3545]', text: 'text-[#DC3545]', label: 'Expired' },
    REVOKED:            { dot: 'bg-[#DC3545]', text: 'text-[#DC3545]', label: 'Revoked' },
    SURRENDERED:        { dot: 'bg-gray-400',  text: 'text-gray-500',  label: 'Surrendered' },
    SUSPENDED:          { dot: 'bg-[#DC3545]', text: 'text-[#DC3545]', label: 'Suspended' },
    WITHDRAWN:          { dot: 'bg-gray-400',  text: 'text-gray-500',  label: 'Withdrawn' },
    DENIED:             { dot: 'bg-[#DC3545]', text: 'text-[#DC3545]', label: 'Denied' },
    OTHER:              { dot: 'bg-gray-300',  text: 'text-gray-500',  label: status },
  }
  const fallback = { dot: 'bg-gray-300', text: 'text-gray-500', label: status }
  const c = cfg[norm] ?? fallback
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${c.dot}`} />
      <span className={`text-xs ${c.text}`}>{c.label}</span>
    </span>
  )
}

export function DateCell({ date, warn = false }: { date?: string; warn?: boolean }) {
  if (!date) return <span className="text-gray-300 text-xs">—</span>
  const d = daysUntil(date)
  const clr = d === null ? 'text-gray-500' : d < 0 ? 'text-[#DC3545] font-medium' : d <= 30 ? 'text-[#F97316] font-medium' : d <= 90 ? 'text-[#FBBF24]' : 'text-gray-500'
  return (
    <div className="leading-tight">
      <div className={`text-xs ${warn && d !== null && d <= 90 ? clr : 'text-gray-500'}`}>{fmt(date)}</div>
      {warn && d !== null && d <= 90 && <div className={`text-xs ${clr}`}>{d < 0 ? `${Math.abs(d)}d overdue` : `${d}d`}</div>}
    </div>
  )
}

export function Spinner() { return <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#035F9E]" /> }
