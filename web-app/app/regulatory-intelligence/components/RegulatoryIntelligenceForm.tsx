'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Save, Plus, X as XIcon, ChevronDown } from 'lucide-react'
import type {
  RegulatoryIntelligence,
  CreateRegulatoryIntelligenceInput,
} from '@/lib/regulatory-intelligence/types'

const SUGGESTED_TAGS = [
  'advertising-violations',
  'misleading-advertising',
  'required-disclosures-missing',
  'fee-disclosure-errors',
  'rate-disclosure-issues',
  'unauthorized-fees',
  'fee-cap-violations',
  'overcharging',
  'fee-disclosure-failures',
  'junk-fees',
  'underwriting-violations',
  'licensing-violations',
  'lo-compensation-issues',
  'steering-violations',
  'discount-point-abuse',
  'tila-violations',
  'respa-violations',
  'trid-violations',
  'early-disclosure-issues',
  'loan-estimate-timing',
  'cd-violations',
  'lei-disclosure-errors',
  'fair-lending-violations',
  'discrimination',
  'hmda-violations',
  'redlining',
  'pricing-disparities',
  'residential-mortgage',
  'commercial-loan',
  'reverse-mortgage',
  'refinance',
  'purchase-money',
  'heloc',
  'non-qm-loans',
  'state-specific',
  'cfpb-enforcement',
  'state-regulator',
  'multi-state-action',
  'federal-overlay',
  'udap-violations',
  'state-law-violations',
  'origination-stage',
  'servicing-violations',
  'collections-violations',
  'foreclosure-issues',
  'post-closing-errors',
  'systematic-violations',
  'pattern-of-violations',
  'single-incident',
  'consumer-harm',
  'no-consumer-harm',
  'willful-violations',
  'negligent-violations',
  'monetary-penalty',
  'license-revocation',
  'license-suspension',
  'license-restriction',
  'cease-and-desist',
  'corrective-action-required',
  'no-penalty',
  'settlement-agreement',
  'consent-order',
  'apr-calculations',
  'appraisal-issues',
  'flood-insurance',
  'escrow-violations',
  'dual-tracking',
  'loss-mitigation-failures',
  'background-check-failures',
  'continuing-education-violations',
  'net-worth-requirements',
  'bond-requirements',
  'surety-bond-violations',
].sort()

const STATE_OPTIONS = [
  { value: 'AL', label: 'Alabama' },
  { value: 'AK', label: 'Alaska' },
  { value: 'AZ', label: 'Arizona' },
  { value: 'AR', label: 'Arkansas' },
  { value: 'CA', label: 'California' },
  { value: 'CO', label: 'Colorado' },
  { value: 'CT', label: 'Connecticut' },
  { value: 'DE', label: 'Delaware' },
  { value: 'FL', label: 'Florida' },
  { value: 'GA', label: 'Georgia' },
  { value: 'HI', label: 'Hawaii' },
  { value: 'ID', label: 'Idaho' },
  { value: 'IL', label: 'Illinois' },
  { value: 'IN', label: 'Indiana' },
  { value: 'IA', label: 'Iowa' },
  { value: 'KS', label: 'Kansas' },
  { value: 'KY', label: 'Kentucky' },
  { value: 'LA', label: 'Louisiana' },
  { value: 'ME', label: 'Maine' },
  { value: 'MD', label: 'Maryland' },
  { value: 'MA', label: 'Massachusetts' },
  { value: 'MI', label: 'Michigan' },
  { value: 'MN', label: 'Minnesota' },
  { value: 'MS', label: 'Mississippi' },
  { value: 'MO', label: 'Missouri' },
  { value: 'MT', label: 'Montana' },
  { value: 'NE', label: 'Nebraska' },
  { value: 'NV', label: 'Nevada' },
  { value: 'NH', label: 'New Hampshire' },
  { value: 'NJ', label: 'New Jersey' },
  { value: 'NM', label: 'New Mexico' },
  { value: 'NY', label: 'New York' },
  { value: 'NC', label: 'North Carolina' },
  { value: 'ND', label: 'North Dakota' },
  { value: 'OH', label: 'Ohio' },
  { value: 'OK', label: 'Oklahoma' },
  { value: 'OR', label: 'Oregon' },
  { value: 'PA', label: 'Pennsylvania' },
  { value: 'RI', label: 'Rhode Island' },
  { value: 'SC', label: 'South Carolina' },
  { value: 'SD', label: 'South Dakota' },
  { value: 'TN', label: 'Tennessee' },
  { value: 'TX', label: 'Texas' },
  { value: 'UT', label: 'Utah' },
  { value: 'VT', label: 'Vermont' },
  { value: 'VA', label: 'Virginia' },
  { value: 'WA', label: 'Washington' },
  { value: 'WV', label: 'West Virginia' },
  { value: 'WI', label: 'Wisconsin' },
  { value: 'WY', label: 'Wyoming' },
  { value: 'DC', label: 'District of Columbia' },
  { value: 'FEDERAL', label: 'Federal' },
]

