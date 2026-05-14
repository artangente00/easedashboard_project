'use client'

import { useEffect, useState, useCallback } from 'react'
import { api } from '@/lib/api-client'

/* ── State code → full name ───────────────────────────────────────────── */
const STATE_NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia',
  FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
  ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada',
  NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
  NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma',
  OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin',
  WY: 'Wyoming',
}

/* ── Financial statement badge colors ─────────────────────────────────── */
function fsBadgeStyle(value: string | null | undefined): React.CSSProperties {
  const v = (value || '').toLowerCase()
  if (v.includes('audited') && !v.includes('unaudited'))
    return { background: '#FEF2F2', color: '#DC3545', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }
  if (v.includes('reviewed'))
    return { background: '#FFFBEB', color: '#D97706', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }
  if (v.includes('compiled'))
    return { background: '#EFF6FF', color: '#035F9E', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }
  if (v.includes('not required') || v === 'none')
    return { background: '#F0FDF4', color: '#16A34A', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }
  return { background: '#F3F4F6', color: '#6B7280', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }
}

function yesNoBadge(value: string | null | undefined): React.CSSProperties {
  const v = (value || '').toLowerCase()
  if (v === 'yes') return { background: '#FEF2F2', color: '#DC3545', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }
  if (v === 'no') return { background: '#F0FDF4', color: '#16A34A', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }
  return { background: '#F3F4F6', color: '#6B7280', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }
}

function easeScoreStyle(score: number | null | undefined): React.CSSProperties {
  if (score == null) return { color: '#6B7280' }
  if (score <= 33) return { color: '#DC3545', fontWeight: 700 }
  if (score <= 66) return { color: '#D97706', fontWeight: 700 }
  return { color: '#16A34A', fontWeight: 700 }
}

/* ── Card wrapper ─────────────────────────────────────────────────────── */
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{
      background: 'white', border: '1px solid #E5E7EB', borderRadius: 8,
      padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10,
    }}>
      <h4 style={{ fontSize: 14, fontWeight: 700, color: '#1B3A5C', margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {title}
      </h4>
      {children}
    </div>
  )
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <span style={{ fontSize: 13, color: '#6B7280', fontWeight: 500 }}>{label}</span>
      <span style={{ fontSize: 13, color: '#1B3A5C' }}>{children}</span>
    </div>
  )
}

