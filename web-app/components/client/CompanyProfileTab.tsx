'use client'

import React, { useEffect, useState, useCallback, useRef } from 'react'
import {
  Building2, User, Phone, Mail, Globe, MapPin, Shield, CreditCard,
  Plus, Pencil, Trash2, Save, X, ChevronRight, ExternalLink, UploadCloud,
  Briefcase, Upload, Image as ImageIcon, Loader2,
} from 'lucide-react'
import ContractTab from '@/components/client/ContractTab'
import NMLSImportTab from '@/components/client/NMLSImportTab'
import ClientTabHeader, { ClientSubTab } from './ClientTabHeader'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface CompanyProfile {
  id: string
  company_name: string
  nmls_number: string | null
  entity_type: string | null
  client_type: string | null
  state_of_formation: string | null
  ein: string | null
  dba_name: string | null
  watchlist: boolean
  website: string | null
  primary_contact_name: string | null
  primary_contact_email: string | null
  primary_contact_phone: string | null
  address_line1: string | null
  address_line2: string | null
  city: string | null
  state: string | null
  zip_code: string | null
  service_tier: string | null
  monthly_subscription: number | null
  contract_start_date: string | null
  stripe_customer_id: string | null
  billing_status: string | null
  relationship_owner_id: string | null
  handles_registered_agent: boolean
  control_persons: ControlPerson[]
}

interface ControlPerson {
  id: string
  person_name: string
  nmls_id: string | null
  title: string | null
  ownership_pct: number | null
  role_type: string
  background_check_status: string
  credit_report_date: string | null
  status: string
}

interface Branch {
  id: string
  branch_name: string
  nmls_number: string | null
  city: string | null
  state: string | null
  zip_code: string | null
  status: string | null
}

interface BrandingRow {
  id: string | null
  legal_name: string | null
  primary_dba: string | null
  primary_website: string | null
  primary_logo_url: string | null
  primary_favicon_url: string | null
}

interface DbaRow {
  id: string
  dba_name: string
  nmls_id: string | null
  state_jurisdictions: string[]
  is_primary: boolean
  is_active: boolean
  notes: string | null
}

interface ContactRow {
  id: string
  name: string
  title: string | null
  email: string | null
  phone: string | null
  roles: string[]
}

interface TeamRow {
  id: string
  name: string
  team_type: string
  branch_id: string | null
  branch_name: string | null
  dba_id: string | null
  dba_name: string | null
  manager_id: string | null
  description: string | null
  is_active: boolean
  notes: string | null
}

interface TeamMember {
  id: string
  full_name: string | null
  email: string
  role: string | null
}

interface Props {
  clientId: string
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const NAVY = '#1B3A5C'
const BLUE = '#035F9E'
const GREEN = '#28A745'
const ORANGE = '#F5A623'
const RED = '#DC3545'

// Option lists — keep in sync with OnboardingStepOverview to avoid drift
const ENTITY_TYPE_OPTIONS = ['Corporation', 'LLC', 'Partnership', 'Sole Proprietorship', 'Other']
const NMLS_STATUS_OPTIONS = [
  { value: '', label: 'Select status…' },
  { value: 'active', label: 'Active — has NMLS ID' },
  { value: 'pending', label: 'Pending — application in progress' },
  { value: 'not_filed', label: 'Not yet filed' },
]
const CATEGORY_OPTIONS = [
  { value: '', label: 'Select category…' },
  { value: 'broker', label: 'Broker' },
  { value: 'broker_shop', label: 'Broker Shop' },
  { value: 'lender', label: 'Lender' },
  { value: 'servicer', label: 'Servicer' },
  { value: 'other', label: 'Other' },
]
const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
  'DC', 'PR',
]
const MONTHS = [
  { value: '', label: '—' },
  { value: '1', label: 'January' }, { value: '2', label: 'February' },
  { value: '3', label: 'March' }, { value: '4', label: 'April' },
  { value: '5', label: 'May' }, { value: '6', label: 'June' },
  { value: '7', label: 'July' }, { value: '8', label: 'August' },
  { value: '9', label: 'September' }, { value: '10', label: 'October' },
  { value: '11', label: 'November' }, { value: '12', label: 'December' },
]
const DAYS = ['', ...Array.from({ length: 31 }, (_, i) => String(i + 1))]

function maskStripe(id: string | null): string {
  if (!id) return '—'
  return `${id.slice(0, 4)}...${id.slice(-4)}`
}

function badge(text: string, color: string) {
  return (
    <span style={{
      background: color + '1a',
      color,
      border: `1px solid ${color}44`,
      borderRadius: 4,
      padding: '2px 8px',
      fontSize: 12,
      fontWeight: 600,
    }}>
      {text}
    </span>
  )
}

function tierColor(tier: string | null) {
  if (!tier) return BLUE
  const t = tier.toLowerCase()
  if (t.includes('enterprise') || t.includes('premium')) return NAVY
  if (t.includes('standard')) return BLUE
  return ORANGE
}