const ENFORCEMENT_TYPES = [
  'CONSENT_ORDER',
  'CEASE_AND_DESIST',
  'SETTLEMENT',
  'ADMINISTRATIVE_FINDING',
  'PENALTY_ASSESSMENT',
  'LICENSE_REVOCATION',
  'LICENSE_SUSPENSION',
  'LICENSE_RESTRICTION',
  'CIVIL_PENALTY',
  'OTHER',
] as const

const REGULATORS = [
  'Alabama State Banking Department',
  'Alaska Division of Banking & Securities',
  'Arizona Department of Insurance and Financial Institutions (DIFI)',
  'Arkansas Securities Department',
  'California Department of Financial Protection and Innovation (DFPI)',
  'California Department of Real Estate (DRE)',
  'Colorado Division of Banking',
  'Colorado Division of Financial Services',
  'Colorado Division of Real Estate - Mortgage Division',
  'Connecticut Department of Banking',
  'Delaware Office of the State Bank Commissioner',
  'DC Department of Insurance, Securities and Banking (DISB)',
  'Florida Office of Financial Regulation (OFR)',
  'Georgia Department of Banking and Finance',
  'Hawaii Division of Financial Institutions',
  'Idaho Department of Finance',
  'Illinois Department of Financial and Professional Regulation (IDFPR)',
  'Indiana Department of Financial Institutions',
  'Iowa Division of Banking',
  'Kansas Office of the State Bank Commissioner (OSBC)',
  'Kentucky Department of Financial Institutions (DFI)',
  'Louisiana Office of Financial Institutions (OFI)',
  'Maine Bureau of Consumer Credit Protection',
  'Maryland Office of the Commissioner of Financial Regulation',
  'Massachusetts Division of Banks (DOB)',
  'Michigan Department of Insurance and Financial Services (DIFS)',
  'Minnesota Department of Commerce',
  'Mississippi Department of Banking and Consumer Finance',
  'Missouri Division of Finance',
  'Montana Division of Banking & Financial Institutions',
  'Nebraska Department of Banking and Finance',
  'Nevada Division of Mortgage Lending',
  'Nevada Financial Institutions Division (FID)',
  'New Hampshire Banking Department',
  'New Jersey Department of Banking and Insurance (DOBI)',
  'New Mexico Financial Institutions Division',
  'New York Department of Financial Services (NYDFS)',
  'North Carolina Office of the Commissioner of Banks (NCCOB)',
  'North Dakota Department of Financial Institutions',
  'Ohio Division of Financial Institutions',
  'Ohio Department of Commerce',
  'Oklahoma Department of Consumer Credit',
  'Oregon Division of Financial Regulation (DFR)',
  'Pennsylvania Department of Banking and Securities',
  'Rhode Island Department of Business Regulation (DBR), Banking Division',
  'South Carolina Board of Financial Institutions',
  'South Carolina Department of Consumer Affairs (for certain licenses)',
  'South Dakota Division of Banking',
  'Tennessee Department of Financial Institutions',
  'Texas Department of Savings and Mortgage Lending (SML)',
  'Texas Office of Consumer Credit Commissioner (OCCC)',
  'Utah Division of Real Estate (for mortgage entities)',
  'Vermont Department of Financial Regulation (DFR)',
  'Virginia State Corporation Commission (SCC), Bureau of Financial Institutions',
  'Washington State Department of Financial Institutions (DFI)',
  'West Virginia Division of Financial Institutions',
  'Wisconsin Department of Financial Institutions',
  'Wyoming Division of Banking',
  'Consumer Financial Protection Bureau (CFPB)',
  'U.S. Department of Housing and Urban Development (HUD)',
  'Federal Housing Administration (FHA)',
  'Ginnie Mae',
  'Veterans Affairs (VA) Loan Program',
  'Fannie Mae',
  'Freddie Mac',
  'Federal Deposit Insurance Corporation (FDIC)',
  'Office of the Comptroller of the Currency (OCC)',
  'Federal Reserve Board (FRB)',
]

