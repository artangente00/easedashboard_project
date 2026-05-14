'use client'

import { useState, useMemo } from 'react'
import Layout from '@/components/Layout'
import { Search, ExternalLink, Tag } from 'lucide-react'

interface Partner {
  id: string
  name: string
  description: string
  url: string
  category: string
  logo?: string
  hasDiscount?: boolean
}

const PARTNERS: Partner[] = [
  {
    id: 'mortgage-educators',
    name: 'Mortgage Educators & Compliance',
    description: 'Go-to online resource for mortgage training and education. Offers state-specific courses for new loan officers that meet both national and state requirements in one place, as well as tailored course bundles for licensed LOs adding new states and completing continuing education.',
    url: 'https://mortgageeducators.com/EASECA',
    category: 'Training & Education',
    logo: '/partner-logos/mortgage-educators-compliance.png',
  },
  {
    id: 'mortgagetech-assist',
    name: 'MortgageTECH Assist',
    description: "Handles your mortgage technology and IT needs so you can focus on growing your business. Whether you're converting from retail to wholesale or scaling your current operation, MortgageTECH Assist helps make technology feel seamless and supports your growth every step of the way.",
    url: 'https://www.mortgagetechassist.com',
    category: 'Technology',
    logo: '/partner-logos/mortgagetech-assist.png',
  },
  {
    id: 'capital-insurance',
    name: 'Capital Insurance Services, Inc.',
    description: "Independent insurance agency with deep experience serving Michigan mortgage companies. Supports professional liability (E&O), cyber liability, workers' compensation, business insurance, and required bonds. EASE clients receive preferred partner support and competitive pricing. Use code EASEPE where applicable.",
    url: 'https://capitalinsurance.com',
    category: 'Insurance',
    logo: '/partner-logos/capital-insurance.png',
    hasDiscount: true,
  },
  {
    id: 'elite-registered-agent',
    name: 'Elite Registered Agent',
    description: 'Acts as your registered agent and helps keep your business entities in good standing by managing state filings, legal notices, and compliance requirements as you operate and expand across multiple states.',
    url: 'https://eliteregistered.com',
    category: 'Compliance Services',
    logo: '/partner-logos/elite-registered-agent.png',
  },
  {
    id: 'd2-screening',
    name: 'D2 Screening',
    description: 'Mortgage-specific background checks and screening services aligned with state licensing and compliance requirements. Specializes in mortgage compliance background checks and understands state-specific requirements. EASE clients receive significantly discounted rates through our partnership.',
    url: 'https://d2screening.com',
    category: 'Compliance Services',
    logo: '/partner-logos/d2-screening.png',
    hasDiscount: true,
  },
  {
    id: 'digitalhire',
    name: 'DigitalHire',
    description: 'AI-powered hiring platform that replaces traditional resumes with short video submissions, allowing candidates to showcase their skills, personality, and cultural fit in about 90 seconds — helping mortgage companies hire faster and make better decisions.',
    url: 'https://digitalhire.com',
    category: 'Technology',
    logo: '/partner-logos/digitalhire.png',
  },
]

const CATEGORIES = ['All Categories', 'Training & Education', 'Technology', 'Insurance', 'Compliance Services']

const CAT_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  'Training & Education': { bg: '#F0FDF4', color: '#166534', border: '#BBF7D0' },
  'Technology':           { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
  'Insurance':            { bg: '#FEF9C3', color: '#92400E', border: '#FDE68A' },
  'Compliance Services':  { bg: '#FAF5FF', color: '#6B21A8', border: '#E9D5FF' },
}

