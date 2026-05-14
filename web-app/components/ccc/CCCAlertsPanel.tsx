'use client'

import { AlertTriangle, CheckCircle } from 'lucide-react'
import { License } from './types'
import { Spinner } from './CCCStatusBadge'

interface CCCAlertsPanelProps {
  loading: boolean
  clientId?: string
  overdue: License[]
  deficient: License[]
  renewSoon: License[]
  noAgent: License[]
  pending: License[]
}

export function CCCAlertsPanel({
  loading, clientId, overdue, deficient, renewSoon, noAgent, pending,
}: CCCAlertsPanelProps) {
  return (
    <div className="w-64 flex-shrink-0 border-l border-[#E5E7EB] bg-white flex flex-col">
      <div className="px-4 py-3 border-b border-[#E5E7EB]">
        <h2 className="text-xs font-semibold text-[#374151] uppercase tracking-wider">Alerts</h2>
      </div>
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex justify-center py-6"><Spinner /></div>
        ) : (() => {
          const items: { urgent: boolean; icon: React.ReactNode; label: string; sub: string; cta: string }[] = []
          if (overdue.length > 0) items.push({ urgent: true, icon: <AlertTriangle size={12} className="text-[#DC3545] flex-shrink-0 mt-0.5" />, label: `${overdue.length} renewal${overdue.length > 1 ? 's' : ''} overdue`, sub: overdue.slice(0, 2).map(l => clientId ? l.state : `${l.client_name} · ${l.state}`).join(', '), cta: 'Renew now' })
          if (deficient.length > 0) items.push({ urgent: true, icon: <AlertTriangle size={12} className="text-[#F97316] flex-shrink-0 mt-0.5" />, label: `${deficient.length} deficient license${deficient.length > 1 ? 's' : ''}`, sub: deficient.slice(0, 2).map(l => clientId ? `${l.state} · ${l.license_name_type || ''}` : `${l.client_name} · ${l.state}`).join(', '), cta: 'Review' })
          if (renewSoon.length > 0) items.push({ urgent: false, icon: <AlertTriangle size={12} className="text-[#FBBF24] flex-shrink-0 mt-0.5" />, label: `${renewSoon.length} renewing within 60 days`, sub: renewSoon.slice(0, 2).map(l => clientId ? l.state : `${l.client_name} · ${l.state}`).join(', '), cta: 'Review' })
          if (noAgent.length > 0) {
            // Count UNIQUE states the client is licensed in that lack a
            // registered agent. Without this dedup, "50 states missing
            // reg. agent" reads like "all 50 US states" when in reality
            // it's a count of licenses (a client can have multiple in
            // one state). New copy: "X licensed states missing reg.
            // agent" makes the scope explicit (F-029).
            const noAgentStates = [...new Set(noAgent.map(l => l.state))]
            items.push({
              urgent: false,
              icon: <AlertTriangle size={12} className="text-[#FBBF24] flex-shrink-0 mt-0.5" />,
              label: `${noAgentStates.length} licensed state${noAgentStates.length > 1 ? 's' : ''} missing reg. agent`,
              sub: noAgentStates.slice(0, 5).join(', '),
              cta: 'Assign',
            })
          }
          if (pending.length > 0) items.push({ urgent: false, icon: <div className="w-3 h-3 rounded-full bg-[#035F9E] flex-shrink-0 mt-0.5" />, label: `${pending.length} application${pending.length > 1 ? 's' : ''} in progress`, sub: pending.slice(0, 2).map(l => clientId ? l.state : `${l.client_name} · ${l.state}`).join(', '), cta: 'View' })
          if (items.length === 0) return (
            <div className="flex flex-col items-center py-8 px-4 text-center">
              <CheckCircle size={20} className="text-[#16A34A] mb-2" />
              <p className="text-xs font-medium text-[#6B7280]">All clear</p>
              <p className="text-xs text-[#9CA3AF] mt-0.5">No active alerts</p>
            </div>
          )
          return items.map((item, i) => (
            <div key={i} className={`px-4 py-3 border-b border-[#F3F4F6] hover:bg-[#F9FAFB] ${item.urgent ? 'border-l-2 border-l-[#DC3545]' : ''}`}>
              <div className="flex items-start gap-2">
                {item.icon}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#1F2937] leading-snug">{item.label}</p>
                  <p className="text-xs text-[#9CA3AF] mt-0.5 truncate">{item.sub}</p>
                </div>
              </div>
              <button className="mt-1.5 text-xs text-[#035F9E] hover:text-[#1B3A5C]">{item.cta} →</button>
            </div>
          ))
        })()}
      </div>
    </div>
  )
}