/* ── Print report ─────────────────────────────────────────────────────── */
function generatePrintReport(clientName: string, statesData: any[]) {
  const stateBlocks = statesData.map(s => {
    const req = s.requirements?.[0] || {}
    const sc = s.state_code
    const fullName = STATE_NAMES[sc] || sc

    const bmHtml = (s.brick_mortar || []).length > 0
      ? s.brick_mortar.map((b: any) => `<div style="margin-bottom:6px"><strong>${b.requirement || ''}</strong><div style="color:#374151;font-size:12px">${b.full_text || ''}</div></div>`).join('')
      : '<p style="color:#9CA3AF;font-size:12px">No physical office requirement found for this state</p>'

    const foHtml = (s.financial_obligations || []).length > 0
      ? `<table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:4px">
          <tr style="background:#F3F4F6"><th style="text-align:left;padding:4px 8px">Type</th><th style="text-align:left;padding:4px 8px">Workflow</th><th style="text-align:left;padding:4px 8px">Due Date</th><th style="text-align:left;padding:4px 8px">Documents</th></tr>
          ${s.financial_obligations.map((fo: any) => `<tr style="border-bottom:1px solid #E5E7EB"><td style="padding:4px 8px">${fo.license_type || ''}</td><td style="padding:4px 8px">${fo.workflow || ''}</td><td style="padding:4px 8px">${fo.due_date_rule || ''}</td><td style="padding:4px 8px">${fo.required_documents || ''}</td></tr>`).join('')}
         </table>`
      : ''

    return `
      <div style="page-break-after:always;padding:20px 0">
        <h2 style="color:#1B3A5C;font-size:20px;border-bottom:2px solid #035F9E;padding-bottom:8px">${fullName} (${sc})</h2>

        <h3 style="color:#1B3A5C;font-size:14px;margin-top:16px">Financial Requirements</h3>
        <table style="width:100%;border-collapse:collapse;font-size:12px">
          <tr><td style="padding:4px 0;color:#6B7280;width:40%">New App Financial Statement</td><td style="padding:4px 0;font-weight:600">${req.new_app_financial_statement || 'N/A'}</td></tr>
          <tr><td style="padding:4px 0;color:#6B7280">Annual Financial Statement</td><td style="padding:4px 0;font-weight:600">${req.annual_financial_statement || 'N/A'}</td></tr>
          <tr><td style="padding:4px 0;color:#6B7280">Net Worth Required</td><td style="padding:4px 0;font-weight:600">${req.net_worth_requirement || 'N/A'}</td></tr>
          <tr><td style="padding:4px 0;color:#6B7280">MU2 Personal Financial Statement</td><td style="padding:4px 0;font-weight:600">${req.mu2_personal_financial_stmt || 'N/A'}</td></tr>
        </table>
        ${req.financial_statement_guidance && req.financial_statement_guidance !== 'None' ? `<p style="font-style:italic;color:#6B7280;font-size:11px;margin-top:4px">${req.financial_statement_guidance}</p>` : ''}

        <h3 style="color:#1B3A5C;font-size:14px;margin-top:16px">Physical Office Requirements</h3>
        ${bmHtml}

        <h3 style="color:#1B3A5C;font-size:14px;margin-top:16px">Surety Bond</h3>
        <table style="width:100%;border-collapse:collapse;font-size:12px">
          <tr><td style="padding:4px 0;color:#6B7280;width:40%">Required</td><td style="padding:4px 0;font-weight:600">${req.surety_bond_required || 'N/A'}</td></tr>
          <tr><td style="padding:4px 0;color:#6B7280">Minimum Amount</td><td style="padding:4px 0;font-weight:600">${req.surety_bond_min_amount || 'N/A'}</td></tr>
        </table>

        <h3 style="color:#1B3A5C;font-size:14px;margin-top:16px">Filing Requirements</h3>
        <table style="width:100%;border-collapse:collapse;font-size:12px">
          <tr><td style="padding:4px 0;color:#6B7280;width:40%">MCR Required</td><td style="padding:4px 0;font-weight:600">${req.mcr_required || 'N/A'}</td></tr>
          <tr><td style="padding:4px 0;color:#6B7280">Processing Time</td><td style="padding:4px 0;font-weight:600">${req.published_processing_days ? req.published_processing_days + ' business days' : 'Not Published'}</td></tr>
          <tr><td style="padding:4px 0;color:#6B7280">EASE Score</td><td style="padding:4px 0;font-weight:600">${req.ease_score != null ? req.ease_score : 'N/A'}</td></tr>
        </table>

        <h3 style="color:#1B3A5C;font-size:14px;margin-top:16px">License Info</h3>
        <table style="width:100%;border-collapse:collapse;font-size:12px">
          ${s.requirements.map((r: any) => `
            <tr style="border-bottom:1px solid #E5E7EB">
              <td style="padding:6px 0;font-weight:600;color:#1B3A5C">${r.license_name}</td>
              <td style="padding:6px 0;color:#6B7280">${r.license_category || ''}</td>
              <td style="padding:6px 0">${r.application_fee || ''} / ${r.license_fee || ''} / ${r.nmls_fee || ''}</td>
              <td style="padding:6px 0;font-weight:600">${r.total_estimated_cost != null ? '$' + Number(r.total_estimated_cost).toLocaleString() : ''}</td>
            </tr>
          `).join('')}
        </table>

        ${foHtml ? `<h3 style="color:#1B3A5C;font-size:14px;margin-top:16px">Financial Obligations</h3>${foHtml}` : ''}
      </div>
    `
  }).join('')

  const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

  const html = `<!DOCTYPE html>
<html>
<head>
  <title>Compliance Requirements Report - ${clientName}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
    body { font-family: 'Plus Jakarta Sans', sans-serif; color: #1B3A5C; margin: 40px; }
    @media print {
      body { margin: 20px; }
    }
  </style>
</head>
<body>
  <div style="text-align:center;margin-bottom:30px">
    <img src="/ease-logo.png" style="height:48px;margin-bottom:12px" />
    <h1 style="color:#1B3A5C;font-size:24px;margin:0">Compliance Requirements Report</h1>
    <h2 style="color:#035F9E;font-size:18px;margin:4px 0 0;font-weight:500">${clientName}</h2>
    <p style="color:#9CA3AF;font-size:12px;margin:4px 0 0">Generated ${today}</p>
  </div>
  ${stateBlocks}
  <div style="text-align:center;color:#9CA3AF;font-size:11px;margin-top:30px;border-top:1px solid #E5E7EB;padding-top:12px">
    Prepared by EASE Compliance Advisors | easecompliance.ai | (877) 780-EASE
  </div>
</body>
</html>`

  const w = window.open('', '_blank')
  if (w) {
    w.document.write(html)
    w.document.close()
    setTimeout(() => w.print(), 500)
  }
}

