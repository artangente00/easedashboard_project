'use client'

import { useState } from 'react'
import { ComposableMap, Geographies, Geography, Marker, Annotation, ZoomableGroup } from 'react-simple-maps'
import { geoCentroid } from 'd3-geo'

const GEO_URL = 'https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json'

// Small / crowded states get external labels so they don't overlap neighbours.
const SMALL_STATE_OFFSETS: Record<string, { dx: number; dy: number }> = {
  CT: { dx: 22, dy: 10 },
  DE: { dx: 22, dy: 16 },
  DC: { dx: 28, dy: 28 },
  MA: { dx: 28, dy: -6 },
  MD: { dx: 30, dy: 22 },
  NH: { dx: 22, dy: -16 },
  NJ: { dx: 26, dy: 16 },
  RI: { dx: 30, dy: 0 },
  VT: { dx: -22, dy: -18 },
}

const FIPS_TO_STATE: Record<string, string> = {
  '01':'AL','02':'AK','04':'AZ','05':'AR','06':'CA','08':'CO','09':'CT','10':'DE',
  '11':'DC','12':'FL','13':'GA','15':'HI','16':'ID','17':'IL','18':'IN','19':'IA',
  '20':'KS','21':'KY','22':'LA','23':'ME','24':'MD','25':'MA','26':'MI','27':'MN',
  '28':'MS','29':'MO','30':'MT','31':'NE','32':'NV','33':'NH','34':'NJ','35':'NM',
  '36':'NY','37':'NC','38':'ND','39':'OH','40':'OK','41':'OR','42':'PA','44':'RI',
  '45':'SC','46':'SD','47':'TN','48':'TX','49':'UT','50':'VT','51':'VA','53':'WA',
  '54':'WV','55':'WI','56':'WY',
}

interface License {
  state: string
  status: string
  expiry_date?: string
  expires_date?: string
  client_name?: string
}

interface Props {
  licenses: License[]
  selectedState: string | null
  onStateClick: (state: string) => void
  /** 'client' = single client highlights; 'all' = choropleth by client count */
  mode?: 'client' | 'all'
}

function isActiveStatus(status: string): boolean {
  const u = (status || '').toUpperCase()
  return u === 'ACTIVE' || u.startsWith('APPROV') || u === 'APPROVED-ACTIVE'
}

function daysUntil(d?: string) {
  if (!d) return null
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000)
}

// Choropleth: 0 = gray, 1 = #BFDBFE, 2-3 = #60A5FA, 4-7 = #2E75B6, 8+ = #1B3A5C
function clientCountColor(count: number): string {
  if (count === 0) return '#E5E7EB'
  if (count === 1) return '#BFDBFE'
  if (count <= 3) return '#93C5FD'
  if (count <= 7) return '#2E75B6'
  return '#1B3A5C'
}