function bgCheckColor(s: string) {
  if (s === 'passed') return GREEN
  if (s === 'failed') return RED
  return ORANGE
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export default function CompanyProfileTab({ clientId }: Props) {
  const [activeTab, setActiveTab] = useState<'details' | 'mu1' | 'contract' | 'nmls-import'>('details')
  const [profile, setProfile] = useState<CompanyProfile | null>(null)
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)

  // Company details form state
  const [detailsForm, setDetailsForm] = useState<Record<string, string | boolean>>({})
  const [saving, setSaving] = useState(false)

  // Relationship owner state
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [relationshipOwnerId, setRelationshipOwnerId] = useState<string>('')
  const [savingOwner, setSavingOwner] = useState(false)

  // Registered agent flag state
  const [handlesRegisteredAgent, setHandlesRegisteredAgent] = useState(false)
  const [savingRA, setSavingRA] = useState(false)

  // Control persons state
  const [cpList, setCpList] = useState<ControlPerson[]>([])
  const [editingCp, setEditingCp] = useState<ControlPerson | null>(null)
  const [addingCp, setAddingCp] = useState(false)
  const [cpForm, setCpForm] = useState<Partial<ControlPerson>>({})

  // Profile-extras (branding / dbas / contacts / teams)
  const [branding, setBranding] = useState<BrandingRow>({ id: null, legal_name: '', primary_dba: '', primary_website: '', primary_logo_url: '', primary_favicon_url: '' })
  const [savingBranding, setSavingBranding] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [uploadingFavicon, setUploadingFavicon] = useState(false)
  const logoFileInputRef = useRef<HTMLInputElement>(null)
  const faviconFileInputRef = useRef<HTMLInputElement>(null)
  const [dbas, setDbas] = useState<DbaRow[]>([])
  const [editingDbaId, setEditingDbaId] = useState<string | null>(null)
  const [addingDba, setAddingDba] = useState(false)
  const [dbaForm, setDbaForm] = useState<Partial<DbaRow>>({})
  const [contacts, setContacts] = useState<ContactRow[]>([])
  const [editingContactId, setEditingContactId] = useState<string | null>(null)
  const [addingContact, setAddingContact] = useState(false)
  const [contactForm, setContactForm] = useState<Partial<ContactRow>>({})
  const [teams, setTeams] = useState<TeamRow[]>([])
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null)
  const [addingTeam, setAddingTeam] = useState<'Corporate Team' | 'DBA Team' | null>(null)
  const [teamForm, setTeamForm] = useState<Partial<TeamRow>>({})

  // Branches CRUD
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null)
  const [addingBranch, setAddingBranch] = useState(false)
  const [branchForm, setBranchForm] = useState<Partial<Branch> & { nmls_branch_id?: string; address?: string; zip_code?: string }>({})

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3500)
  }

  const loadProfile = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/clients/${clientId}/company-profile`)
      if (!res.ok) throw new Error('Failed to load')
      const data: CompanyProfile = await res.json()
      setProfile(data)
      setCpList(data.control_persons ?? [])
      setDetailsForm({
        company_name: data.company_name ?? '',
        entity_type: data.entity_type ?? '',
        client_type: data.client_type ?? '',
        state_of_formation: data.state_of_formation ?? '',
        nmls_id: (data as any).nmls_id ?? (data as any).nmls_number ?? '',
        nmls_status: (data as any).nmls_status ?? '',
        ein: data.ein ?? '',
        county: (data as any).county ?? '',
        formation_date: (data as any).formation_date
          ? String((data as any).formation_date).slice(0, 10)
          : '',
        fiscal_year_end_month: (data as any).fiscal_year_end_month != null
          ? String((data as any).fiscal_year_end_month)
          : '',
        fiscal_year_end_day: (data as any).fiscal_year_end_day != null
          ? String((data as any).fiscal_year_end_day)
          : '',
        primary_contact_name: data.primary_contact_name ?? '',
        primary_contact_email: data.primary_contact_email ?? '',
        primary_contact_phone: data.primary_contact_phone ?? '',
        address_line1: data.address_line1 ?? '',
        address_line2: data.address_line2 ?? '',
        city: data.city ?? '',
        state: data.state ?? '',
        zip_code: data.zip_code ?? '',
        watchlist: data.watchlist ?? false,
      })
      setRelationshipOwnerId(data.relationship_owner_id ?? '')
      setHandlesRegisteredAgent(data.handles_registered_agent ?? false)
    } catch {
      showToast('Failed to load company profile', false)
    } finally {
      setLoading(false)
    }
  }, [clientId])

  const loadBranches = useCallback(async () => {
    try {
      const res = await fetch(`/api/clients/${clientId}/profile-branches`)
      if (!res.ok) return
      const data = await res.json()
      setBranches(data?.branches ?? data ?? [])
    } catch { /* non-critical */ }
  }, [clientId])

  const loadTeamMembers = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/team-members')
      if (!res.ok) return
      const data = await res.json()
      setTeamMembers(Array.isArray(data) ? data : [])
    } catch { /* non-critical */ }
  }, [])

  const loadExtras = useCallback(async () => {
    try {
      const res = await fetch(`/api/clients/${clientId}/profile-extras`)
      if (!res.ok) return
      const data = await res.json()
      setBranding(data.branding ?? { id: null, legal_name: '', primary_dba: '', primary_website: '', primary_logo_url: '', primary_favicon_url: '' })
      setDbas(Array.isArray(data.dbas) ? data.dbas : [])
      setContacts(Array.isArray(data.contacts) ? data.contacts : [])
      setTeams(Array.isArray(data.teams) ? data.teams : [])
    } catch { /* non-critical */ }
  }, [clientId])

  useEffect(() => {
    loadProfile()
    loadBranches()
    loadTeamMembers()
    loadExtras()
  }, [loadProfile, loadBranches, loadTeamMembers, loadExtras])

  // ── Logo upload ───────────────────────────────────────────────────────────
  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
    if (!allowed.includes(file.type)) {
      showToast('Invalid file type. Use JPEG/PNG/GIF/WebP/SVG.', false)
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('File too large. Max 5MB.', false)
      return
    }
    setUploadingLogo(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch(`/api/clients/${clientId}/branding/logo`, { method: 'POST', body: fd })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Upload failed')
      }
      const { logoUrl } = await res.json()
      setBranding(prev => ({ ...prev, primary_logo_url: logoUrl }))
      showToast('Logo uploaded')
    } catch (err: any) {
      showToast(err.message || 'Logo upload failed', false)
    } finally {
      setUploadingLogo(false)
      if (logoFileInputRef.current) logoFileInputRef.current.value = ''
    }
  }

  const removeLogo = async () => {
    if (!confirm('Remove the current logo?')) return
    try {
      const res = await fetch(`/api/clients/${clientId}/branding/logo`, { method: 'DELETE' })
      if (!res.ok && res.status !== 204) throw new Error()
      setBranding(prev => ({ ...prev, primary_logo_url: null }))
      showToast('Logo removed')
    } catch {
      showToast('Failed to remove logo', false)
    }
  }

  // ── Favicon upload ────────────────────────────────────────────────────────
  const handleFaviconFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const allowed = ['image/x-icon', 'image/vnd.microsoft.icon', 'image/png', 'image/svg+xml', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp']
    if (!allowed.includes(file.type)) {
      showToast('Invalid file type. Use ICO/PNG/SVG.', false)
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('File too large. Max 2MB for favicons.', false)
      return
    }
    setUploadingFavicon(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch(`/api/clients/${clientId}/branding/favicon`, { method: 'POST', body: fd })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Upload failed')
      }
      const { faviconUrl } = await res.json()
      setBranding(prev => ({ ...prev, primary_favicon_url: faviconUrl }))
      showToast('Favicon uploaded')
    } catch (err: any) {
      showToast(err.message || 'Favicon upload failed', false)
    } finally {
      setUploadingFavicon(false)
      if (faviconFileInputRef.current) faviconFileInputRef.current.value = ''
    }
  }

  const removeFavicon = async () => {
    if (!confirm('Remove the current favicon?')) return
    try {
      const res = await fetch(`/api/clients/${clientId}/branding/favicon`, { method: 'DELETE' })
      if (!res.ok && res.status !== 204) throw new Error()
      setBranding(prev => ({ ...prev, primary_favicon_url: null }))
      showToast('Favicon removed')
    } catch {
      showToast('Failed to remove favicon', false)
    }
  }

  // ── Branding save ─────────────────────────────────────────────────────────
  const saveBranding = async () => {
    setSavingBranding(true)
    try {
      const res = await fetch(`/api/clients/${clientId}/profile-branding`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          legal_name: branding.legal_name || null,
          primary_dba: branding.primary_dba || null,
          primary_website: branding.primary_website || null,
          primary_logo_url: branding.primary_logo_url || null,
        }),
      })
      if (!res.ok) throw new Error()
      showToast('Branding saved')
    } catch {
      showToast('Failed to save branding', false)
    } finally {
      setSavingBranding(false)
    }
  }

  // ── DBA CRUD ──────────────────────────────────────────────────────────────
  const saveDba = async () => {
    if (!dbaForm.dba_name?.trim()) { showToast('DBA name is required', false); return }
    try {
      if (editingDbaId) {
        const res = await fetch(`/api/clients/${clientId}/profile-dbas/${editingDbaId}`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(dbaForm),
        })
        if (!res.ok) throw new Error()
      } else {
        const res = await fetch(`/api/clients/${clientId}/profile-dbas`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(dbaForm),
        })
        if (!res.ok) throw new Error()
      }
      await loadExtras()
      setEditingDbaId(null); setAddingDba(false); setDbaForm({})
      showToast('DBA saved')
    } catch { showToast('Failed to save DBA', false) }
  }

  const deleteDba = async (id: string) => {
    if (!confirm('Remove this DBA?')) return
    try {
      const res = await fetch(`/api/clients/${clientId}/profile-dbas/${id}`, { method: 'DELETE' })
      if (!res.ok && res.status !== 204) throw new Error()
      setDbas(prev => prev.filter(d => d.id !== id))
      showToast('DBA removed')
    } catch { showToast('Failed to remove DBA', false) }
  }

  // ── Contact CRUD ──────────────────────────────────────────────────────────
  const saveContact = async () => {
    if (!contactForm.name?.trim() || !contactForm.email?.trim()) { showToast('Name + email required', false); return }
    try {
      if (editingContactId) {
        const res = await fetch(`/api/clients/${clientId}/contacts/${editingContactId}`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(contactForm),
        })
        if (!res.ok) throw new Error()
      } else {
        const res = await fetch(`/api/clients/${clientId}/contacts`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(contactForm),
        })
        if (!res.ok) throw new Error()
      }
      await loadExtras()
      setEditingContactId(null); setAddingContact(false); setContactForm({})
      showToast('Contact saved')
    } catch { showToast('Failed to save contact', false) }
  }

  const deleteContact = async (id: string) => {
    if (!confirm('Remove this contact?')) return
    try {
      const res = await fetch(`/api/clients/${clientId}/contacts/${id}`, { method: 'DELETE' })
      if (!res.ok && res.status !== 204) throw new Error()
      setContacts(prev => prev.filter(c => c.id !== id))
      showToast('Contact removed')
    } catch { showToast('Failed to remove contact', false) }
  }

  // ── Team CRUD ─────────────────────────────────────────────────────────────
  const saveTeam = async () => {
    if (!teamForm.name?.trim()) { showToast('Team name is required', false); return }
    try {
      if (editingTeamId) {
        const res = await fetch(`/api/clients/${clientId}/profile-teams/${editingTeamId}`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(teamForm),
        })
        if (!res.ok) throw new Error()
      } else {
        const res = await fetch(`/api/clients/${clientId}/profile-teams`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(teamForm),
        })
        if (!res.ok) throw new Error()
      }
      await loadExtras()
      setEditingTeamId(null); setAddingTeam(null); setTeamForm({})
      showToast('Team saved')
    } catch { showToast('Failed to save team', false) }
  }

  const deleteTeam = async (id: string) => {
    if (!confirm('Remove this team?')) return
    try {
      const res = await fetch(`/api/clients/${clientId}/profile-teams/${id}`, { method: 'DELETE' })
      if (!res.ok && res.status !== 204) throw new Error()
      setTeams(prev => prev.filter(t => t.id !== id))
      showToast('Team removed')
    } catch { showToast('Failed to remove team', false) }
  }

  // ── Branch CRUD ───────────────────────────────────────────────────────────
  const saveBranch = async () => {
    if (!branchForm.branch_name?.trim() && !(branchForm as any).name?.trim()) {
      showToast('Branch name is required', false); return
    }
    try {
      const body = {
        name: branchForm.branch_name || (branchForm as any).name,
        nmls_branch_id: branchForm.nmls_branch_id || branchForm.nmls_number || null,
        address: branchForm.address || null,
        city: branchForm.city || null,
        state: branchForm.state || null,
        zip_code: branchForm.zip_code || null,
        status: branchForm.status || 'active',
      }
      if (editingBranchId) {
        const res = await fetch(`/api/clients/${clientId}/profile-branches/${editingBranchId}`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!res.ok) throw new Error()
      } else {
        const res = await fetch(`/api/clients/${clientId}/profile-branches`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!res.ok) throw new Error()
      }
      await loadBranches()
      setEditingBranchId(null); setAddingBranch(false); setBranchForm({})
      showToast('Branch saved')
    } catch { showToast('Failed to save branch', false) }
  }

  const deleteBranch = async (id: string) => {
    if (!confirm('Remove this branch?')) return
    try {
      const res = await fetch(`/api/clients/${clientId}/profile-branches/${id}`, { method: 'DELETE' })
      if (!res.ok && res.status !== 204) throw new Error()
      setBranches(prev => prev.filter(b => b.id !== id))
      showToast('Branch removed')
    } catch { showToast('Failed to remove branch', false) }
  }

  // ---------------------------------------------------------------------------
  // Save company details
  // ---------------------------------------------------------------------------
  const saveDetails = async () => {
    setSaving(true)
    try {
      // Coerce select-driven numeric fields back to numbers and drop empty strings.
      const payload: any = { ...detailsForm }
      for (const k of ['fiscal_year_end_month', 'fiscal_year_end_day']) {
        if (payload[k] === '' || payload[k] == null) {
          delete payload[k]
        } else {
          payload[k] = parseInt(String(payload[k]), 10)
        }
      }
      if (!payload.formation_date) delete payload.formation_date
      // Save clients table (Identity / Address / Primary Contact)
      const res = await fetch(`/api/clients/${clientId}/company-profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error('Save failed')
      // Save Branding (client_branding table) in the same flow
      await fetch(`/api/clients/${clientId}/profile-branding`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          legal_name: branding.legal_name || null,
          primary_dba: branding.primary_dba || null,
          primary_website: branding.primary_website || null,
        }),
      })
      showToast('Company details saved')
    } catch {
      showToast('Failed to save', false)
    } finally {
      setSaving(false)
    }
  }

  // ---------------------------------------------------------------------------
  // Relationship owner change
  // ---------------------------------------------------------------------------
  const handleOwnerChange = async (ownerId: string) => {
    setSavingOwner(true)
    const prev = relationshipOwnerId
    setRelationshipOwnerId(ownerId)
    try {
      const res = await fetch(`/api/clients/${clientId}/relationship-owner`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner_id: ownerId || null }),
      })
      if (!res.ok) throw new Error('Save failed')
      showToast('Relationship owner updated')
    } catch {
      setRelationshipOwnerId(prev)
      showToast('Failed to update relationship owner', false)
    } finally {
      setSavingOwner(false)
    }
  }

  // ---------------------------------------------------------------------------
  // Registered agent flag toggle
  // ---------------------------------------------------------------------------
  const handleRegisteredAgentToggle = async (checked: boolean) => {
    setSavingRA(true)
    const prev = handlesRegisteredAgent
    setHandlesRegisteredAgent(checked)
    try {
      const res = await fetch(`/api/clients/${clientId}/registered-agent`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handles_registered_agent: checked }),
      })
      if (!res.ok) throw new Error('Save failed')
      showToast('Registered agent setting updated')
    } catch {
      setHandlesRegisteredAgent(prev)
      showToast('Failed to update registered agent setting', false)
    } finally {
      setSavingRA(false)
    }
  }

  // ---------------------------------------------------------------------------
  // Control person CRUD
  // ---------------------------------------------------------------------------
  const saveCp = async () => {
    try {
      if (editingCp) {
        const res = await fetch(`/api/clients/${clientId}/control-persons/${editingCp.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cpForm),
        })
        if (!res.ok) throw new Error()
        const updated = await res.json()
        setCpList(prev => prev.map(p => p.id === updated.id ? { ...p, ...updated } : p))
        showToast('Control person updated')
      } else {
        const res = await fetch(`/api/clients/${clientId}/control-persons`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cpForm),
        })
        if (!res.ok) throw new Error()
        const created = await res.json()
        setCpList(prev => [...prev, created])
        showToast('Control person added')
      }
      setEditingCp(null)
      setAddingCp(false)
      setCpForm({})
    } catch {
      showToast('Failed to save control person', false)
    }
  }

  const deleteCp = async (id: string) => {
    if (!confirm('Remove this control person?')) return
    try {
      const res = await fetch(`/api/clients/${clientId}/control-persons/${id}`, { method: 'DELETE' })
      if (!res.ok && res.status !== 204) throw new Error()
      setCpList(prev => prev.filter(p => p.id !== id))
      showToast('Control person removed')
    } catch {
      showToast('Failed to remove', false)
    }
  }

  const startEdit = (cp: ControlPerson) => {
    setEditingCp(cp)
    setAddingCp(false)
    setCpForm({
      person_name: cp.person_name,
      nmls_id: cp.nmls_id ?? '',
      title: cp.title ?? '',
      ownership_pct: cp.ownership_pct ?? undefined,
      role_type: cp.role_type,
      background_check_status: cp.background_check_status,
      credit_report_date: cp.credit_report_date ?? '',
    })
  }

  const startAdd = () => {
    setAddingCp(true)
    setEditingCp(null)
    setCpForm({ role_type: 'officer', background_check_status: 'pending' })
  }

  // ---------------------------------------------------------------------------
  // Manage Billing portal
  // ---------------------------------------------------------------------------
  const manageBilling = async () => {
    try {
      const res = await fetch(`/api/billing/${clientId}/portal-session`, { method: 'POST' })
      if (!res.ok) throw new Error()
      const { url } = await res.json()
      window.open(url, '_blank')
    } catch {
      showToast('Failed to open billing portal', false)
    }
  }

  // ---------------------------------------------------------------------------
  // Render helpers
  // ---------------------------------------------------------------------------
  const inputClasses = "w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#035F9E]/30 focus:border-[#035F9E] transition-colors"
  const inputClassesReadonly = "w-full px-3 py-2 border border-slate-200 rounded-md text-sm text-slate-500 bg-slate-50 cursor-not-allowed"
  const labelClasses = "block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5"
  const sectionTitleClasses = "text-xs font-semibold text-[#1B3A5C] uppercase tracking-wider mb-3"

  const fieldGroup = (label: string, key: string, readOnly = false) => (
    <div>
      <label className={labelClasses}>{label}</label>
      <input
        className={readOnly ? inputClassesReadonly : inputClasses}
        readOnly={readOnly}
        value={String(detailsForm[key] ?? '')}
        onChange={e => !readOnly && setDetailsForm(prev => ({ ...prev, [key]: e.target.value }))}
      />
    </div>
  )

  const cpInputClasses = "w-full px-2 py-1 border border-slate-300 rounded text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#035F9E]/30 focus:border-[#035F9E]"

  const CpFormRow = () => (
    <tr className="bg-blue-50">
      {(['person_name', 'nmls_id', 'title', 'ownership_pct', 'role_type', 'background_check_status'] as const).map(f => (
        <td key={f} className="px-3 py-1.5">
          <input
            className={cpInputClasses}
            placeholder={f.replace(/_/g, ' ')}
            value={String((cpForm as any)[f] ?? '')}
            onChange={e => setCpForm(prev => ({ ...prev, [f]: e.target.value }))}
          />
        </td>
      ))}
      <td className="px-3 py-1.5 whitespace-nowrap">
        <button
          onClick={saveCp}
          className="mr-1.5 inline-flex items-center gap-1 px-2.5 py-1 bg-[#28A745] hover:bg-[#22923D] text-white rounded text-xs font-medium transition-colors"
        >
          <Save size={13} />Save
        </button>
        <button
          onClick={() => { setAddingCp(false); setEditingCp(null); setCpForm({}) }}
          className="inline-flex items-center px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs transition-colors"
        >
          <X size={13} />
        </button>
      </td>
    </tr>
  )

  if (loading) return <div style={{ padding: 32, textAlign: 'center', color: '#6b7280' }}>Loading...</div>

  // ---------------------------------------------------------------------------
  // Sub-tab navigation
  // ---------------------------------------------------------------------------
  type CompanyTabId = 'details' | 'mu1' | 'contract' | 'nmls-import'
  const SUB_TABS: ReadonlyArray<ClientSubTab<CompanyTabId>> = [
    { key: 'details', label: 'Company Details', Icon: Building2 as any },
    { key: 'mu1', label: 'MU1 / Organization', Icon: Shield as any },
    { key: 'contract', label: 'Contract & Subscription', Icon: Briefcase as any },
    { key: 'nmls-import', label: 'NMLS Import', Icon: UploadCloud as any },
  ]

  return (
    <div className="w-full" style={{ fontFamily: 'Inter, sans-serif', position: 'relative' }}>
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 20, right: 24, zIndex: 9999,
          background: toast.ok ? GREEN : RED, color: '#fff',
          padding: '10px 18px', borderRadius: 8, fontSize: 14, fontWeight: 600,
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        }}>
          {toast.msg}
        </div>
      )}

      <ClientTabHeader<CompanyTabId>
        title="Company Profile"
        subtitle="Legal entity, MU1 organization, and NMLS data"
        subTabs={SUB_TABS}
        activeSubTabKey={activeTab}
        onSubTabChange={setActiveTab}
      />
      <div style={{ padding: 24 }}>

      {/* ------------------------------------------------------------------ */}
      {/* Sub-tab 1: Company Details                                          */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'details' && (
        <div className="w-full space-y-6">
          {/* Identity */}
          <div className="bg-white rounded-lg border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
              <Building2 size={16} className="text-[#1B3A5C]" />
              <h3 className="text-base font-semibold text-[#1B3A5C]">Identity</h3>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-5">
              {fieldGroup('Legal Name', 'company_name')}
              <div>
                <label className={labelClasses}>NMLS Status</label>
                <select className={inputClasses}
                  value={String(detailsForm.nmls_status ?? '')}
                  onChange={e => setDetailsForm(prev => ({ ...prev, nmls_status: e.target.value }))}>
                  {NMLS_STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              {fieldGroup('NMLS ID', 'nmls_id')}
              <div>
                <label className={labelClasses}>Entity Type</label>
                <select className={inputClasses}
                  value={String(detailsForm.entity_type ?? '')}
                  onChange={e => setDetailsForm(prev => ({ ...prev, entity_type: e.target.value }))}>
                  <option value="">Select entity type…</option>
                  {ENTITY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Category</label>
                <select className={inputClasses}
                  value={String(detailsForm.client_type ?? '')}
                  onChange={e => setDetailsForm(prev => ({ ...prev, client_type: e.target.value }))}>
                  {CATEGORY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              {fieldGroup('EIN', 'ein')}
              <div>
                <label className={labelClasses}>State of Formation</label>
                <select className={inputClasses}
                  value={String(detailsForm.state_of_formation ?? '')}
                  onChange={e => setDetailsForm(prev => ({ ...prev, state_of_formation: e.target.value }))}>
                  <option value="">Select state…</option>
                  {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Date of Formation</label>
                <input type="date" className={inputClasses}
                  value={String(detailsForm.formation_date ?? '')}
                  onChange={e => setDetailsForm(prev => ({ ...prev, formation_date: e.target.value }))} />
              </div>
              <div>
                <label className={labelClasses}>Fiscal Year End Month</label>
                <select className={inputClasses}
                  value={String(detailsForm.fiscal_year_end_month ?? '')}
                  onChange={e => setDetailsForm(prev => ({ ...prev, fiscal_year_end_month: e.target.value }))}>
                  {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Fiscal Year End Day</label>
                <select className={inputClasses}
                  value={String(detailsForm.fiscal_year_end_day ?? '')}
                  onChange={e => setDetailsForm(prev => ({ ...prev, fiscal_year_end_day: e.target.value }))}>
                  {DAYS.map(d => <option key={d} value={d}>{d || '—'}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Ownership & Relationship */}
          <div className="bg-white rounded-lg border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
              <User size={16} className="text-[#1B3A5C]" />
              <h3 className="text-base font-semibold text-[#1B3A5C]">Ownership & Relationship</h3>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
              <div>
                <label className={labelClasses}>Relationship Owner</label>
                <select
                  className={savingOwner ? inputClassesReadonly : inputClasses}
                  value={relationshipOwnerId}
                  disabled={savingOwner}
                  onChange={e => handleOwnerChange(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => (
                    <option key={m.id} value={m.id}>{m.full_name || m.email}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-3 md:pt-7">
                <button
                  type="button"
                  role="switch"
                  aria-checked={handlesRegisteredAgent}
                  disabled={savingRA}
                  onClick={() => handleRegisteredAgentToggle(!handlesRegisteredAgent)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${handlesRegisteredAgent ? 'bg-[#035F9E]' : 'bg-slate-300'}`}
                >
                  <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${handlesRegisteredAgent ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
                <span className="text-sm font-medium text-slate-700">Handles Registered Agent</span>
              </div>
            </div>
          </div>

          {/* Primary Contact */}
          <div className="bg-white rounded-lg border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
              <Mail size={16} className="text-[#1B3A5C]" />
              <h3 className="text-base font-semibold text-[#1B3A5C]">Primary Contact</h3>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-5">
              {fieldGroup('Contact Name', 'primary_contact_name')}
              {fieldGroup('Email', 'primary_contact_email')}
              {fieldGroup('Phone', 'primary_contact_phone')}
            </div>
          </div>

          {/* Address */}
          <div className="bg-white rounded-lg border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
              <MapPin size={16} className="text-[#1B3A5C]" />
              <h3 className="text-base font-semibold text-[#1B3A5C]">Address</h3>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
              {fieldGroup('Address Line 1', 'address_line1')}
              {fieldGroup('Address Line 2', 'address_line2')}
              {fieldGroup('City', 'city')}
              <div>
                <label className={labelClasses}>State</label>
                <select className={inputClasses}
                  value={String(detailsForm.state ?? '')}
                  onChange={e => setDetailsForm(prev => ({ ...prev, state: e.target.value }))}>
                  <option value="">Select state…</option>
                  {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {fieldGroup('ZIP Code', 'zip_code')}
              {fieldGroup('County', 'county')}
            </div>
          </div>

          {/* Branding */}
          <div className="bg-white rounded-lg border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
              <Globe size={16} className="text-[#1B3A5C]" />
              <h3 className="text-base font-semibold text-[#1B3A5C]">Branding</h3>
              <span className="text-xs text-slate-500 ml-2">Saved with the page-level Save Changes button</span>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
              <div>
                <label className={labelClasses}>Legal Name (override)</label>
                <input className={inputClasses} value={branding.legal_name ?? ''}
                  onChange={e => setBranding({ ...branding, legal_name: e.target.value })}
                  placeholder="Defaults to Identity legal name" />
              </div>
              <div>
                <label className={labelClasses}>Primary DBA</label>
                <input className={inputClasses} value={branding.primary_dba ?? ''}
                  onChange={e => setBranding({ ...branding, primary_dba: e.target.value })} />
              </div>
              <div className="md:col-span-2">
                <label className={labelClasses}>Primary Website</label>
                <input className={inputClasses} value={branding.primary_website ?? ''}
                  onChange={e => setBranding({ ...branding, primary_website: e.target.value })}
                  placeholder="https://..." />
              </div>
              <div>
                <label className={labelClasses}>Primary Logo</label>
                <div className="flex items-center gap-4 flex-wrap">
                  {branding.primary_logo_url ? (
                    <img
                      src={branding.primary_logo_url}
                      alt="Logo"
                      className="h-16 w-auto max-w-[200px] object-contain border border-slate-200 rounded bg-white p-1"
                    />
                  ) : (
                    <div className="h-16 w-32 flex items-center justify-center border border-dashed border-slate-300 rounded text-slate-400">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => logoFileInputRef.current?.click()}
                    disabled={uploadingLogo}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-sm font-medium transition-colors disabled:opacity-50"
                  >
                    {uploadingLogo ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                    {branding.primary_logo_url ? 'Replace' : 'Upload Logo'}
                  </button>
                  {branding.primary_logo_url && (
                    <button
                      type="button"
                      onClick={removeLogo}
                      className="inline-flex items-center gap-1 px-2 py-1.5 bg-red-50 hover:bg-red-100 text-[#DC3545] rounded-md text-xs font-medium transition-colors"
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  )}
                  <input
                    ref={logoFileInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/svg+xml"
                    onChange={handleLogoFile}
                    className="hidden"
                  />
                </div>
                <p className="mt-2 text-xs text-slate-400">Supported: JPEG, PNG, GIF, WebP, SVG · Max 5MB</p>
              </div>

              <div>
                <label className={labelClasses}>Favicon</label>
                <div className="flex items-center gap-4 flex-wrap">
                  {branding.primary_favicon_url ? (
                    <img
                      src={branding.primary_favicon_url}
                      alt="Favicon"
                      className="h-10 w-10 object-contain border border-slate-200 rounded bg-white p-1"
                    />
                  ) : (
                    <div className="h-10 w-10 flex items-center justify-center border border-dashed border-slate-300 rounded text-slate-400">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => faviconFileInputRef.current?.click()}
                    disabled={uploadingFavicon}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-sm font-medium transition-colors disabled:opacity-50"
                  >
                    {uploadingFavicon ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                    {branding.primary_favicon_url ? 'Replace' : 'Upload Favicon'}
                  </button>
                  {branding.primary_favicon_url && (
                    <button
                      type="button"
                      onClick={removeFavicon}
                      className="inline-flex items-center gap-1 px-2 py-1.5 bg-red-50 hover:bg-red-100 text-[#DC3545] rounded-md text-xs font-medium transition-colors"
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  )}
                  <input
                    ref={faviconFileInputRef}
                    type="file"
                    accept="image/x-icon,image/vnd.microsoft.icon,image/png,image/svg+xml,image/jpeg,image/jpg,image/gif,image/webp"
                    onChange={handleFaviconFile}
                    className="hidden"
                  />
                </div>
                <p className="mt-2 text-xs text-slate-400">Supported: ICO, PNG, SVG · Max 2MB · 16×16, 32×32, or 48×48 recommended</p>
              </div>
            </div>
          </div>

          {/* DBAs */}
          <div className="bg-white rounded-lg border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Briefcase size={16} className="text-[#1B3A5C]" />
                <h3 className="text-base font-semibold text-[#1B3A5C]">DBAs</h3>
                <span className="text-xs text-slate-500">({dbas.length})</span>
              </div>
              <button
                onClick={() => { setAddingDba(true); setEditingDbaId(null); setDbaForm({ is_active: true, is_primary: false, state_jurisdictions: [] }) }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#035F9E] hover:bg-[#024978] text-white rounded-md text-xs font-semibold transition-colors"
              >
                <Plus size={14} /> Add DBA
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    {['DBA Name', 'NMLS ID', 'States', 'Primary', 'Active', 'Actions'].map(h => (
                      <th key={h} className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(addingDba || editingDbaId) && (
                    <tr className="bg-blue-50">
                      <td className="px-3 py-1.5"><input className={cpInputClasses} placeholder="DBA name" value={dbaForm.dba_name ?? ''} onChange={e => setDbaForm({ ...dbaForm, dba_name: e.target.value })} /></td>
                      <td className="px-3 py-1.5"><input className={cpInputClasses} placeholder="NMLS" value={dbaForm.nmls_id ?? ''} onChange={e => setDbaForm({ ...dbaForm, nmls_id: e.target.value })} /></td>
                      <td className="px-3 py-1.5"><input className={cpInputClasses} placeholder="CA, TX, FL" value={(dbaForm.state_jurisdictions ?? []).join(', ')} onChange={e => setDbaForm({ ...dbaForm, state_jurisdictions: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} /></td>
                      <td className="px-3 py-1.5 text-center"><input type="checkbox" checked={!!dbaForm.is_primary} onChange={e => setDbaForm({ ...dbaForm, is_primary: e.target.checked })} /></td>
                      <td className="px-3 py-1.5 text-center"><input type="checkbox" checked={!!dbaForm.is_active} onChange={e => setDbaForm({ ...dbaForm, is_active: e.target.checked })} /></td>
                      <td className="px-3 py-1.5 whitespace-nowrap">
                        <button onClick={saveDba} className="mr-1.5 inline-flex items-center gap-1 px-2.5 py-1 bg-[#28A745] hover:bg-[#22923D] text-white rounded text-xs font-medium"><Save size={13} />Save</button>
                        <button onClick={() => { setAddingDba(false); setEditingDbaId(null); setDbaForm({}) }} className="inline-flex items-center px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs"><X size={13} /></button>
                      </td>
                    </tr>
                  )}
                  {dbas.length === 0 && !addingDba && !editingDbaId ? (
                    <tr><td colSpan={6} className="px-4 py-12 text-center"><Briefcase size={24} className="mx-auto mb-2 text-slate-300" /><p className="text-sm text-slate-500">No DBAs on file</p></td></tr>
                  ) : dbas.map(d => editingDbaId === d.id ? null : (
                    <tr key={d.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-700">{d.dba_name}{d.is_primary && <span className="ml-2 inline-flex text-xs font-semibold text-[#035F9E] bg-[#035F9E]/10 rounded px-2 py-0.5">Primary</span>}</td>
                      <td className="px-4 py-3 text-slate-600">{d.nmls_id ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{d.state_jurisdictions?.join(', ') || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{d.is_primary ? 'Yes' : '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{d.is_active ? 'Yes' : 'No'}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button onClick={() => { setEditingDbaId(d.id); setAddingDba(false); setDbaForm(d) }} title="Edit" className="mr-1 inline-flex items-center px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded"><Pencil size={13} /></button>
                        <button onClick={() => deleteDba(d.id)} title="Delete" className="inline-flex items-center px-2 py-1 bg-red-50 hover:bg-red-100 text-[#DC3545] rounded"><Trash2 size={13} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Additional Contacts */}
          <div className="bg-white rounded-lg border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User size={16} className="text-[#1B3A5C]" />
                <h3 className="text-base font-semibold text-[#1B3A5C]">Additional Contacts</h3>
                <span className="text-xs text-slate-500">({contacts.length})</span>
              </div>
              <button
                onClick={() => { setAddingContact(true); setEditingContactId(null); setContactForm({ roles: [] }) }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#035F9E] hover:bg-[#024978] text-white rounded-md text-xs font-semibold transition-colors"
              >
                <Plus size={14} /> Add Contact
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    {['Name', 'Title', 'Email', 'Phone', 'Roles', 'Actions'].map(h => (
                      <th key={h} className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(addingContact || editingContactId) && (
                    <tr className="bg-blue-50">
                      <td className="px-3 py-1.5"><input className={cpInputClasses} placeholder="Name" value={contactForm.name ?? ''} onChange={e => setContactForm({ ...contactForm, name: e.target.value })} /></td>
                      <td className="px-3 py-1.5"><input className={cpInputClasses} placeholder="Title" value={contactForm.title ?? ''} onChange={e => setContactForm({ ...contactForm, title: e.target.value })} /></td>
                      <td className="px-3 py-1.5"><input className={cpInputClasses} placeholder="Email" value={contactForm.email ?? ''} onChange={e => setContactForm({ ...contactForm, email: e.target.value })} /></td>
                      <td className="px-3 py-1.5"><input className={cpInputClasses} placeholder="Phone" value={contactForm.phone ?? ''} onChange={e => setContactForm({ ...contactForm, phone: e.target.value })} /></td>
                      <td className="px-3 py-1.5"><input className={cpInputClasses} placeholder="billing, ops" value={(contactForm.roles ?? []).join(', ')} onChange={e => setContactForm({ ...contactForm, roles: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} /></td>
                      <td className="px-3 py-1.5 whitespace-nowrap">
                        <button onClick={saveContact} className="mr-1.5 inline-flex items-center gap-1 px-2.5 py-1 bg-[#28A745] hover:bg-[#22923D] text-white rounded text-xs font-medium"><Save size={13} />Save</button>
                        <button onClick={() => { setAddingContact(false); setEditingContactId(null); setContactForm({}) }} className="inline-flex items-center px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs"><X size={13} /></button>
                      </td>
                    </tr>
                  )}
                  {contacts.length === 0 && !addingContact && !editingContactId ? (
                    <tr><td colSpan={6} className="px-4 py-12 text-center"><Mail size={24} className="mx-auto mb-2 text-slate-300" /><p className="text-sm text-slate-500">No additional contacts</p></td></tr>
                  ) : contacts.map(c => editingContactId === c.id ? null : (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-700">{c.name}</td>
                      <td className="px-4 py-3 text-slate-600">{c.title ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{c.email ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{c.phone ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{c.roles?.join(', ') || '—'}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button onClick={() => { setEditingContactId(c.id); setAddingContact(false); setContactForm(c) }} title="Edit" className="mr-1 inline-flex items-center px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded"><Pencil size={13} /></button>
                        <button onClick={() => deleteContact(c.id)} title="Delete" className="inline-flex items-center px-2 py-1 bg-red-50 hover:bg-red-100 text-[#DC3545] rounded"><Trash2 size={13} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Save bar */}
          <div className="flex justify-end pb-4">
            <button
              onClick={saveDetails}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 bg-[#035F9E] hover:bg-[#024978] disabled:bg-blue-300 disabled:cursor-not-allowed text-white rounded-md text-sm font-semibold transition-colors"
            >
              <Save size={15} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Sub-tab 2: MU1 / Organization                                       */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'mu1' && (
        <div className="w-full space-y-6">
          {/* Branches */}
          <div className="bg-white rounded-lg border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 size={16} className="text-[#1B3A5C]" />
                <h3 className="text-base font-semibold text-[#1B3A5C]">Branches</h3>
                <span className="text-xs text-slate-500">({branches.length})</span>
              </div>
              <button
                onClick={() => { setAddingBranch(true); setEditingBranchId(null); setBranchForm({ status: 'active' }) }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#035F9E] hover:bg-[#024978] text-white rounded-md text-xs font-semibold transition-colors"
              >
                <Plus size={14} /> Add Branch
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    {['Branch Name', 'NMLS', 'City', 'State', 'ZIP', 'Status', 'Actions'].map(h => (
                      <th key={h} className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(addingBranch || editingBranchId) && (
                    <tr className="bg-blue-50">
                      <td className="px-3 py-1.5"><input className={cpInputClasses} placeholder="Branch name" value={(branchForm.branch_name ?? (branchForm as any).name ?? '') as string} onChange={e => setBranchForm({ ...branchForm, branch_name: e.target.value })} /></td>
                      <td className="px-3 py-1.5"><input className={cpInputClasses} placeholder="NMLS" value={(branchForm.nmls_branch_id ?? branchForm.nmls_number ?? '') as string} onChange={e => setBranchForm({ ...branchForm, nmls_branch_id: e.target.value })} /></td>
                      <td className="px-3 py-1.5"><input className={cpInputClasses} placeholder="City" value={branchForm.city ?? ''} onChange={e => setBranchForm({ ...branchForm, city: e.target.value })} /></td>
                      <td className="px-3 py-1.5">
                        <select className={cpInputClasses} value={branchForm.state ?? ''} onChange={e => setBranchForm({ ...branchForm, state: e.target.value })}>
                          <option value="">—</option>
                          {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="px-3 py-1.5"><input className={cpInputClasses} placeholder="ZIP" value={branchForm.zip_code ?? ''} onChange={e => setBranchForm({ ...branchForm, zip_code: e.target.value })} /></td>
                      <td className="px-3 py-1.5">
                        <select className={cpInputClasses} value={branchForm.status ?? 'active'} onChange={e => setBranchForm({ ...branchForm, status: e.target.value })}>
                          <option value="active">active</option>
                          <option value="inactive">inactive</option>
                        </select>
                      </td>
                      <td className="px-3 py-1.5 whitespace-nowrap">
                        <button onClick={saveBranch} className="mr-1.5 inline-flex items-center gap-1 px-2.5 py-1 bg-[#28A745] hover:bg-[#22923D] text-white rounded text-xs font-medium"><Save size={13} />Save</button>
                        <button onClick={() => { setAddingBranch(false); setEditingBranchId(null); setBranchForm({}) }} className="inline-flex items-center px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs"><X size={13} /></button>
                      </td>
                    </tr>
                  )}
                  {branches.length === 0 && !addingBranch && !editingBranchId ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center">
                        <Building2 size={24} className="mx-auto mb-2 text-slate-300" />
                        <p className="text-sm text-slate-500">No branches found</p>
                      </td>
                    </tr>
                  ) : branches.map(b => editingBranchId === b.id ? null : (
                    <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-700">{b.branch_name}</td>
                      <td className="px-4 py-3 text-slate-600">{b.nmls_number ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{b.city ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{b.state ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{(b as any).zip_code ?? '—'}</td>
                      <td className="px-4 py-3">{b.status ? badge(b.status, b.status === 'active' ? GREEN : '#6b7280') : '—'}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button onClick={() => { setEditingBranchId(b.id); setAddingBranch(false); setBranchForm({ branch_name: b.branch_name, nmls_branch_id: b.nmls_number ?? '', city: b.city ?? '', state: b.state ?? '', zip_code: (b as any).zip_code ?? '', status: b.status ?? 'active' } as any) }} title="Edit" className="mr-1 inline-flex items-center px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded"><Pencil size={13} /></button>
                        <button onClick={() => deleteBranch(b.id)} title="Delete" className="inline-flex items-center px-2 py-1 bg-red-50 hover:bg-red-100 text-[#DC3545] rounded"><Trash2 size={13} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Control Persons (MU2) */}
          <div className="bg-white rounded-lg border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User size={16} className="text-[#1B3A5C]" />
                <h3 className="text-base font-semibold text-[#1B3A5C]">Control Persons (MU2)</h3>
                <span className="text-xs text-slate-500">({cpList.length})</span>
              </div>
              <button
                onClick={startAdd}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#035F9E] hover:bg-[#024978] text-white rounded-md text-xs font-semibold transition-colors"
              >
                <Plus size={14} /> Add Person
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    {['Name', 'NMLS ID', 'Title', 'Ownership %', 'Role Type', 'BG Check', 'Actions'].map(h => (
                      <th key={h} className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {addingCp && <CpFormRow />}
                  {cpList.length === 0 && !addingCp ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center">
                        <User size={24} className="mx-auto mb-2 text-slate-300" />
                        <p className="text-sm text-slate-500">No control persons on file</p>
                      </td>
                    </tr>
                  ) : cpList.map(cp => editingCp?.id === cp.id ? (
                    <CpFormRow key={cp.id} />
                  ) : (
                    <tr key={cp.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-700">{cp.person_name}</td>
                      <td className="px-4 py-3 text-slate-600">{cp.nmls_id ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{cp.title ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{cp.ownership_pct != null ? `${cp.ownership_pct}%` : '—'}</td>
                      <td className="px-4 py-3 text-slate-600 capitalize">{cp.role_type}</td>
                      <td className="px-4 py-3">{badge(cp.background_check_status, bgCheckColor(cp.background_check_status))}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          onClick={() => startEdit(cp)}
                          title="Edit"
                          className="mr-1 inline-flex items-center px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded transition-colors"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => deleteCp(cp.id)}
                          title="Delete"
                          className="inline-flex items-center px-2 py-1 bg-red-50 hover:bg-red-100 text-[#DC3545] rounded transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* DBA Teams */}
          {(() => {
            const filtered = teams.filter(t => t.team_type === 'DBA Team')
            const isAddingHere = addingTeam === 'DBA Team'
            const editingHere = editingTeamId && filtered.some(t => t.id === editingTeamId)
            return (
              <div className="bg-white rounded-lg border border-slate-200">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User size={16} className="text-[#1B3A5C]" />
                    <h3 className="text-base font-semibold text-[#1B3A5C]">DBA Teams</h3>
                    <span className="text-xs text-slate-500">({filtered.length})</span>
                  </div>
                  <button
                    onClick={() => { setAddingTeam('DBA Team'); setEditingTeamId(null); setTeamForm({ team_type: 'DBA Team', is_active: true }) }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#035F9E] hover:bg-[#024978] text-white rounded-md text-xs font-semibold transition-colors"
                  >
                    <Plus size={14} /> Add DBA Team
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50">
                        {['Name', 'DBA', 'Active', 'Actions'].map(h => (
                          <th key={h} className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(isAddingHere || editingHere) && (
                        <tr className="bg-blue-50">
                          <td className="px-3 py-1.5"><input className={cpInputClasses} placeholder="Team name" value={teamForm.name ?? ''} onChange={e => setTeamForm({ ...teamForm, name: e.target.value })} /></td>
                          <td className="px-3 py-1.5">
                            <select className={cpInputClasses} value={teamForm.dba_id ?? ''} onChange={e => setTeamForm({ ...teamForm, dba_id: e.target.value || null })}>
                              <option value="">—</option>
                              {dbas.map(d => <option key={d.id} value={d.id}>{d.dba_name}</option>)}
                            </select>
                          </td>
                          <td className="px-3 py-1.5 text-center"><input type="checkbox" checked={!!teamForm.is_active} onChange={e => setTeamForm({ ...teamForm, is_active: e.target.checked })} /></td>
                          <td className="px-3 py-1.5 whitespace-nowrap">
                            <button onClick={saveTeam} className="mr-1.5 inline-flex items-center gap-1 px-2.5 py-1 bg-[#28A745] hover:bg-[#22923D] text-white rounded text-xs font-medium"><Save size={13} />Save</button>
                            <button onClick={() => { setAddingTeam(null); setEditingTeamId(null); setTeamForm({}) }} className="inline-flex items-center px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs"><X size={13} /></button>
                          </td>
                        </tr>
                      )}
                      {filtered.length === 0 && !isAddingHere && !editingHere ? (
                        <tr><td colSpan={4} className="px-4 py-12 text-center"><User size={24} className="mx-auto mb-2 text-slate-300" /><p className="text-sm text-slate-500">No DBA teams on file</p></td></tr>
                      ) : filtered.map(t => editingTeamId === t.id ? null : (
                        <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 font-medium text-slate-700">{t.name}</td>
                          <td className="px-4 py-3 text-slate-600">{t.dba_name ?? '—'}</td>
                          <td className="px-4 py-3 text-slate-600">{t.is_active ? 'Yes' : 'No'}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <button onClick={() => { setEditingTeamId(t.id); setAddingTeam(null); setTeamForm(t) }} title="Edit" className="mr-1 inline-flex items-center px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded"><Pencil size={13} /></button>
                            <button onClick={() => deleteTeam(t.id)} title="Delete" className="inline-flex items-center px-2 py-1 bg-red-50 hover:bg-red-100 text-[#DC3545] rounded"><Trash2 size={13} /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })()}

          {/* Corporate Teams */}
          {(() => {
            const filtered = teams.filter(t => t.team_type === 'Corporate Team')
            const isAddingHere = addingTeam === 'Corporate Team'
            const editingHere = editingTeamId && filtered.some(t => t.id === editingTeamId)
            return (
              <div className="bg-white rounded-lg border border-slate-200">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User size={16} className="text-[#1B3A5C]" />
                    <h3 className="text-base font-semibold text-[#1B3A5C]">Corporate Teams</h3>
                    <span className="text-xs text-slate-500">({filtered.length})</span>
                  </div>
                  <button
                    onClick={() => { setAddingTeam('Corporate Team'); setEditingTeamId(null); setTeamForm({ team_type: 'Corporate Team', is_active: true }) }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#035F9E] hover:bg-[#024978] text-white rounded-md text-xs font-semibold transition-colors"
                  >
                    <Plus size={14} /> Add Corporate Team
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50">
                        {['Name', 'Branch', 'Active', 'Actions'].map(h => (
                          <th key={h} className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(isAddingHere || editingHere) && (
                        <tr className="bg-blue-50">
                          <td className="px-3 py-1.5"><input className={cpInputClasses} placeholder="Team name" value={teamForm.name ?? ''} onChange={e => setTeamForm({ ...teamForm, name: e.target.value })} /></td>
                          <td className="px-3 py-1.5">
                            <select className={cpInputClasses} value={teamForm.branch_id ?? ''} onChange={e => setTeamForm({ ...teamForm, branch_id: e.target.value || null })}>
                              <option value="">—</option>
                              {branches.map(b => <option key={b.id} value={b.id}>{b.branch_name}</option>)}
                            </select>
                          </td>
                          <td className="px-3 py-1.5 text-center"><input type="checkbox" checked={!!teamForm.is_active} onChange={e => setTeamForm({ ...teamForm, is_active: e.target.checked })} /></td>
                          <td className="px-3 py-1.5 whitespace-nowrap">
                            <button onClick={saveTeam} className="mr-1.5 inline-flex items-center gap-1 px-2.5 py-1 bg-[#28A745] hover:bg-[#22923D] text-white rounded text-xs font-medium"><Save size={13} />Save</button>
                            <button onClick={() => { setAddingTeam(null); setEditingTeamId(null); setTeamForm({}) }} className="inline-flex items-center px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs"><X size={13} /></button>
                          </td>
                        </tr>
                      )}
                      {filtered.length === 0 && !isAddingHere && !editingHere ? (
                        <tr><td colSpan={4} className="px-4 py-12 text-center"><User size={24} className="mx-auto mb-2 text-slate-300" /><p className="text-sm text-slate-500">No corporate teams on file</p></td></tr>
                      ) : filtered.map(t => editingTeamId === t.id ? null : (
                        <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 font-medium text-slate-700">{t.name}</td>
                          <td className="px-4 py-3 text-slate-600">{t.branch_name ?? '—'}</td>
                          <td className="px-4 py-3 text-slate-600">{t.is_active ? 'Yes' : 'No'}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <button onClick={() => { setEditingTeamId(t.id); setAddingTeam(null); setTeamForm(t) }} title="Edit" className="mr-1 inline-flex items-center px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded"><Pencil size={13} /></button>
                            <button onClick={() => deleteTeam(t.id)} title="Delete" className="inline-flex items-center px-2 py-1 bg-red-50 hover:bg-red-100 text-[#DC3545] rounded"><Trash2 size={13} /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })()}
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Sub-tab 3: Contract & Subscription                                  */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'contract' && (
        <div className="w-full">
          <ContractTab clientId={clientId} />
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Sub-tab 4: NMLS Import                                              */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'nmls-import' && (
        <div className="w-full">
          <NMLSImportTab clientId={clientId} />
        </div>
      )}
      </div>
    </div>
  )
}