/* ── Collapsible block ────────────────────────────────────────────────── */
function Collapsible({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ borderBottom: '1px solid #F3F4F6', paddingBottom: 6 }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          background: 'none', border: 'none', cursor: 'pointer', display: 'flex',
          alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: '#1B3A5C',
          padding: '4px 0', width: '100%', textAlign: 'left',
        }}
      >
        <span style={{ transform: open ? 'rotate(90deg)' : 'rotate(0)', transition: 'transform 0.15s', display: 'inline-block' }}>
          &#9654;
        </span>
        {title}
      </button>
      {open && <div style={{ padding: '4px 0 4px 20px', fontSize: 12, color: '#374151', lineHeight: 1.5 }}>{children}</div>}
    </div>
  )
}

/* ── State detail panel ───────────────────────────────────────────────── */
function StateDetail({ data }: { data: any }) {
  if (!data) return null
  const req = data.requirements?.[0] || {}
  const bm: any[] = data.brick_mortar || []
  const fo: any[] = data.financial_obligations || []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Financial Requirements */}
      <Card title="Financial Requirements">
        <InfoRow label="New App Financial Statement">
          <span style={fsBadgeStyle(req.new_app_financial_statement)}>
            {req.new_app_financial_statement || 'N/A'}
          </span>
        </InfoRow>
        <InfoRow label="Annual Financial Statement">
          <span style={fsBadgeStyle(req.annual_financial_statement)}>
            {req.annual_financial_statement || 'N/A'}
          </span>
        </InfoRow>
        <InfoRow label="Net Worth Required">
          {req.net_worth_requirement || 'N/A'}
        </InfoRow>
        <InfoRow label="MU2 Personal Financial Statement">
          <span style={yesNoBadge(req.mu2_personal_financial_stmt)}>
            {req.mu2_personal_financial_stmt || 'N/A'}
          </span>
        </InfoRow>
        {req.financial_statement_guidance && req.financial_statement_guidance !== 'None' && (
          <p style={{ fontSize: 12, fontStyle: 'italic', color: '#6B7280', margin: 0 }}>
            {req.financial_statement_guidance}
          </p>
        )}
      </Card>

      {/* Physical Office Requirements */}
      <Card title="Brick & Mortar Requirement">
        {bm.length > 0 ? (
          bm.map((b, i) => (
            <Collapsible key={i} title={b.requirement || 'Requirement'}>
              {b.full_text || 'No details available'}
            </Collapsible>
          ))
        ) : (
          <p style={{ fontSize: 12, color: '#9CA3AF', margin: 0 }}>
            No physical office requirement found for this state
          </p>
        )}
      </Card>

      {/* Surety Bond */}
      <Card title="Surety Bond">
        <InfoRow label="Required">
          <span style={yesNoBadge(req.surety_bond_required)}>
            {req.surety_bond_required || 'N/A'}
          </span>
        </InfoRow>
        <InfoRow label="Minimum Amount">
          {req.surety_bond_min_amount || 'N/A'}
        </InfoRow>
      </Card>

      {/* Filing Requirements */}
      <Card title="Filing Requirements">
        <InfoRow label="MCR Required">
          <span style={yesNoBadge(req.mcr_required)}>
            {req.mcr_required || 'N/A'}
          </span>
        </InfoRow>
        <InfoRow label="Processing Time">
          {req.published_processing_days
            ? `${req.published_processing_days} business days`
            : 'Not Published'}
        </InfoRow>
        <InfoRow label="EASE Score">
          <span style={easeScoreStyle(req.ease_score)}>
            {req.ease_score != null ? req.ease_score : 'N/A'}
          </span>
        </InfoRow>
      </Card>

      {/* License Info — one row per license type */}
      <Card title="License Info">
        {(data.requirements || []).map((r: any, i: number) => (
          <div key={i} style={{
            borderBottom: i < data.requirements.length - 1 ? '1px solid #F3F4F6' : 'none',
            paddingBottom: 8, marginBottom: 4,
          }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#1B3A5C', marginBottom: 4 }}>
              {r.license_name}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 24px', fontSize: 12 }}>
              <div><span style={{ color: '#6B7280' }}>Category: </span>{r.license_category || 'N/A'}</div>
              <div><span style={{ color: '#6B7280' }}>Agency: </span>{r.state_agency || 'N/A'}</div>
              <div><span style={{ color: '#6B7280' }}>Application Fee: </span>{r.application_fee || 'N/A'}</div>
              <div><span style={{ color: '#6B7280' }}>License Fee: </span>{r.license_fee || 'N/A'}</div>
              <div><span style={{ color: '#6B7280' }}>NMLS Fee: </span>{r.nmls_fee || 'N/A'}</div>
              <div>
                <span style={{ color: '#6B7280' }}>Total Est. Cost: </span>
                <span style={{ fontWeight: 700, color: '#1B3A5C' }}>
                  {r.total_estimated_cost != null ? `$${Number(r.total_estimated_cost).toLocaleString()}` : 'N/A'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </Card>

      {/* Financial Obligations */}
      {fo.length > 0 && (
        <Card title="Financial Obligations">
          {fo.map((f, i) => (
            <div key={i} style={{
              borderBottom: i < fo.length - 1 ? '1px solid #F3F4F6' : 'none',
              paddingBottom: 6, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 24px', fontSize: 12,
            }}>
              <div><span style={{ color: '#6B7280' }}>Type: </span>{f.license_type}</div>
              <div><span style={{ color: '#6B7280' }}>Workflow: </span>{f.workflow}</div>
              <div><span style={{ color: '#6B7280' }}>Due: </span>{f.due_date_rule}</div>
              <div><span style={{ color: '#6B7280' }}>Documents: </span>{f.required_documents}</div>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}

/* ── Main component ───────────────────────────────────────────────────── */
export default function ComplianceExplorerTab({ clientId }: { clientId: string }) {
  const [loading, setLoading] = useState(true)
  const [clientName, setClientName] = useState('')
  const [statesData, setStatesData] = useState<any[]>([])
  const [selectedState, setSelectedState] = useState<string | null>(null)

  const loadReport = useCallback(async () => {
    try {
      setLoading(true)
      const data = await api.get(`/compliance-explorer/client/${clientId}/report`)
      setClientName(data.client_name || '')
      setStatesData(data.states || [])
      if (data.states?.length > 0) {
        setSelectedState(data.states[0].state_code)
      }
    } catch (err) {
      console.error('Failed to load compliance explorer data:', err)
    } finally {
      setLoading(false)
    }
  }, [clientId])

  useEffect(() => { loadReport() }, [loadReport])

  const activeData = statesData.find(s => s.state_code === selectedState)

  if (loading) {
    return (
      <div style={{ padding: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3].map(i => (
            <div key={i} style={{
              height: 80, borderRadius: 8, background: '#F3F4F6',
              animation: 'pulse 1.5s ease-in-out infinite',
            }} />
          ))}
        </div>
      </div>
    )
  }

  if (statesData.length === 0) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <p style={{ fontSize: 14, color: '#6B7280' }}>
          No licensed states found for this client. License data is required to view compliance requirements.
        </p>
      </div>
    )
  }

  return (
    <div style={{ padding: 24, maxWidth: 960, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: '#1B3A5C', margin: 0 }}>
            Compliance Explorer
          </h2>
          <p style={{ fontSize: 13, color: '#9CA3AF', margin: '2px 0 0' }}>
            Licensing requirements for your active states
          </p>
        </div>
        <button
          onClick={() => generatePrintReport(clientName, statesData)}
          style={{
            height: 36, padding: '0 16px', fontSize: 13, fontWeight: 600,
            color: 'white', background: '#035F9E', border: 'none',
            borderRadius: 6, cursor: 'pointer',
          }}
        >
          Generate Report
        </button>
      </div>

      {/* State chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        {statesData.map(s => {
          const active = selectedState === s.state_code
          return (
            <button
              key={s.state_code}
              onClick={() => setSelectedState(s.state_code)}
              style={{
                height: 32, padding: '0 14px', fontSize: 13, fontWeight: 600,
                borderRadius: 16, cursor: 'pointer', border: '1px solid #035F9E',
                background: active ? '#035F9E' : 'white',
                color: active ? 'white' : '#035F9E',
                transition: 'background 0.15s, color 0.15s',
              }}
            >
              {s.state_code}
            </button>
          )
        })}
      </div>

      {/* State name label */}
      {selectedState && (
        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#1B3A5C', margin: '0 0 16px' }}>
          {STATE_NAMES[selectedState] || selectedState}
        </h3>
      )}

      {/* Detail panel */}
      <StateDetail data={activeData} />
    </div>
  )
}
