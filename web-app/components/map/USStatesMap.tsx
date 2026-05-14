'use client'

import { useMemo, useState } from 'react'
import { ComposableMap, Geographies, Geography, Marker, Annotation, ZoomableGroup } from 'react-simple-maps'
import { geoCentroid } from 'd3-geo'

export type ExamStatus = 'response_due' | 'fieldwork' | 'upcoming' | 'closed' | 'scheduled'

interface StateExamData {
  status: ExamStatus | null
  examCount: number
  stateCode: string
  stateName: string
  examName?: string
  nextDeadline?: string | null
  examId?: string
  examType?: string
  risk?: string
}

interface USStatesMapProps {
  stateStatuses: Map<string, ExamStatus | null>
  stateExamData?: Map<string, StateExamData>
  onStateClick: (stateCode: string, examId?: string) => void
  showLabels?: boolean
  /** Kept for API compatibility with prior Mapbox implementation — unused. */
  mapboxAccessToken?: string
  height?: string
  className?: string
}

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

function getStatusColor(status: ExamStatus | null): string {
  switch (status) {
    case 'response_due': return '#DC2626'
    case 'fieldwork': return '#EA580C'
    case 'upcoming':
    case 'scheduled': return '#2E75B6'
    case 'closed': return '#16A34A'
    default: return '#E5E7EB'
  }
}

export default function USStatesMap({
  stateStatuses,
  stateExamData,
  onStateClick,
  showLabels = true,
  height,
  className = '',
}: USStatesMapProps) {
  const [tooltip, setTooltip] = useState<{ x: number; y: number; stateCode: string; status: ExamStatus | null } | null>(null)

  const colorFor = useMemo(
    () => (stateCode: string) => getStatusColor(stateStatuses.get(stateCode) ?? null),
    [stateStatuses],
  )

  return (
    <div
      className={`relative w-full select-none ${className}`}
      style={{ height: height ?? '384px' }}
    >
      <ComposableMap projection="geoAlbersUsa" style={{ width: '100%', height: '100%' }}>
        <ZoomableGroup zoom={1} center={[-96, 38]} disableZooming disablePanning>
          <Geographies geography={GEO_URL}>
            {({ geographies }) => (
              <>
                {geographies.map(geo => {
                  const fips = geo.id?.toString().padStart(2, '0') ?? ''
                  const stateCode = FIPS_TO_STATE[fips] ?? ''
                  const status = stateCode ? stateStatuses.get(stateCode) ?? null : null
                  const fill = colorFor(stateCode)
                  const hasExam = !!status
                  return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      fill={fill}
                      stroke="#FFFFFF"
                      strokeWidth={0.8}
                      style={{
                        default: { outline: 'none', cursor: hasExam ? 'pointer' : 'default' },
                        hover: {
                          outline: 'none',
                          fill: hasExam ? '#4BACC6' : '#D1D5DB',
                          cursor: hasExam ? 'pointer' : 'default',
                        },
                        pressed: { outline: 'none' },
                      }}
                      onMouseEnter={(e) => {
                        if (!stateCode) return
                        setTooltip({ x: e.clientX, y: e.clientY, stateCode, status })
                      }}
                      onMouseMove={(e) =>
                        setTooltip(prev => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null))
                      }
                      onMouseLeave={() => setTooltip(null)}
                      onClick={() => {
                        if (!stateCode) return
                        const examId = stateExamData?.get(stateCode)?.examId
                        onStateClick(stateCode, examId)
                      }}
                    />
                  )
                })}
                {showLabels && geographies.map(geo => {
                  const fips = geo.id?.toString().padStart(2, '0') ?? ''
                  const stateCode = FIPS_TO_STATE[fips] ?? ''
                  if (!stateCode) return null
                  const centroid = geoCentroid(geo)
                  const offset = SMALL_STATE_OFFSETS[stateCode]
                  const hasExam = !!stateStatuses.get(stateCode)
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
                          fill: hasExam ? '#fff' : '#374151',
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

      {tooltip && (
        <div
          className="fixed z-50 pointer-events-none bg-[#1B3A5C] text-white text-xs rounded-lg shadow-xl px-3 py-2 min-w-[140px]"
          style={{ left: tooltip.x + 12, top: tooltip.y - 40 }}
        >
          <p className="font-bold text-sm mb-1">{tooltip.stateCode}</p>
          {(() => {
            const d = stateExamData?.get(tooltip.stateCode)
            if (!d) return <p className="text-blue-200">No exams</p>
            return (
              <>
                <p className="text-blue-200">{d.examCount} exam{d.examCount === 1 ? '' : 's'}</p>
                {d.examName && <p className="text-blue-100 text-xs truncate">· {d.examName}</p>}
                {d.nextDeadline && (
                  <p className="text-blue-100 text-xs">
                    Next: {new Date(d.nextDeadline).toLocaleDateString()}
                  </p>
                )}
              </>
            )
          })()}
        </div>
      )}
    </div>
  )
}
