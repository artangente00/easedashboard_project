interface StatusBadgeProps {
  status: string
  className?: string
}

const STATUS_MAP: Record<string, string> = {
  // License statuses
  'approved': 'ease-badge-active',
  'approved-active': 'ease-badge-active',
  'active': 'ease-badge-active',
  'expired': 'ease-badge-critical',
  'revoked': 'ease-badge-critical',
  'suspended': 'ease-badge-critical',
  'terminated': 'ease-badge-critical',
  'pending': 'ease-badge-pending',
  'in_progress': 'ease-badge-pending',
  'approved-inactive': 'ease-badge-inactive',
  'inactive': 'ease-badge-inactive',
  // Task/ticket statuses
  'completed': 'ease-badge-active',
  'done': 'ease-badge-active',
  'open': 'ease-badge-pending',
  'new': 'ease-badge-pending',
  'urgent': 'ease-badge-critical',
  'resolved': 'ease-badge-inactive',
  'closed': 'ease-badge-inactive',
  'overdue': 'ease-badge-critical',
  // MCR
  'accepted': 'ease-badge-active',
  'filed_pending_acceptance': 'ease-badge-pending',
  'awaiting_client_confirmation': 'ease-badge-warning',
  'rejected': 'ease-badge-critical',
  'not_started': 'ease-badge-inactive',
}

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const key = status?.toLowerCase().replace(/\s+/g, '_') || ''
  const cls = STATUS_MAP[key] || 'ease-badge-inactive'
  const label = status?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || '—'
  return <span className={`${cls} ${className}`}>{label}</span>
}
