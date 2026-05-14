'use client'

import { useState, useEffect } from 'react'
import {
  Save, Building2, Phone, Mail, Globe, MapPin,
  CheckCircle, ChevronDown, ChevronRight, Users,
  BarChart3, Layers, Shield, Activity, GraduationCap,
  ClipboardCheck, Landmark, Info
} from 'lucide-react'
import { useClients } from '@/context/ClientContext'

interface ClientSettingsViewProps { clientId: string }

const TIERS = [
  { id: 'launch',          label: 'Launch',          price: '$999/mo',   desc: 'Not yet licensed — foundational setup' },
  { id: 'grow',            label: 'Grow',            price: '$1,499/mo', desc: '1–5 states, light support' },
  { id: 'scale',           label: 'Scale',           price: '$2,599/mo', desc: '6–12 states, CMS & governance reporting' },
  { id: 'thrive',          label: 'Thrive',          price: '$4,999/mo', desc: '13–34 states, full compliance infrastructure' },
  { id: 'enterprise',      label: 'Enterprise',      price: '$5,999/mo', desc: '35+ states, ≤100 LOs' },
  { id: 'enterprise_plus', label: 'Enterprise Plus', price: '$7,999/mo', desc: '35+ states, 101–1,000 LOs' },
]

const ENTITY_TYPES = ['Mortgage Broker','Mortgage Banker','Mortgage Lender','Correspondent Lender','Other']
const STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC']

const MODULE_GROUPS = [
  { id:'licensing', label:'Licensing & NMLS', Icon:Landmark, modules:[
    { id:'company-licensing',    label:'Company Licensing Orders',   desc:'New license applications and renewals' },
    { id:'mlo-licensing',        label:'MLO Licensing',              desc:'Individual loan officer license management' },
    { id:'registered-agent',     label:'Registered Agent Services',  desc:'RA placement and management per state' },
    { id:'state-filings',        label:'State Filings',              desc:'Annual reports and state regulatory filings' },
    { id:'mortgage-call-report', label:'Mortgage Call Report (MCR)', desc:'Quarterly NMLS MCR preparation and filing' },
  ]},
  { id:'compliance_programs', label:'Compliance Programs', Icon:Shield, modules:[
    { id:'loan-audits',          label:'QC / Loan File Audits',      desc:'Quarterly loan audit program' },
    { id:'policies-procedures',  label:'Policies & Procedures (CMS)',desc:'Policy library management and review cycles' },
    { id:'examinations',         label:'Examination Support',        desc:'Regulatory exam prep and response management' },
    { id:'compliance-committee', label:'Compliance Committee',       desc:'Governance meetings and committee management' },
    { id:'compliance-huddle',    label:'Compliance Huddle',          desc:'Regular compliance check-in meetings' },
    { id:'marketing-reviews',    label:'Marketing Reviews',          desc:'Advertising and marketing material compliance review' },
  ]},
  { id:'risk_assessments', label:'Risk Assessments', Icon:BarChart3, modules:[
    { id:'bsa-risk',             label:'BSA/AML Risk Assessment',    desc:'Annual Bank Secrecy Act risk program' },
    { id:'it-security-risk',     label:'IT / Cybersecurity Assessment', desc:'FTC Safeguards Rule / GLBA compliance' },
    { id:'glba-it-security',     label:'GLBA / IT Security Assessment', desc:'Written Information Security Program (WISP)' },
    { id:'compliance-blueprint', label:'Compliance Blueprint',       desc:'Comprehensive baseline compliance review' },
  ]},
  { id:'training', label:'Training & Education', Icon:GraduationCap, modules:[
    { id:'mlo-training',         label:'MLO CE Training Tracking',   desc:'SAFE Act continuing education compliance' },
    { id:'lms-training',         label:'LMS Training Program',       desc:'TalentLMS company-wide training management' },
    { id:'training-audit',       label:'Training Audit',             desc:'Audit training completion and compliance' },
  ]},
  { id:'trackers', label:'Trackers & Tools', Icon:Activity, modules:[
    { id:'suspicious-activity-tracker', label:'SAR / Suspicious Activity Tracker', desc:'Log and track suspicious activity reports' },
    { id:'consumer-complaint-tracker',  label:'Consumer Complaint Tracker',        desc:'Track complaints from receipt to resolution' },
    { id:'vendor-management-tool',      label:'Vendor Management',                 desc:'Track vendor relationships and contracts' },
    { id:'pipeline-management',         label:'Pipeline Management',               desc:'Monitor loan pipeline and origination activity' },
  ]},
  { id:'audit_tools', label:'Audit Tools', Icon:ClipboardCheck, modules:[
    { id:'audit-hound',            label:'Audit Hound',              desc:'Comprehensive audit tracking and management' },
    { id:'bsa-aml-ofac-audit',     label:'BSA/AML & OFAC Audit',     desc:'Full BSA/AML and OFAC compliance audit' },
    { id:'bond-audit',             label:'Bond Audit',               desc:'Surety bond audit and compliance review' },
    { id:'mlo-compensation-audit', label:'MLO Compensation Audit',   desc:'LO compensation structure compliance review' },
    { id:'branch-team-mapping',    label:'Branch & Team Mapping',    desc:'Branch location and team structure management' },
  ]},
]

