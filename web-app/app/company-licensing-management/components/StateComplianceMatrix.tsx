"use client"
import { useState } from "react"
import {
  CheckCircle2, AlertTriangle, XCircle, RefreshCw, MoreHorizontal, ChevronDown, ChevronUp,
} from "lucide-react"
import type { StateStatus } from "./InteractiveUSMap"

// ── Types ──────────────────────────────────────────────────────────────────

export interface LicenseRecord {
  id: string
  client_id: string
  state: string
  license_name_type: string
  license_number: string
  status: string
  effective_date: string | null
  expires_date: string | null
  ease_ra: boolean
  renewal_status: string | null
  ra_owner: string | null
  ra_status: string | null
  dbas: number
  risk: string | null
}

interface Props {
  licenses: LicenseRecord[]
  selectedState?: string | null
  onStateSelect?: (state: string | null) => void
}

// ── Shared Utility — exported for EntityManagerClient map coloring ──────────

/**
 * Compute worst-case StateStatus for every state present in the license list.
 * Rules (descending priority):
 *   critical  — any license Expired OR risk=Critical
 *   warning   — any license expiring <90d OR risk=Medium
 *   pending   — any license status=Pending (and nothing worse)
 *   compliant — everything else
 */
export function computeStateStatuses(
  licenses: LicenseRecord[]
): Record<string, StateStatus> {
  const byState = groupByState(licenses)
  const result: Record<string, StateStatus> = {}

  for (const [state, group] of Object.entries(byState)) {
    result[state] = worstCaseStatus(group)
  }
  return result
}

// ── Internal helpers ───────────────────────────────────────────────────────

function groupByState(licenses: LicenseRecord[]): Record<string, LicenseRecord[]> {
  return licenses.reduce<Record<string, LicenseRecord[]>>((acc, lic) => {
    if (!acc[lic.state]) acc[lic.state] = []
    acc[lic.state]!.push(lic)
    return acc
  }, {})
}

function daysUntil(dateStr: string | null): number {
  if (!dateStr) return 999
  return (new Date(dateStr).getTime() - Date.now()) / 86_400_000
}

function worstCaseStatus(group: LicenseRecord[]): StateStatus {
  let worst: StateStatus = "compliant"
  const priority: Record<StateStatus, number> = {
    critical: 4, warning: 3, pending: 2, compliant: 1, none: 0,
  }
  const raise = (s: StateStatus) => {
    if (priority[s] > priority[worst]) worst = s
  }
  for (const lic of group) {
    const days = daysUntil(lic.expires_date)
    if (lic.status === "Expired" || lic.risk === "Critical") { raise("critical"); break }
    if (days < 90 || lic.risk === "Medium") raise("warning")
    else if (lic.status === "Pending") raise("pending")
  }
  return worst
}

/** State-level RA: any ease_ra wins; else External; else None */
function stateRAStatus(group: LicenseRecord[]): { ease_ra: boolean; ra_status: string | null; ra_owner: string | null } {
  if (group.some((l) => l.ease_ra)) {
    const rep = group.find((l) => l.ease_ra)!
    return { ease_ra: true, ra_status: rep.ra_status, ra_owner: rep.ra_owner }
  }
  if (group.some((l) => l.ra_status === "External")) {
    const rep = group.find((l) => l.ra_status === "External")!
    return { ease_ra: false, ra_status: "External", ra_owner: rep.ra_owner }
  }
  return { ease_ra: false, ra_status: group[0]?.ra_status ?? null, ra_owner: group[0]?.ra_owner ?? null }
}

function getExpiryStatus(expiresDate: string | null) {
  const days = daysUntil(expiresDate)
  if (days < 0) return "critical" as const
  if (days < 90) return "warning" as const
  return "compliant" as const
}

const STATUS_COLORS: Record<string, { bg: string; label: string }> = {
  Active:   { bg: "#16A34A", label: "Active" },
  Expired:  { bg: "#DC2626", label: "Expired" },
  Pending:  { bg: "#035F9E", label: "Pending" },
  Inactive: { bg: "#6B7280", label: "Inactive" },
}

function fmt(d: string | null) {
  if (!d) return null
  return new Date(d).toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" })
}

// ── Sub-components ─────────────────────────────────────────────────────────