function LogoDisplay({ partner }: { partner: Partner }) {
  const [err, setErr] = useState(false)
  const initials = partner.name.split(' ').slice(0, 2).map((w: string) => w[0]).join('').toUpperCase()
  if (partner.logo && !err) {
    return <img src={partner.logo} alt={partner.name} onError={() => setErr(true)}
      style={{ maxHeight: 36, maxWidth: 120, objectFit: 'contain' }} />
  }
  return (
    <div style={{ width: 40, height: 40, borderRadius: 6, background: '#EFF6FF', color: '#035F9E',
      fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {initials}
    </div>
  )
}

function PartnerCard({ partner }: { partner: Partner }) {
  const [expanded, setExpanded] = useState(false)
  const cs = CAT_STYLE[partner.category] || { bg: '#F3F4F6', color: '#374151', border: '#E5E7EB' }
  const long = partner.description.length > 160

  return (
    <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: 8, padding: 20,
      display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <LogoDisplay partner={partner} />
        <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em',
          padding: '2px 7px', borderRadius: 4, border: `1px solid ${cs.border}`,
          background: cs.bg, color: cs.color, whiteSpace: 'nowrap' }}>
          {partner.category}
        </span>
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 8 }}>{partner.name}</div>
      <div style={{ fontSize: 13, color: '#6B7280', lineHeight: 1.55, marginBottom: 4,
        ...(!expanded && long ? { display: '-webkit-box', WebkitLineClamp: 3,
          WebkitBoxOrient: 'vertical' as const, overflow: 'hidden' } : {}) }}>
        {partner.description}
      </div>
      {long && (
        <button onClick={() => setExpanded(e => !e)}
          style={{ fontSize: 12, color: '#035F9E', background: 'none', border: 'none',
            cursor: 'pointer', padding: 0, marginBottom: 8, textAlign: 'left' }}>
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
      <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid #F3F4F6',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <a href={partner.url} target="_blank" rel="noopener noreferrer"
          style={{ fontSize: 13, fontWeight: 500, color: '#035F9E', textDecoration: 'none',
            display: 'flex', alignItems: 'center', gap: 4 }}>
          Visit Partner <ExternalLink size={13} />
        </a>
        {partner.hasDiscount && (
          <span style={{ fontSize: 11, fontWeight: 500, padding: '2px 7px', borderRadius: 4,
            background: '#F0FDF4', color: '#166534', border: '1px solid #BBF7D0',
            display: 'flex', alignItems: 'center', gap: 4 }}>
            <Tag size={10} /> EASE discount
          </span>
        )}
      </div>
    </div>
  )
}

export default function PartnerDirectoryPage() {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('All Categories')

  const filtered = useMemo(() => PARTNERS.filter(p => {
    const s = search.toLowerCase()
    const matchSearch = !search || p.name.toLowerCase().includes(s) || p.description.toLowerCase().includes(s)
    const matchCat = activeCategory === 'All Categories' || p.category === activeCategory
    return matchSearch && matchCat
  }), [search, activeCategory])

  return (
    <Layout>
      <div style={{ padding: '32px 32px 48px', background: '#FAFBFC', minHeight: '100%' }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 20, fontWeight: 600, color: '#111827', margin: 0 }}>Partner Directory</h1>
          <p style={{ fontSize: 13, color: '#6B7280', margin: '4px 0 0' }}>
            Vetted partners and preferred vendors for EASE clients
          </p>
        </div>

        <div style={{ position: 'relative', marginBottom: 12 }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
          <input type="text" placeholder="Search partners..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ width: '100%', height: 34, paddingLeft: 32, paddingRight: 12,
              border: '1px solid #E5E7EB', borderRadius: 6, fontSize: 13, color: '#111827',
              background: 'white', outline: 'none', boxSizing: 'border-box' }} />
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 24 }}>
          {CATEGORIES.map(cat => (
            <button key={cat} onClick={() => setActiveCategory(cat)} style={{
              fontSize: 13, padding: '4px 12px', borderRadius: 20, cursor: 'pointer',
              border: activeCategory === cat ? '1px solid #BFDBFE' : '1px solid #E5E7EB',
              background: activeCategory === cat ? '#EFF6FF' : 'white',
              color: activeCategory === cat ? '#035F9E' : '#6B7280',
              fontWeight: activeCategory === cat ? 600 : 400 }}>
              {cat}
            </button>
          ))}
        </div>

        {filtered.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {filtered.map(p => <PartnerCard key={p.id} partner={p} />)}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '64px 0' }}>
            <Search size={32} style={{ color: '#D1D5DB', margin: '0 auto 12px', display: 'block' }} />
            <div style={{ fontSize: 14, color: '#6B7280', marginBottom: 8 }}>No partners found</div>
            <button onClick={() => { setSearch(''); setActiveCategory('All Categories') }}
              style={{ fontSize: 13, color: '#035F9E', background: 'none', border: 'none', cursor: 'pointer' }}>
              Clear filters
            </button>
          </div>
        )}
      </div>
    </Layout>
  )
}