export default function LicenseMap({ licenses, selectedState, onStateClick, mode = 'client' }: Props) {
  const [tooltip, setTooltip] = useState<{ x: number; y: number; state: string; lics: License[] } | null>(null)

  // Build per-state summary
  const stateMap: Record<string, License[]> = {}
  for (const l of licenses) {
    if (!l.state) continue
    const norm = { ...l, status: (l.status || '').toUpperCase() }
    if (!stateMap[l.state]) stateMap[l.state] = []
    stateMap[l.state]!.push(norm)
  }

  // All-clients mode: count unique clients per state
  const clientCountMap: Record<string, Set<string>> = {}
  if (mode === 'all') {
    for (const l of licenses) {
      if (!l.state || !l.client_name) continue
      if (!clientCountMap[l.state]) clientCountMap[l.state] = new Set()
      clientCountMap[l.state]!.add(l.client_name)
    }
  }

  function getStateColor(stateCode: string): string {
    if (mode === 'all') {
      const count = clientCountMap[stateCode]?.size || 0
      if (selectedState && selectedState !== stateCode) {
        return count > 0 ? '#BFDBFE' : '#E5E7EB'
      }
      return clientCountColor(count)
    }

    // Single-client mode
    const lics = stateMap[stateCode]
    if (selectedState && selectedState !== stateCode) {
      if (!lics) return '#E5E7EB'
      return lics.some(l => isActiveStatus(l.status)) ? '#93C5FD' : '#FCD34D'
    }
    if (!lics || lics.length === 0) return '#E5E7EB'
    const active = lics.filter(l => isActiveStatus(l.status))
    const pending = lics.filter(l => ['PENDING', 'APPLIED', 'PENDING-DEFICIENT'].includes(l.status))
    const expiring = active.filter(l => {
      const d = daysUntil(l.expires_date || l.expiry_date)
      return d !== null && d >= 0 && d <= 60
    })
    if (active.length > 0 && expiring.length > 0) return '#F59E0B'
    if (active.length > 0) return '#2E75B6'
    if (pending.length > 0) return '#60A5FA'
    return '#E5E7EB'
  }

  const hasData = (stateCode: string) =>
    mode === 'all' ? (clientCountMap[stateCode]?.size || 0) > 0 : !!stateMap[stateCode]

  return (
    <div className="relative w-full h-full select-none">
      <ComposableMap projection="geoAlbersUsa" style={{ width: '100%', height: '100%' }}>
        <ZoomableGroup zoom={1} center={[-96, 38]} disableZooming disablePanning>
          <Geographies geography={GEO_URL}>
            {({ geographies }) => (
              <>
                {geographies.map(geo => {
                  const fips = geo.id?.toString().padStart(2, '0') ?? ''
                  const stateCode = FIPS_TO_STATE[fips] ?? ''
                  const fill = getStateColor(stateCode)
                  const isSelected = selectedState === stateCode
                  const clickable = hasData(stateCode)

                  return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      fill={fill}
                      stroke={isSelected ? '#1B3A5C' : '#FFFFFF'}
                      strokeWidth={isSelected ? 2 : 0.8}
                      style={{
                        default: { outline: 'none', cursor: clickable ? 'pointer' : 'default' },
                        hover: {
                          outline: 'none',
                          fill: clickable ? (mode === 'all' ? '#60A5FA' : (isSelected ? fill : '#4BACC6')) : '#D1D5DB',
                          cursor: clickable ? 'pointer' : 'default',
                        },
                        pressed: { outline: 'none' },
                      }}
                      onMouseEnter={(e) => {
                        if (!stateCode) return
                        setTooltip({ x: e.clientX, y: e.clientY, state: stateCode, lics: stateMap[stateCode] || [] })
                      }}
                      onMouseMove={(e) => setTooltip(prev => prev ? { ...prev, x: e.clientX, y: e.clientY } : null)}
                      onMouseLeave={() => setTooltip(null)}
                      onClick={() => { if (stateCode) onStateClick(stateCode) }}
                    />
                  )
                })}
                {geographies.map(geo => {
                  const fips = geo.id?.toString().padStart(2, '0') ?? ''
                  const stateCode = FIPS_TO_STATE[fips] ?? ''
                  if (!stateCode) return null
                  const centroid = geoCentroid(geo)
                  const offset = SMALL_STATE_OFFSETS[stateCode]
                  const filled = hasData(stateCode)
                  if (offset) {
                    return (
                      <Annotation
                        key={`lbl-${geo.rsmKey}`}
                        subject={centroid}
                        dx={offset.dx}
                        dy={offset.dy}
                        connectorProps={{ stroke: '#9CA3AF', strokeWidth: 0.6, strokeLinecap: 'round' }}
                      >
                        <text
                          x={4}
                          textAnchor="start"
                          alignmentBaseline="middle"
                          style={{ fontSize: 9, fontWeight: 600, fill: '#374151', pointerEvents: 'none' }}
                        >
                          {stateCode}
                        </text>
                      </Annotation>
                    )
                  }
                  return (
                    <Marker key={`lbl-${geo.rsmKey}`} coordinates={centroid}>
                      <text
                        textAnchor="middle"
                        alignmentBaseline="central"
                        style={{
                          fontSize: 10,
                          fontWeight: 600,
                          fill: filled ? '#fff' : '#374151',
                          pointerEvents: 'none',
                        }}
                      >
                        {stateCode}
                      </text>
                    </Marker>
                  )
                })}
              </>
            )}
          </Geographies>
        </ZoomableGroup>
      </ComposableMap>

      {/* Legend */}
      <div className="absolute bottom-3 left-4 flex items-center gap-4 text-xs text-gray-500 bg-white/80 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-gray-100 shadow-sm">
        {mode === 'all' ? (
          <>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm inline-block bg-[#1B3A5C]" />8+ clients</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm inline-block bg-[#2E75B6]" />4–7</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm inline-block bg-[#93C5FD]" />2–3</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm inline-block bg-[#BFDBFE]" />1</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm inline-block bg-gray-200" />None</span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm inline-block bg-[#2E75B6]" />Active</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm inline-block bg-amber-400" />Expiring 60d</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm inline-block bg-blue-300" />Pending</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm inline-block bg-gray-200" />None</span>
          </>
        )}
        {selectedState && (
          <button onClick={() => onStateClick(selectedState)} className="ml-2 text-xs text-[#2E75B6] font-medium hover:text-[#1B3A5C]">
            Clear ×
          </button>
        )}
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div className="fixed z-50 pointer-events-none bg-[#1B3A5C] text-white text-xs rounded-lg shadow-xl px-3 py-2 min-w-[160px]"
          style={{ left: tooltip.x + 12, top: tooltip.y - 40 }}>
          <p className="font-bold text-sm mb-1">{tooltip.state}</p>
          {mode === 'all' ? (
            <>
              <p className="text-blue-200 mb-1">{clientCountMap[tooltip.state]?.size || 0} client{(clientCountMap[tooltip.state]?.size || 0) !== 1 ? 's' : ''} licensed</p>
              {[...(clientCountMap[tooltip.state] || [])].slice(0, 5).map(c => (
                <p key={c} className="text-blue-100 text-xs truncate">· {c}</p>
              ))}
              {(clientCountMap[tooltip.state]?.size || 0) > 5 && (
                <p className="text-blue-300 text-xs">+{(clientCountMap[tooltip.state]?.size || 0) - 5} more</p>
              )}
            </>
          ) : (
            <>
              <p className="text-blue-200 mb-1">
                {tooltip.lics.filter(l => isActiveStatus(l.status)).length} active
                {tooltip.lics.filter(l => ['PENDING','APPLIED'].includes(l.status?.toUpperCase())).length > 0 &&
                  ` · ${tooltip.lics.filter(l => ['PENDING','APPLIED'].includes(l.status?.toUpperCase())).length} pending`}
              </p>
              {[...new Set(tooltip.lics.map(l => l.client_name).filter(Boolean))].slice(0, 3).map(c => (
                <p key={c} className="text-blue-100 text-xs truncate">· {c}</p>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}