const ALL_MODULE_IDS = MODULE_GROUPS.flatMap(g => g.modules.map(m => m.id))

const INP = 'w-full px-3 py-2 rounded-md border border-gray-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
const LBL = 'block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1'

export default function ClientSettingsView({ clientId }: ClientSettingsViewProps) {
  const { getClient, updateClient } = useClients()
  const client = getClient(clientId)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [section, setSection] = useState('company')
  const [expanded, setExpanded] = useState<Set<string>>(new Set(MODULE_GROUPS.map(g => g.id)))
  const [form, setForm] = useState({
    name:'', nmlsId:'', email:'', phone:'', website:'', address:'', city:'', state:'', zip:'',
    entityType:'', ein:'', tier:'', assignedManager:'', assignedLicensingSpecialist:'', notes:'',
    enabledModules: ALL_MODULE_IDS,
  })

  useEffect(() => {
    if (client) setForm(p => ({
      ...p,
      name: (client as any).company_name || client.name || '',
      nmlsId: client.nmlsId || '',
      email: client.email || '',
      phone: client.phone || '',
      website: (client as any).website || '',
      address: client.address || '',
      city: (client as any).city || '',
      state: client.state || '',
      zip: (client as any).zipCode || '',
      entityType: client.entityType || '',
      tier: (client as any).tier || '',
      enabledModules: (client as any).enabledModules || ALL_MODULE_IDS,
    }))
  }, [client])

  const toggleMod = (id: string) => setForm(p => ({
    ...p,
    enabledModules: p.enabledModules.includes(id)
      ? p.enabledModules.filter(m => m !== id)
      : [...p.enabledModules, id],
  }))

  const toggleGroup = (gid: string) => {
    const g = MODULE_GROUPS.find(x => x.id === gid)!
    const allOn = g.modules.every(m => form.enabledModules.includes(m.id))
    setForm(p => ({
      ...p,
      enabledModules: allOn
        ? p.enabledModules.filter(id => !g.modules.map(m => m.id).includes(id))
        : [...new Set([...p.enabledModules, ...g.modules.map(m => m.id)])],
    }))
  }

  const save = async () => {
    setSaving(true)
    try {
      await updateClient(clientId, { name: form.name, nmlsId: form.nmlsId, email: form.email, phone: form.phone, state: form.state, entityType: form.entityType } as any)
      await fetch(`/api/clients/${clientId}/services`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ selectedServices: form.enabledModules }) })
      setSaved(true); setTimeout(() => setSaved(false), 3000)
    } catch(e){ console.error(e) } finally { setSaving(false) }
  }

  const navItems = [
    { id:'company', label:'Company Info',         Icon:Building2 },
    { id:'tier',    label:'Tier & Partnership',   Icon:Layers },
    { id:'modules', label:'Active Modules',       Icon:Shield },
    { id:'team',    label:'EASE Team Assignment', Icon:Users },
  ]

  return (
    <div style={{minHeight:'100vh',background:'#FAFBFC'}}>
      {/* Header */}
      <div style={{background:'#fff',borderBottom:'1px solid #E5E7EB',padding:'1.25rem 1.5rem',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <div>
          <h1 style={{fontSize:20,fontWeight:600,color:'#0F172A',margin:0}}>Client Settings</h1>
          <p style={{fontSize:13,color:'#6B7280',margin:'2px 0 0'}}>Company profile, compliance tier, and active service modules</p>
        </div>
        <button onClick={save} disabled={saving} style={{display:'inline-flex',alignItems:'center',gap:6,padding:'8px 16px',borderRadius:6,fontSize:13,fontWeight:500,background:saved?'#16A34A':'#035F9E',color:'#fff',border:'none',cursor:'pointer'}}>
          {saved ? <CheckCircle size={15}/> : <Save size={15}/>}
          {saving?'Saving…':saved?'Saved!':'Save Changes'}
        </button>
      </div>

      <div style={{display:'flex',height:'calc(100vh - 73px)'}}>
        {/* Section nav */}
        <div style={{width:196,background:'#fff',borderRight:'1px solid #E5E7EB',padding:'0.75rem 0',flexShrink:0}}>
          {navItems.map(({id,label,Icon}) => {
            const active = section===id
            return (
              <button key={id} onClick={()=>setSection(id)} style={{display:'flex',alignItems:'center',gap:10,width:'100%',padding:'9px 16px',background:active?'#F9FAFB':'transparent',borderLeft:active?'3px solid #035F9E':'3px solid transparent',border:'none',cursor:'pointer',textAlign:'left',color:active?'#035F9E':'#374151',fontWeight:active?600:500,fontSize:13}}>
                <Icon size={15}/>{label}
              </button>
            )
          })}
        </div>

        <div style={{flex:1,overflowY:'auto',padding:'1.5rem'}}>

          {/* Company Info */}
          {section==='company' && (
            <div style={{maxWidth:720}}>
              <Card title="Company Information">
                <Grid2>
                  <Field span2 label="Legal Company Name">
                    <input className={INP} value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="e.g. Pinnacle Mortgage Group LLC"/>
                  </Field>
                  <Field label="NMLS Company ID">
                    <input className={INP} value={form.nmlsId} onChange={e=>setForm(p=>({...p,nmlsId:e.target.value}))} placeholder="e.g. 1098234"/>
                  </Field>
                  <Field label="EIN">
                    <input className={INP} value={form.ein} onChange={e=>setForm(p=>({...p,ein:e.target.value}))} placeholder="XX-XXXXXXX"/>
                  </Field>
                  <Field label="Entity Type">
                    <select className={INP} value={form.entityType} onChange={e=>setForm(p=>({...p,entityType:e.target.value}))}>
                      <option value="">Select…</option>
                      {ENTITY_TYPES.map(t=><option key={t}>{t}</option>)}
                    </select>
                  </Field>
                  <Field label="State of Formation">
                    <select className={INP} value={form.state} onChange={e=>setForm(p=>({...p,state:e.target.value}))}>
                      <option value="">Select…</option>
                      {STATES.map(s=><option key={s}>{s}</option>)}
                    </select>
                  </Field>
                </Grid2>
              </Card>
              <Card title="Contact & Address">
                <Grid2>
                  <Field label="Primary Email">
                    <input className={INP} type="email" value={form.email} onChange={e=>setForm(p=>({...p,email:e.target.value}))} placeholder="compliance@company.com"/>
                  </Field>
                  <Field label="Phone">
                    <input className={INP} value={form.phone} onChange={e=>setForm(p=>({...p,phone:e.target.value}))} placeholder="(555) 000-0000"/>
                  </Field>
                  <Field span2 label="Website">
                    <input className={INP} value={form.website} onChange={e=>setForm(p=>({...p,website:e.target.value}))} placeholder="https://www.company.com"/>
                  </Field>
                  <Field span2 label="Street Address">
                    <input className={INP} value={form.address} onChange={e=>setForm(p=>({...p,address:e.target.value}))} placeholder="123 Main St"/>
                  </Field>
                  <Field label="City">
                    <input className={INP} value={form.city} onChange={e=>setForm(p=>({...p,city:e.target.value}))}/>
                  </Field>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0.75rem'}}>
                    <Field label="State">
                      <select className={INP} value={form.state} onChange={e=>setForm(p=>({...p,state:e.target.value}))}>
                        <option value="">—</option>
                        {STATES.map(s=><option key={s}>{s}</option>)}
                      </select>
                    </Field>
                    <Field label="ZIP">
                      <input className={INP} value={form.zip} onChange={e=>setForm(p=>({...p,zip:e.target.value}))} placeholder="48xxx"/>
                    </Field>
                  </div>
                </Grid2>
              </Card>
            </div>
          )}

          {/* Tier */}
          {section==='tier' && (
            <div style={{maxWidth:700}}>
              <Card title="Compliance Partnership Tier" subtitle="Select the tier that matches this client's subscription.">
                <div style={{display:'flex',flexDirection:'column',gap:8}}>
                  {TIERS.map(tier=>{
                    const sel = form.tier===tier.id
                    return (
                      <div key={tier.id} onClick={()=>setForm(p=>({...p,tier:tier.id}))} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 16px',borderRadius:8,cursor:'pointer',border:sel?'2px solid #035F9E':'1px solid #E5E7EB',background:sel?'#EFF6FF':'#fff'}}>
                        <div style={{display:'flex',alignItems:'center',gap:12}}>
                          <div style={{width:18,height:18,borderRadius:'50%',border:`2px solid ${sel?'#035F9E':'#D1D5DB'}`,background:sel?'#035F9E':'#fff',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                            {sel && <div style={{width:7,height:7,borderRadius:'50%',background:'#fff'}}/>}
                          </div>
                          <div>
                            <div style={{fontWeight:600,fontSize:14,color:sel?'#035F9E':'#0F172A'}}>{tier.label}</div>
                            <div style={{fontSize:12,color:'#6B7280',marginTop:2}}>{tier.desc}</div>
                          </div>
                        </div>
                        <div style={{fontSize:14,fontWeight:600,color:sel?'#035F9E':'#374151'}}>{tier.price}</div>
                      </div>
                    )
                  })}
                </div>
              </Card>
              <div style={{background:'#FFFBEB',border:'1px solid #FDE68A',borderRadius:8,padding:'0.875rem 1rem',display:'flex',gap:10,marginTop:8}}>
                <Info size={16} color="#92400E" style={{flexShrink:0,marginTop:1}}/>
                <p style={{fontSize:13,color:'#92400E',margin:0}}>Tier sets default module availability but you can override individual modules in <strong>Active Modules</strong>.</p>
              </div>
            </div>
          )}

          {/* Modules */}
          {section==='modules' && (
            <div style={{maxWidth:760}}>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'1rem'}}>
                <div>
                  <h2 style={{fontSize:15,fontWeight:600,color:'#0F172A',margin:0}}>Active Service Modules</h2>
                  <p style={{fontSize:13,color:'#6B7280',marginTop:2}}>Toggle modules on/off. Active modules appear in this client's profile navigation.</p>
                </div>
                <span style={{fontSize:12,color:'#6B7280',background:'#F3F4F6',padding:'4px 10px',borderRadius:6}}>
                  {form.enabledModules.length} / {ALL_MODULE_IDS.length} active
                </span>
              </div>

              {MODULE_GROUPS.map(({id:gid,label:glabel,Icon,modules})=>{
                const exp = expanded.has(gid)
                const allOn = modules.every(m=>form.enabledModules.includes(m.id))
                const someOn = modules.some(m=>form.enabledModules.includes(m.id))
                return (
                  <div key={gid} style={{background:'#fff',border:'1px solid #E5E7EB',borderRadius:8,marginBottom:8,overflow:'hidden',boxShadow:'0 1px 2px rgba(0,0,0,0.05)'}}>
                    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'11px 16px',background:'#F9FAFB',borderBottom:exp?'1px solid #F3F4F6':'none',cursor:'pointer'}}
                      onClick={()=>setExpanded(prev=>{const n=new Set(prev);n.has(gid)?n.delete(gid):n.add(gid);return n})}>
                      <div style={{display:'flex',alignItems:'center',gap:10}}>
                        <Icon size={16} color="#035F9E"/>
                        <span style={{fontWeight:600,fontSize:13,color:'#0F172A'}}>{glabel}</span>
                        <span style={{fontSize:11,color:'#6B7280',background:'#E5E7EB',padding:'1px 7px',borderRadius:9999}}>
                          {modules.filter(m=>form.enabledModules.includes(m.id)).length}/{modules.length}
                        </span>
                      </div>
                      <div style={{display:'flex',alignItems:'center',gap:8}}>
                        <button onClick={e=>{e.stopPropagation();toggleGroup(gid)}} style={{fontSize:11,fontWeight:500,padding:'2px 9px',borderRadius:5,cursor:'pointer',background:allOn?'#ECFDF5':someOn?'#FFFBEB':'#F3F4F6',border:`1px solid ${allOn?'#A7F3D0':someOn?'#FDE68A':'#E5E7EB'}`,color:allOn?'#065F46':someOn?'#92400E':'#6B7280'}}>
                          {allOn?'All On':someOn?'Partial':'All Off'}
                        </button>
                        {exp?<ChevronDown size={14} color="#9CA3AF"/>:<ChevronRight size={14} color="#9CA3AF"/>}
                      </div>
                    </div>
                    {exp && modules.map((mod,i)=>{
                      const on = form.enabledModules.includes(mod.id)
                      return (
                        <div key={mod.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'11px 16px',borderBottom:i<modules.length-1?'1px solid #F9FAFB':'none'}}
                          onMouseEnter={e=>(e.currentTarget.style.background='#F9FAFB')}
                          onMouseLeave={e=>(e.currentTarget.style.background='transparent')}>
                          <div>
                            <div style={{fontSize:13,fontWeight:500,color:on?'#0F172A':'#9CA3AF'}}>{mod.label}</div>
                            <div style={{fontSize:12,color:'#9CA3AF',marginTop:1}}>{mod.desc}</div>
                          </div>
                          <div onClick={()=>toggleMod(mod.id)} style={{width:40,height:22,borderRadius:11,cursor:'pointer',flexShrink:0,background:on?'#035F9E':'#D1D5DB',position:'relative',transition:'background 0.2s'}}>
                            <div style={{position:'absolute',top:3,left:on?21:3,width:16,height:16,borderRadius:'50%',background:'#fff',boxShadow:'0 1px 2px rgba(0,0,0,0.2)',transition:'left 0.2s'}}/>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          )}

          {/* Team */}
          {section==='team' && (
            <div style={{maxWidth:720}}>
              <Card title="EASE Team Assignment" subtitle="Assign EASE team members responsible for this client's compliance program.">
                <Grid2>
                  <Field label="Compliance Manager">
                    <input className={INP} value={form.assignedManager} onChange={e=>setForm(p=>({...p,assignedManager:e.target.value}))} placeholder="e.g. Sarah Johnson"/>
                  </Field>
                  <Field label="Licensing Specialist">
                    <input className={INP} value={form.assignedLicensingSpecialist} onChange={e=>setForm(p=>({...p,assignedLicensingSpecialist:e.target.value}))} placeholder="e.g. Mike Chen"/>
                  </Field>
                  <Field span2 label="Internal Notes (EASE only — not visible to client)">
                    <textarea className={INP} rows={4} value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} placeholder="Internal notes about this client…" style={{resize:'vertical'}}/>
                  </Field>
                </Grid2>
              </Card>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}

// ── Small layout helpers ──────────────────────────────────────────────────────
function Card({title,subtitle,children}:{title:string,subtitle?:string,children:React.ReactNode}){
  return (
    <div style={{background:'#fff',border:'1px solid #E5E7EB',borderRadius:8,boxShadow:'0 1px 2px rgba(0,0,0,0.05)',padding:'1.5rem',marginBottom:'1rem'}}>
      <h2 style={{fontSize:15,fontWeight:600,color:'#0F172A',margin:0,paddingBottom:'0.75rem',borderBottom:'1px solid #F3F4F6',marginBottom:'1rem'}}>{title}</h2>
      {subtitle && <p style={{fontSize:13,color:'#6B7280',marginBottom:'1.25rem',marginTop:-8}}>{subtitle}</p>}
      {children}
    </div>
  )
}
function Grid2({children}:{children:React.ReactNode}){
  return <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'1rem'}}>{children}</div>
}
function Field({label,children,span2=false}:{label:string,children:React.ReactNode,span2?:boolean}){
  return (
    <div style={span2?{gridColumn:'1 / -1'}:{}}>
      <label style={{display:'block',fontSize:11,fontWeight:600,textTransform:'uppercase',letterSpacing:'0.05em',color:'#6B7280',marginBottom:4}}>{label}</label>
      {children}
    </div>
  )
}