interface RegulatoryIntelligenceFormProps {
  record?: RegulatoryIntelligence | null
  onCancel: () => void
  onSuccess: () => void
}

// Shared field styles
const INPUT: React.CSSProperties = {
  width: '100%',
  height: 34,
  border: '1px solid #E5E7EB',
  borderRadius: 6,
  fontSize: 13,
  padding: '0 10px',
  color: '#374151',
  backgroundColor: 'white',
  boxSizing: 'border-box',
  outline: 'none',
}

const TEXTAREA: React.CSSProperties = {
  width: '100%',
  minHeight: 120,
  border: '1px solid #E5E7EB',
  borderRadius: 6,
  fontSize: 13,
  padding: '8px 10px',
  color: '#374151',
  backgroundColor: 'white',
  boxSizing: 'border-box',
  outline: 'none',
  resize: 'vertical' as const,
  lineHeight: 1.5,
}

const LABEL: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: '#6B7280',
  marginBottom: 4,
}

const SECTION_HEADER: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  color: '#374151',
  paddingBottom: 8,
  marginBottom: 16,
  borderBottom: '1px solid #F3F4F6',
}

const CARD: React.CSSProperties = {
  backgroundColor: 'white',
  border: '1px solid #E5E7EB',
  borderRadius: 8,
  padding: 24,
}

const formatTagForDisplay = (tag: string) => {
  const abbreviations = new Set([
    'lo', 'apr', 'cd', 'le', 'cfpb', 'lei', 'tila', 'respa', 'trid', 'hmda', 'udap', 'heloc', 'qm',
  ])
  return tag
    .split('-')
    .map((word) => {
      const lower = word.toLowerCase()
      return abbreviations.has(lower) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)
    })
    .join(' ')
}

