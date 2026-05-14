'use client'

export type CCCKpi = { label: string; value: number; color: string }

export function CCCKpiStrip({ kpis }: { kpis: CCCKpi[] }) {
  return (
    <div className="grid grid-cols-4 gap-4">
      {kpis.map(({ label, value, color }) => (
        <div
          key={label}
          className="bg-white border border-[#E5E7EB] rounded-lg px-4 py-3"
          style={{ borderLeft: `3px solid ${color}` }}
        >
          <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider">{label}</p>
          <p className="text-2xl font-bold mt-1" style={{ color }}>{value}</p>
        </div>
      ))}
    </div>
  )
}
