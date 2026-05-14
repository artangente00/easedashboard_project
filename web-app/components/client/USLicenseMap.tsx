'use client'

import React from 'react'

interface StateData {
  status: 'active' | 'pending' | 'expired' | 'none'
  count: number
}

interface USLicenseMapProps {
  stateData: Record<string, StateData>
  onStateClick?: (stateCode: string) => void
}

const STATE_COLORS = {
  active:  '#28A745',
  pending: '#F5A623',
  expired: '#DC3545',
  none:    '#E5E7EB',
}

// Simplified rectangular US state map positions (grid-based)
// Each state: [col, row, width, height, label_dx, label_dy]
const STATES: Record<string, { x: number; y: number; w: number; h: number; abbr: string; name: string }> = {
  WA: { x: 40,  y: 10,  w: 60, h: 45, abbr: 'WA', name: 'Washington' },
  OR: { x: 40,  y: 58,  w: 60, h: 50, abbr: 'OR', name: 'Oregon' },
  CA: { x: 40,  y: 111, w: 60, h: 95, abbr: 'CA', name: 'California' },
  NV: { x: 103, y: 88,  w: 50, h: 65, abbr: 'NV', name: 'Nevada' },
  ID: { x: 103, y: 10,  w: 50, h: 75, abbr: 'ID', name: 'Idaho' },
  MT: { x: 156, y: 10,  w: 80, h: 60, abbr: 'MT', name: 'Montana' },
  WY: { x: 156, y: 73,  w: 80, h: 60, abbr: 'WY', name: 'Wyoming' },
  UT: { x: 103, y: 155, w: 50, h: 55, abbr: 'UT', name: 'Utah' },
  AZ: { x: 103, y: 213, w: 60, h: 60, abbr: 'AZ', name: 'Arizona' },
  CO: { x: 156, y: 136, w: 80, h: 55, abbr: 'CO', name: 'Colorado' },
  NM: { x: 156, y: 194, w: 70, h: 60, abbr: 'NM', name: 'New Mexico' },
  ND: { x: 239, y: 10,  w: 70, h: 48, abbr: 'ND', name: 'North Dakota' },
  SD: { x: 239, y: 61,  w: 70, h: 48, abbr: 'SD', name: 'South Dakota' },
  NE: { x: 239, y: 112, w: 80, h: 45, abbr: 'NE', name: 'Nebraska' },
  KS: { x: 239, y: 160, w: 80, h: 45, abbr: 'KS', name: 'Kansas' },
  OK: { x: 239, y: 208, w: 85, h: 45, abbr: 'OK', name: 'Oklahoma' },
  TX: { x: 239, y: 256, w: 100, h: 80, abbr: 'TX', name: 'Texas' },
  MN: { x: 312, y: 10,  w: 65, h: 65, abbr: 'MN', name: 'Minnesota' },
  IA: { x: 322, y: 78,  w: 65, h: 45, abbr: 'IA', name: 'Iowa' },
  MO: { x: 322, y: 126, w: 65, h: 55, abbr: 'MO', name: 'Missouri' },
  AR: { x: 322, y: 184, w: 65, h: 45, abbr: 'AR', name: 'Arkansas' },
  LA: { x: 322, y: 232, w: 65, h: 55, abbr: 'LA', name: 'Louisiana' },
  WI: { x: 380, y: 20,  w: 60, h: 55, abbr: 'WI', name: 'Wisconsin' },
  IL: { x: 390, y: 78,  w: 50, h: 65, abbr: 'IL', name: 'Illinois' },
  MI: { x: 445, y: 25,  w: 65, h: 55, abbr: 'MI', name: 'Michigan' },
  IN: { x: 443, y: 83,  w: 50, h: 55, abbr: 'IN', name: 'Indiana' },
  OH: { x: 496, y: 70,  w: 55, h: 60, abbr: 'OH', name: 'Ohio' },
  KY: { x: 443, y: 141, w: 80, h: 40, abbr: 'KY', name: 'Kentucky' },
  TN: { x: 390, y: 184, w: 90, h: 38, abbr: 'TN', name: 'Tennessee' },
  MS: { x: 390, y: 225, w: 50, h: 55, abbr: 'MS', name: 'Mississippi' },
  AL: { x: 443, y: 215, w: 50, h: 60, abbr: 'AL', name: 'Alabama' },
  GA: { x: 496, y: 195, w: 55, h: 65, abbr: 'GA', name: 'Georgia' },
  FL: { x: 496, y: 263, w: 75, h: 55, abbr: 'FL', name: 'Florida' },
  SC: { x: 554, y: 175, w: 50, h: 45, abbr: 'SC', name: 'South Carolina' },
  NC: { x: 554, y: 150, w: 80, h: 42, abbr: 'NC', name: 'North Carolina' },
  VA: { x: 554, y: 118, w: 75, h: 42, abbr: 'VA', name: 'Virginia' },
  WV: { x: 496, y: 118, w: 55, h: 40, abbr: 'WV', name: 'West Virginia' },
  PA: { x: 554, y: 78,  w: 75, h: 48, abbr: 'PA', name: 'Pennsylvania' },
  NY: { x: 554, y: 30,  w: 75, h: 55, abbr: 'NY', name: 'New York' },
  MD: { x: 614, y: 118, w: 45, h: 28, abbr: 'MD', name: 'Maryland' },
  DE: { x: 632, y: 95,  w: 28, h: 28, abbr: 'DE', name: 'Delaware' },
  NJ: { x: 634, y: 75,  w: 28, h: 28, abbr: 'NJ', name: 'New Jersey' },
  CT: { x: 640, y: 52,  w: 28, h: 24, abbr: 'CT', name: 'Connecticut' },
  RI: { x: 640, y: 43,  w: 18, h: 18, abbr: 'RI', name: 'Rhode Island' },
  MA: { x: 634, y: 30,  w: 40, h: 22, abbr: 'MA', name: 'Massachusetts' },
  VT: { x: 620, y: 10,  w: 28, h: 28, abbr: 'VT', name: 'Vermont' },
  NH: { x: 649, y: 10,  w: 25, h: 30, abbr: 'NH', name: 'New Hampshire' },
  ME: { x: 660, y: 10,  w: 38, h: 38, abbr: 'ME', name: 'Maine' },
  AK: { x: 40,  y: 265, w: 65, h: 55, abbr: 'AK', name: 'Alaska' },
  HI: { x: 115, y: 275, w: 55, h: 35, abbr: 'HI', name: 'Hawaii' },
  DC: { x: 614, y: 109, w: 14, h: 14, abbr: 'DC', name: 'DC' },
}