/**
 * Shows all NMLS licenses for a state, stacked.
 * If there are >2, collapses extras behind a "+N more" toggle.
 */
function LicensesInStateCell({ group }: { group: LicenseRecord[] }) {
  const [expanded, setExpanded] = useState(false)
  const INITIAL_SHOW = 2
  const visible = expanded ? group : group.slice(0, INITIAL_SHOW)
  const overflow = group.length - INITIAL_SHOW

  return (
    <div className="space-y-2">
      {visible.map((lic) => {
        const expStatus = getExpiryStatus(lic.expires_date)
        const base = STATUS_COLORS[lic.status] ?? { bg: "#6B7280", label: lic.status }
        // Override Active color if expiring soon
        const bg = lic.status === "Active" && expStatus === "warning" ? "#D97706"
          : lic.status === "Active" && expStatus === "critical" ? "#DC2626"
          : base.bg
        const label = lic.status === "Active" && expStatus === "warning" ? "Expiring"
          : lic.status === "Active" && expStatus === "critical" ? "Expired"
          : base.label

        return (
          <div key={lic.id} className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* License type — truncated, tooltip via title */}
              <span
                className="text-xs text-gray-700 font-medium truncate max-w-[180px]"
                title={lic.license_name_type}
              >
                {lic.license_name_type}
              </span>
              <span
                className="inline-flex items-center px-1.5 py-0.5 rounded text-white text-xs font-medium shrink-0"
                style={{ background: bg }}
              >
                {label}
              </span>
              {lic.status === "Expired" && (
                <button className="text-xs text-red-600 font-semibold hover:underline flex items-center gap-0.5 shrink-0">
                  <RefreshCw className="w-3 h-3" /> Renew
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-400">
              {lic.license_number && <span className="font-mono">{lic.license_number}</span>}
              {lic.expires_date && (
                <span className={
                  expStatus === "critical" ? "text-red-500 font-semibold"
                  : expStatus === "warning" ? "text-amber-500 font-semibold"
                  : ""
                }>
                  Exp {fmt(lic.expires_date)}
                </span>
              )}
            </div>
          </div>
        )
      })}

      {overflow > 0 && (
        <button
          onClick={(e) => { e.stopPropagation(); setExpanded((x) => !x) }}
          className="flex items-center gap-1 text-xs text-[#035F9E] hover:underline font-medium"
        >
          {expanded
            ? <><ChevronUp className="w-3 h-3" /> Show less</>
            : <><ChevronDown className="w-3 h-3" /> +{overflow} more</>}
        </button>
      )}
    </div>
  )
}

/** State-level RA cell — one per state regardless of license count */
function StateRACell({
  ease_ra, ra_status, ra_owner,
}: { ease_ra: boolean; ra_status: string | null; ra_owner: string | null }) {
  if (ease_ra) {
    return (
      <div className="flex flex-col gap-0.5">
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-green-50 text-green-700 text-xs font-medium border border-green-200 w-fit">
          <CheckCircle2 className="w-3 h-3" /> EASE RA
        </span>
        {ra_owner && <span className="text-xs text-gray-400">{ra_owner}</span>}
      </div>
    )
  }
  if (ra_status === "External") {
    return (
      <div className="flex flex-col gap-0.5">
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-xs font-medium border border-blue-200 w-fit">
          External RA
        </span>
        {ra_owner && <span className="text-xs text-gray-400">{ra_owner}</span>}
      </div>
    )
  }
  return (
    <div className="flex items-center gap-1.5">
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-50 text-red-700 text-xs font-medium border border-red-200">
        <AlertTriangle className="w-3 h-3" /> None
      </span>
      <button className="text-xs text-[#035F9E] hover:underline font-medium shrink-0">
        Order RA
      </button>
    </div>
  )
}

const STATE_NAMES: Record<string, string> = {
  AL: "Alabama",    AK: "Alaska",        AZ: "Arizona",      AR: "Arkansas",
  CA: "California", CO: "Colorado",      CT: "Connecticut",  DE: "Delaware",
  FL: "Florida",    GA: "Georgia",       HI: "Hawaii",       ID: "Idaho",
  IL: "Illinois",   IN: "Indiana",       IA: "Iowa",         KS: "Kansas",
  KY: "Kentucky",   LA: "Louisiana",     ME: "Maine",        MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan",   MN: "Minnesota",    MS: "Mississippi",
  MO: "Missouri",   MT: "Montana",       NE: "Nebraska",     NV: "Nevada",
  NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico",   NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio",      OK: "Oklahoma",
  OR: "Oregon",     PA: "Pennsylvania",  RI: "Rhode Island", SC: "South Carolina",
  SD: "South Dakota", TN: "Tennessee",   TX: "Texas",        UT: "Utah",
  VT: "Vermont",    VA: "Virginia",      WA: "Washington",   WV: "West Virginia",
  WI: "Wisconsin",  WY: "Wyoming",
}

// ── State-level worst-case risk badge ──────────────────────────────────────

function StateRiskBadge({ group }: { group: LicenseRecord[] }) {
  // worst case: Critical > Medium > Low
  const hasCritical = group.some((l) => l.risk === "Critical" || l.status === "Expired")
  const hasMedium   = group.some((l) => l.risk === "Medium")
  if (hasCritical) return (
    <span className="inline-flex items-center gap-1 text-xs text-red-600 font-medium">
      <XCircle className="w-3 h-3" /> Critical
    </span>
  )
  if (hasMedium) return (
    <span className="inline-flex items-center gap-1 text-xs text-amber-600 font-medium">
      <AlertTriangle className="w-3 h-3" /> Medium
    </span>
  )
  return (
    <span className="inline-flex items-center gap-1 text-xs text-green-600 font-medium">
      <CheckCircle2 className="w-3 h-3" /> Low
    </span>
  )
}

// ── Main Component ─────────────────────────────────────────────────────────

export default function StateComplianceMatrix({ licenses, selectedState, onStateSelect }: Props) {
  // Group by state — each state can have multiple licenses
  const byState = groupByState(licenses)
  const states = Object.keys(byState).sort()
  const filtered = selectedState ? states.filter((s) => s === selectedState) : states

  if (states.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400 text-sm">
        No licenses found. Add a license to get started.
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-32">State</th>
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">NMLS Licenses</th>
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-40">Reg. Agent</th>
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-28">Annual Rpt</th>
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-16">DBAs</th>
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-24">Risk</th>
            <th className="px-4 py-2.5 w-10" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {filtered.map((state) => {
            const group = byState[state] ?? []
            const ra = stateRAStatus(group)
            // Sum DBAs across all licenses in state
            const totalDbas = group.reduce((sum, l) => sum + (l.dbas || 0), 0)
            const isSelected = selectedState === state

            return (
              <tr
                key={state}
                className={`transition-colors cursor-pointer ${
                  isSelected ? "bg-blue-50 hover:bg-blue-100" : "hover:bg-gray-50"
                }`}
                onClick={() => onStateSelect?.(isSelected ? null : state)}
              >
                {/* State — label only; license count shown in NMLS cell */}
                <td className="px-4 py-3 align-top">
                  <div className="font-semibold text-gray-900 text-sm">{state}</div>
                  <div className="text-xs text-gray-400">{STATE_NAMES[state] || state}</div>
                  {group.length > 1 && (
                    <div className="text-xs text-[#035F9E] mt-0.5">
                      {group.length} licenses
                    </div>
                  )}
                </td>

                {/* NMLS Licenses — stacked, expandable */}
                <td className="px-4 py-3 align-top">
                  <LicensesInStateCell group={group} />
                </td>

                {/* Reg. Agent — state-level, ONE per state */}
                <td className="px-4 py-3 align-top">
                  <StateRACell
                    ease_ra={ra.ease_ra}
                    ra_status={ra.ra_status}
                    ra_owner={ra.ra_owner}
                  />
                </td>

                {/* Annual Report */}
                <td className="px-4 py-3 align-top">
                  <span className="text-xs text-gray-400">—</span>
                </td>

                {/* DBAs — summed */}
                <td className="px-4 py-3 align-top">
                  <span className="text-sm text-gray-700">{totalDbas}</span>
                </td>

                {/* Risk — worst case */}
                <td className="px-4 py-3 align-top">
                  <StateRiskBadge group={group} />
                </td>

                <td className="px-4 py-3 align-top text-right">
                  <button
                    onClick={(e) => e.stopPropagation()}
                    className="text-gray-400 hover:text-gray-600 p-1 rounded"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
