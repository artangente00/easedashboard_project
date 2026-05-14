'use client'

import { Users, FileCheck, TrendingUp } from 'lucide-react'
import { useClients } from '@/context/ClientContext'

export default function MetricsPanel() {
  const { clients } = useClients()
  
  const metrics = {
    totalClients: clients.length,
    needsAssessment: clients.filter(c => c.auditStatus === 'Pending' || c.auditStatus === 'Overdue').length,
    averageRiskScore: clients.length > 0 
      ? (clients.reduce((sum, c) => sum + c.riskScore, 0) / clients.length).toFixed(1)
      : '0.0',
  }

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold text-[#0F172A]">Key Metrics</h2>

      <div className="space-y-4">
        <div className="border border-slate-200 rounded-lg p-4 bg-white">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Total Clients</p>
          <p className="text-2xl font-bold text-[#0F172A]">{metrics.totalClients}</p>
        </div>

        <div className="border border-slate-200 rounded-lg p-4 bg-white">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Needs Assessment</p>
          <p className="text-2xl font-bold text-[#0F172A]">{metrics.needsAssessment}</p>
        </div>

        <div className="border border-slate-200 rounded-lg p-4 bg-white">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Avg Risk Score</p>
          <p className="text-2xl font-bold text-[#0F172A]">{metrics.averageRiskScore}/10</p>
        </div>
      </div>
    </div>
  )
}