export default function USLicenseMap({ stateData, onStateClick }: USLicenseMapProps) {
  const [tooltip, setTooltip] = React.useState<{ state: string; x: number; y: number } | null>(null)

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg
        viewBox="0 0 720 340"
        style={{ width: '100%', height: 'auto', display: 'block' }}
        xmlns="http://www.w3.org/2000/svg"
      >
        {Object.entries(STATES).map(([code, s]) => {
          const sd = stateData[code]
          const status = sd?.status ?? 'none'
          const fill = STATE_COLORS[status]
          const isActive = status !== 'none'
          return (
            <g key={code}>
              <rect
                x={s.x} y={s.y} width={s.w} height={s.h}
                fill={fill}
                stroke="#fff"
                strokeWidth={1.5}
                rx={2}
                style={{ cursor: isActive ? 'pointer' : 'default', transition: 'opacity 0.15s' }}
                onClick={() => isActive && onStateClick?.(code)}
                onMouseEnter={(e) => {
                  const svg = (e.target as SVGElement).closest('svg')!
                  const rect = svg.getBoundingClientRect()
                  const scale = rect.width / 720
                  setTooltip({ state: code, x: (s.x + s.w / 2) * scale, y: s.y * scale })
                }}
                onMouseLeave={() => setTooltip(null)}
              />
              <text
                x={s.x + s.w / 2} y={s.y + s.h / 2 + 4}
                textAnchor="middle"
                fontSize={s.w < 30 ? 7 : s.w < 50 ? 9 : 10}
                fontWeight={600}
                fill={status === 'none' ? '#9CA3AF' : '#fff'}
                style={{ pointerEvents: 'none', userSelect: 'none' }}
              >
                {s.abbr}
              </text>
            </g>
          )
        })}
      </svg>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 20, marginTop: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
        {[
          { label: 'Active', color: STATE_COLORS.active },
          { label: 'Pending', color: STATE_COLORS.pending },
          { label: 'Expired', color: STATE_COLORS.expired },
          { label: 'Not Licensed', color: STATE_COLORS.none },
        ].map(({ label, color }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#6B7280' }}>
            <div style={{ width: 12, height: 12, borderRadius: 2, background: color, border: '1px solid #E5E7EB' }} />
            {label}
          </div>
        ))}
      </div>

      {/* Tooltip */}
      {tooltip && stateData[tooltip.state] && (
        <div style={{
          position: 'absolute', top: tooltip.y - 8, left: tooltip.x,
          transform: 'translate(-50%, -100%)',
          background: '#1B3A5C', color: '#fff', borderRadius: 6,
          padding: '6px 10px', fontSize: 12, pointerEvents: 'none',
          whiteSpace: 'nowrap', zIndex: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
        }}>
          <strong>{STATES[tooltip.state]?.name}</strong>
          <div style={{ fontSize: 11, opacity: 0.85, textTransform: 'capitalize' }}>
            {stateData[tooltip.state]?.status} · {stateData[tooltip.state]?.count} license{stateData[tooltip.state]?.count !== 1 ? 's' : ''}
          </div>
        </div>
      )}
    </div>
  )
}
