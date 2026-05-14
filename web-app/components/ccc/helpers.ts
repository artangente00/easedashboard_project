export function daysUntil(d?: string) {
  if (!d) return null
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000)
}

export function fmt(d?: string) {
  if (!d) return null
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function normalizeStatus(s: string) {
  const u = (s || '').toUpperCase()
  if (u.startsWith('APPROVED') && u.includes('DEFICIENT')) return 'APPROVED_DEFICIENT'
  if (u.startsWith('APPROVED') || u === 'ACTIVE') return 'ACTIVE'
  if (u.startsWith('PENDING') && u.includes('DEFICIENT')) return 'PENDING_DEFICIENT'
  if (u.startsWith('PENDING')) return 'PENDING'
  if (u === 'EXPIRED') return 'EXPIRED'
  if (u === 'REVOKED') return 'REVOKED'
  if (u === 'SURRENDERED') return 'SURRENDERED'
  if (u === 'SUSPENDED') return 'SUSPENDED'
  if (u === 'WITHDRAWN') return 'WITHDRAWN'
  if (u === 'DENIED') return 'DENIED'
  return 'OTHER'
}

export const PRIORITY_FALLBACK = { bg: 'bg-yellow-50', text: 'text-yellow-700', dot: 'bg-yellow-500' } as const
export const PRIORITY_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  P1: { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500' },
  P2: { bg: 'bg-orange-50', text: 'text-orange-700', dot: 'bg-orange-500' },
  P3: PRIORITY_FALLBACK,
}

export const STATUS_FALLBACK = { bg: 'bg-gray-50', text: 'text-gray-600', dot: 'bg-gray-400' } as const
export const STATUS_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  'Compliant':      { bg: 'bg-green-50',  text: 'text-green-700',  dot: 'bg-green-500' },
  'Completed':      { bg: 'bg-green-50',  text: 'text-green-700',  dot: 'bg-green-500' },
  'Accepted':       { bg: 'bg-green-50',  text: 'text-green-700',  dot: 'bg-green-500' },
  'Submitted':      { bg: 'bg-blue-50',   text: 'text-blue-700',   dot: 'bg-blue-500' },
  'Filed':          { bg: 'bg-blue-50',   text: 'text-blue-700',   dot: 'bg-blue-500' },
  'Under Review':   { bg: 'bg-blue-50',   text: 'text-blue-700',   dot: 'bg-blue-500' },
  'In Progress':    { bg: 'bg-yellow-50', text: 'text-yellow-700', dot: 'bg-yellow-500' },
  'Not Started':    { bg: 'bg-gray-50',   text: 'text-gray-600',   dot: 'bg-gray-400' },
  'Non-Compliant':  { bg: 'bg-red-50',    text: 'text-red-700',    dot: 'bg-red-500' },
  'Waived':         { bg: 'bg-purple-50', text: 'text-purple-700', dot: 'bg-purple-500' },
  'Deferred':       { bg: 'bg-orange-50', text: 'text-orange-700', dot: 'bg-orange-500' },
}

export const TABS = ['License List', 'MLO Roster', 'MCR & State Filings', 'Bonds', 'Registered Agents', 'DBA List', 'Filings', 'Activity Log', 'Emails']

export const FILING_LABELS: Record<string, string> = {
  registered_agent: 'Registered Agent', corp_annual_report: 'Corp Annual Report',
  llc_annual_report: 'LLC Annual Report', dba_trade_name: 'DBA / Trade Name',
  amendment: 'Amendment', change_of_agent: 'Change of Agent',
  foreign_qualification: 'Foreign Qualification', reinstatement: 'Reinstatement',
  certificate_of_good_standing: 'Certificate', miscellaneous: 'Miscellaneous',
  dissolution: 'Dissolution', withdrawal: 'Withdrawal', conversion: 'Conversion',
}

export const FILING_STATUS_BADGES: Record<string, { label: string; bg: string; color: string }> = {
  pending_approval: { label: 'Pending Approval', bg: '#FFF3CD', color: '#856404' },
  pending_invoice: { label: 'Pending Invoice', bg: '#FFF3CD', color: '#856404' },
  invoice_sent: { label: 'Invoice Sent', bg: '#CCE5FF', color: '#004085' },
  paid: { label: 'Paid', bg: '#D4EDDA', color: '#155724' },
  ready_to_file: { label: 'Ready to File', bg: '#D4EDDA', color: '#155724' },
  assigned: { label: 'Assigned', bg: '#CCE5FF', color: '#004085' },
  in_progress: { label: 'In Progress', bg: '#CCE5FF', color: '#004085' },
  submitted_to_state: { label: 'Submitted', bg: '#E2D9F3', color: '#563D7C' },
  completed: { label: 'Completed', bg: '#D4EDDA', color: '#155724' },
  on_hold: { label: 'On Hold', bg: '#F8F9FA', color: '#6C757D' },
  overdue: { label: 'Overdue', bg: '#F8D7DA', color: '#721C24' },
}