export default function RegulatoryIntelligenceForm({
  record,
  onCancel,
  onSuccess,
}: RegulatoryIntelligenceFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState<CreateRegulatoryIntelligenceInput>({
    state: record?.state || '',
    regulator_name: record?.regulator_name || '',
    enforcement_type: (record?.enforcement_type as any) || 'CONSENT_ORDER',
    violation_category: record?.violation_category || '',
    title: record?.title || '',
    respondent_name: record?.respondent_name || '',
    case_number: record?.case_number || '',
    date_issued: record?.date_issued
      ? new Date(record.date_issued).toISOString().split('T')[0] ?? ''
      : '',
    source_url: record?.source_url || '',
    statute_citation: record?.statute_citation || '',
    statute_subsections: record?.statute_subsections || [],
    federal_citation: record?.federal_citation || '',
    summary: record?.summary || '',
    allegations: record?.allegations || '',
    specific_example: record?.specific_example || '',
    outcome_terms: record?.outcome_terms || '',
    penalty_amount: record?.penalty_amount
      ? parseFloat(record.penalty_amount.toString())
      : undefined,
    license_action: record?.license_action || '',
    is_client_safe: record?.is_client_safe || false,
    internal_notes: record?.internal_notes || '',
    tags: record?.tags?.map((t) => t.tag) || [],
  })

  const [newTag, setNewTag] = useState('')
  const [showTagSuggestions, setShowTagSuggestions] = useState(false)
  const [statuteSubsectionsText, setStatuteSubsectionsText] = useState(
    formData.statute_subsections?.join(', ') || ''
  )
  const [isRegulatorDropdownOpen, setIsRegulatorDropdownOpen] = useState(false)
  const [regulatorSearchQuery, setRegulatorSearchQuery] = useState('')
  const regulatorDropdownRef = useRef<HTMLDivElement>(null)

  const filteredTagSuggestions = useMemo(() => {
    if (!newTag.trim()) return SUGGESTED_TAGS.slice(0, 10)
    const lower = newTag.toLowerCase()
    return SUGGESTED_TAGS.filter(
      (tag) => !formData.tags?.includes(tag) && tag.toLowerCase().includes(lower)
    ).slice(0, 8)
  }, [newTag, formData.tags])

  const filteredRegulators = useMemo(() => {
    if (!regulatorSearchQuery) return REGULATORS
    const q = regulatorSearchQuery.toLowerCase()
    return REGULATORS.filter((r) => r.toLowerCase().includes(q))
  }, [regulatorSearchQuery])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        regulatorDropdownRef.current &&
        !regulatorDropdownRef.current.contains(event.target as Node)
      ) {
        setIsRegulatorDropdownOpen(false)
        setRegulatorSearchQuery('')
      }
    }
    if (isRegulatorDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isRegulatorDropdownOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const subsections = statuteSubsectionsText
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0)

      const payload = { ...formData, statute_subsections: subsections }
      const url = record
        ? `/api/regulatory-intelligence/${record.id}`
        : '/api/regulatory-intelligence'
      const method = record ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        const data = await response.json()
        onSuccess()
        router.push(`/regulatory-intelligence/${data.id}`)
      } else {
        const error = await response.json()
        alert(`Failed to save: ${error.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error saving record:', error)
      alert('Failed to save record')
    } finally {
      setLoading(false)
    }
  }

  const addTag = (tagToAdd?: string) => {
    const tag = tagToAdd || newTag.trim()
    if (tag && !formData.tags?.includes(tag)) {
      setFormData({ ...formData, tags: [...(formData.tags || []), tag] })
      setNewTag('')
      setShowTagSuggestions(false)
    }
  }

  const handleTagInputChange = (value: string) => {
    setNewTag(value)
    setShowTagSuggestions(true)
  }

  const handleTagInputBlur = () => {
    setTimeout(() => setShowTagSuggestions(false), 200)
  }

  const removeTag = (tagToRemove: string) => {
    setFormData({ ...formData, tags: formData.tags?.filter((t) => t !== tagToRemove) || [] })
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Basic Information */}
      <div style={CARD}>
        <div style={SECTION_HEADER}>Basic Information</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {/* State */}
          <div>
            <label style={LABEL}>
              State <span style={{ color: '#EF4444' }}>*</span>
            </label>
            <select
              required
              value={formData.state}
              onChange={(e) => setFormData({ ...formData, state: e.target.value })}
              style={{ ...INPUT, height: 34 }}
            >
              <option value="">Select State</option>
              {STATE_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {/* Regulator */}
          <div style={{ position: 'relative' }} ref={regulatorDropdownRef}>
            <label style={LABEL}>
              Regulator Name <span style={{ color: '#EF4444' }}>*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                required
                value={
                  isRegulatorDropdownOpen
                    ? regulatorSearchQuery
                    : formData.regulator_name || ''
                }
                onChange={(e) => {
                  setRegulatorSearchQuery(e.target.value)
                  setIsRegulatorDropdownOpen(true)
                }}
                onFocus={() => {
                  setIsRegulatorDropdownOpen(true)
                  setRegulatorSearchQuery(formData.regulator_name || '')
                }}
                style={{ ...INPUT, paddingRight: 32 }}
                placeholder={
                  formData.regulator_name ? formData.regulator_name : 'Search or select regulator...'
                }
                readOnly={!isRegulatorDropdownOpen}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsRegulatorDropdownOpen(false)
                    setRegulatorSearchQuery('')
                  }
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setIsRegulatorDropdownOpen(!isRegulatorDropdownOpen)
                  if (!isRegulatorDropdownOpen)
                    setRegulatorSearchQuery(formData.regulator_name || '')
                }}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#9CA3AF',
                  padding: 0,
                  display: 'flex',
                }}
              >
                <ChevronDown
                  style={{
                    width: 16,
                    height: 16,
                    transform: isRegulatorDropdownOpen ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.15s',
                  }}
                />
              </button>
            </div>
            {isRegulatorDropdownOpen && (
              <div
                style={{
                  position: 'absolute',
                  zIndex: 50,
                  width: '100%',
                  marginTop: 4,
                  backgroundColor: 'white',
                  border: '1px solid #E5E7EB',
                  borderRadius: 6,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  maxHeight: 240,
                  overflowY: 'auto',
                }}
              >
                {filteredRegulators.length === 0 ? (
                  <div style={{ padding: '8px 12px', fontSize: 13, color: '#9CA3AF' }}>
                    No regulators found
                  </div>
                ) : (
                  filteredRegulators.map((regulator) => (
                    <button
                      key={regulator}
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, regulator_name: regulator })
                        setRegulatorSearchQuery('')
                        setIsRegulatorDropdownOpen(false)
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '7px 12px',
                        fontSize: 13,
                        background:
                          formData.regulator_name === regulator ? '#EFF6FF' : 'none',
                        color:
                          formData.regulator_name === regulator ? '#035F9E' : '#374151',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      {regulator}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Enforcement Type */}
          <div>
            <label style={LABEL}>
              Enforcement Type <span style={{ color: '#EF4444' }}>*</span>
            </label>
            <select
              required
              value={formData.enforcement_type}
              onChange={(e) => setFormData({ ...formData, enforcement_type: e.target.value as any })}
              style={{ ...INPUT, height: 34 }}
            >
              {ENFORCEMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type
                    .toLowerCase()
                    .replace(/_/g, ' ')
                    .replace(/\b\w/g, (l) => l.toUpperCase())}
                </option>
              ))}
            </select>
          </div>

          {/* Violation Category */}
          <div>
            <label style={LABEL}>Violation Category</label>
            <input
              type="text"
              value={formData.violation_category}
              onChange={(e) => setFormData({ ...formData, violation_category: e.target.value })}
              style={INPUT}
              placeholder="e.g., Failure to Include Necessary Language in Advertisements"
            />
          </div>

          {/* Title */}
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={LABEL}>
              Title <span style={{ color: '#EF4444' }}>*</span>
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              style={INPUT}
            />
          </div>

          {/* Respondent */}
          <div>
            <label style={LABEL}>Respondent Name</label>
            <input
              type="text"
              value={formData.respondent_name}
              onChange={(e) => setFormData({ ...formData, respondent_name: e.target.value })}
              style={INPUT}
            />
          </div>

          {/* Case Number */}
          <div>
            <label style={LABEL}>Case / Docket Number</label>
            <input
              type="text"
              value={formData.case_number}
              onChange={(e) => setFormData({ ...formData, case_number: e.target.value })}
              style={INPUT}
            />
          </div>

          {/* Date Issued */}
          <div>
            <label style={LABEL}>
              Date Issued <span style={{ color: '#EF4444' }}>*</span>
            </label>
            <input
              type="date"
              required
              value={formData.date_issued}
              onChange={(e) => setFormData({ ...formData, date_issued: e.target.value })}
              style={INPUT}
            />
          </div>

          {/* Source URL */}
          <div>
            <label style={LABEL}>Source URL</label>
            <input
              type="url"
              value={formData.source_url}
              onChange={(e) => setFormData({ ...formData, source_url: e.target.value })}
              style={INPUT}
            />
          </div>
        </div>
      </div>

      {/* Citations */}
      <div style={CARD}>
        <div style={SECTION_HEADER}>Citations</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={LABEL}>Statute Citation</label>
            <input
              type="text"
              value={formData.statute_citation}
              onChange={(e) => setFormData({ ...formData, statute_citation: e.target.value })}
              style={INPUT}
              placeholder="e.g., Iowa Code Section 535.81"
            />
          </div>
          <div>
            <label style={LABEL}>Statute Subsections (comma-separated)</label>
            <input
              type="text"
              value={statuteSubsectionsText}
              onChange={(e) => setStatuteSubsectionsText(e.target.value)}
              style={INPUT}
              placeholder="e.g., 535.81(4)(b)(1), 535.81(4)(b)(2)"
            />
          </div>
          <div>
            <label style={LABEL}>Federal Citation</label>
            <input
              type="text"
              value={formData.federal_citation}
              onChange={(e) => setFormData({ ...formData, federal_citation: e.target.value })}
              style={INPUT}
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={CARD}>
        <div style={SECTION_HEADER}>Content</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={LABEL}>
              Summary (Full Description) <span style={{ color: '#EF4444' }}>*</span>
            </label>
            <textarea
              required
              rows={6}
              value={formData.summary}
              onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
              style={{ ...TEXTAREA, minHeight: 140 }}
            />
          </div>
          <div>
            <label style={LABEL}>Allegations / Violations</label>
            <textarea
              rows={4}
              value={formData.allegations}
              onChange={(e) => setFormData({ ...formData, allegations: e.target.value })}
              style={TEXTAREA}
            />
          </div>
          <div>
            <label style={LABEL}>Specific Example / Evidence</label>
            <textarea
              rows={4}
              value={formData.specific_example}
              onChange={(e) => setFormData({ ...formData, specific_example: e.target.value })}
              style={TEXTAREA}
            />
          </div>
          <div>
            <label style={LABEL}>Outcome &amp; Resolution Terms</label>
            <textarea
              rows={4}
              value={formData.outcome_terms}
              onChange={(e) => setFormData({ ...formData, outcome_terms: e.target.value })}
              style={TEXTAREA}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={LABEL}>Penalty Amount ($)</label>
              <input
                type="number"
                step="0.01"
                value={formData.penalty_amount || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    penalty_amount: e.target.value ? parseFloat(e.target.value) : undefined,
                  })
                }
                style={INPUT}
              />
            </div>
            <div>
              <label style={LABEL}>License Action</label>
              <input
                type="text"
                value={formData.license_action}
                onChange={(e) => setFormData({ ...formData, license_action: e.target.value })}
                style={INPUT}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Topic Tags */}
      <div style={CARD}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            ...SECTION_HEADER,
          }}
        >
          <span>Topic Tags</span>
          <span style={{ fontSize: 11, color: '#9CA3AF', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>
            {formData.tags?.length || 0} tag{formData.tags?.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div style={{ position: 'relative' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <input
                type="text"
                value={newTag}
                onChange={(e) => handleTagInputChange(e.target.value)}
                onFocus={() => setShowTagSuggestions(true)}
                onBlur={handleTagInputBlur}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    if (filteredTagSuggestions.length > 0) {
                      addTag(filteredTagSuggestions[0])
                    } else {
                      addTag()
                    }
                  }
                }}
                placeholder="Type to search tags or add custom tag..."
                style={INPUT}
              />
              {showTagSuggestions && filteredTagSuggestions.length > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    zIndex: 10,
                    width: '100%',
                    marginTop: 4,
                    backgroundColor: 'white',
                    border: '1px solid #E5E7EB',
                    borderRadius: 6,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    maxHeight: 240,
                    overflowY: 'auto',
                  }}
                >
                  <div style={{ padding: 8 }}>
                    <div
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: '#9CA3AF',
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        padding: '4px 8px',
                        marginBottom: 4,
                      }}
                    >
                      Suggested Tags
                    </div>
                    {filteredTagSuggestions.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => addTag(tag)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '6px 8px',
                          fontSize: 13,
                          color: '#374151',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          borderRadius: 4,
                        }}
                      >
                        {formatTagForDisplay(tag)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => addTag()}
              disabled={!newTag.trim()}
              style={{
                height: 34,
                width: 34,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: newTag.trim() ? '#035F9E' : '#E5E7EB',
                color: newTag.trim() ? 'white' : '#9CA3AF',
                border: 'none',
                borderRadius: 6,
                cursor: newTag.trim() ? 'pointer' : 'default',
                flexShrink: 0,
              }}
            >
              <Plus style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>

        {formData.tags && formData.tags.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 6,
              marginTop: 12,
              paddingTop: 12,
              borderTop: '1px solid #F3F4F6',
            }}
          >
            {formData.tags.map((tag) => (
              <span
                key={tag}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12,
                  color: '#374151',
                  backgroundColor: '#F3F4F6',
                  border: '1px solid #E5E7EB',
                  borderRadius: 4,
                  padding: '3px 8px',
                }}
              >
                {formatTagForDisplay(tag)}
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#9CA3AF',
                    padding: 0,
                    display: 'flex',
                    marginLeft: 2,
                  }}
                  title="Remove tag"
                >
                  <XIcon style={{ width: 12, height: 12 }} />
                </button>
              </span>
            ))}
          </div>
        )}

        <p style={{ fontSize: 12, color: '#9CA3AF', marginTop: 10, marginBottom: 0 }}>
          Start typing to see suggested tags. Press Enter to add the first suggestion.
        </p>
      </div>

      {/* Visibility & Notes */}
      <div style={CARD}>
        <div style={SECTION_HEADER}>Visibility &amp; Notes</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={formData.is_client_safe}
                onChange={(e) => setFormData({ ...formData, is_client_safe: e.target.checked })}
                style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#035F9E' }}
              />
              <span style={{ fontSize: 13, color: '#374151', fontWeight: 500 }}>
                Mark as Client Safe (visible to clients)
              </span>
            </label>
          </div>
          <div>
            <label style={LABEL}>Internal Notes (EASE only &mdash; not visible to clients)</label>
            <textarea
              rows={4}
              value={formData.internal_notes}
              onChange={(e) => setFormData({ ...formData, internal_notes: e.target.value })}
              style={TEXTAREA}
              placeholder="Internal notes, pattern observations, exam relevance, etc."
            />
          </div>
        </div>
      </div>

      {/* Form Actions */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
        <button
          type="button"
          onClick={onCancel}
          style={{
            height: 36,
            padding: '0 16px',
            fontSize: 13,
            color: '#374151',
            backgroundColor: 'white',
            border: '1px solid #E5E7EB',
            borderRadius: 6,
            cursor: 'pointer',
          }}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            height: 36,
            padding: '0 20px',
            fontSize: 13,
            fontWeight: 500,
            backgroundColor: loading ? '#9CA3AF' : '#035F9E',
            color: 'white',
            border: 'none',
            borderRadius: 6,
            cursor: loading ? 'default' : 'pointer',
          }}
        >
          <Save style={{ width: 16, height: 16 }} />
          {loading ? 'Saving...' : 'Save Finding'}
        </button>
      </div>
    </form>
  )
}
