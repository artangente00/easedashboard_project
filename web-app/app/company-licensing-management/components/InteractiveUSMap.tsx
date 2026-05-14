"use client"
import { ComposableMap, Geographies, Geography } from "react-simple-maps"

const GEO_URL = "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json"
export type StateStatus = "compliant" | "warning" | "critical" | "pending" | "none"

export const STATUS_COLORS: Record<StateStatus, string> = {
  compliant: "#16A34A",
  warning: "#D97706",
  critical: "#DC2626",
  pending: "#035F9E",
  none: "#E5E7EB",
}

const FIPS_TO_STATE: Record<string, string> = {
  "01": "AL", "02": "AK", "04": "AZ", "05": "AR", "06": "CA", "08": "CO", "09": "CT", "10": "DE",
  "12": "FL", "13": "GA", "15": "HI", "16": "ID", "17": "IL", "18": "IN", "19": "IA", "20": "KS",
  "21": "KY", "22": "LA", "23": "ME", "24": "MD", "25": "MA", "26": "MI", "27": "MN", "28": "MS",
  "29": "MO", "30": "MT", "31": "NE", "32": "NV", "33": "NH", "34": "NJ", "35": "NM", "36": "NY",
  "37": "NC", "38": "ND", "39": "OH", "40": "OK", "41": "OR", "42": "PA", "44": "RI", "45": "SC",
  "46": "SD", "47": "TN", "48": "TX", "49": "UT", "50": "VT", "51": "VA", "53": "WA", "54": "WV",
  "55": "WI", "56": "WY",
}

interface Props {
  stateStatuses: Record<string, StateStatus>
  onStateClick?: (state: string) => void
  selectedState?: string | null
}

export default function InteractiveUSMap({ stateStatuses, onStateClick, selectedState }: Props) {
  return (
    <div className="w-full rounded-lg border border-gray-200 bg-white p-2">
      <ComposableMap projection="geoAlbersUsa" style={{ width: "100%", height: "auto" }}>
        <Geographies geography={GEO_URL}>
          {({ geographies }) =>
            geographies.map((geo) => {
              const abbr = FIPS_TO_STATE[geo.id] || ""
              const status: StateStatus = stateStatuses[abbr] || "none"
              const selected = selectedState === abbr
              return (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  onClick={() => abbr && onStateClick?.(abbr)}
                  style={{
                    default: {
                      fill: STATUS_COLORS[status],
                      stroke: selected ? "#035F9E" : "#fff",
                      strokeWidth: selected ? 2 : 0.5,
                      outline: "none",
                      cursor: abbr ? "pointer" : "default",
                    },
                    hover: {
                      fill: STATUS_COLORS[status],
                      stroke: "#035F9E",
                      strokeWidth: 1.5,
                      outline: "none",
                      opacity: 0.8,
                    },
                    pressed: { outline: "none" },
                  }}
                />
              )
            })
          }
        </Geographies>
      </ComposableMap>
      <div className="flex flex-wrap items-center gap-4 px-2 pb-1 text-xs text-gray-500">
        {(["compliant", "warning", "critical", "pending", "none"] as StateStatus[]).map((s) => (
          <span key={s} className="flex items-center gap-1">
            <span
              className="inline-block w-3 h-3 rounded-sm"
              style={{ background: STATUS_COLORS[s] }}
            />
            {s === "compliant"
              ? "All Current"
              : s === "warning"
              ? "Expiring <90d"
              : s === "critical"
              ? "Expired/Lapsed"
              : s === "pending"
              ? "Pending"
              : "No Presence"}
          </span>
        ))}
      </div>
    </div>
  )
}
