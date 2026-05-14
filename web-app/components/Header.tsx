'use client'

import { type ReactNode, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Settings, LogOut, ChevronDown, Search, UserPlus, Building2 } from 'lucide-react'
import ClientLogo from '@/components/client/ClientLogo'
import Avatar from '@/components/Avatar'
import NotificationBell from '@/components/NotificationBell'
import { useAuth } from '@/context/AuthContext'
import { useClients } from '@/context/ClientContext'

interface HeaderProps {
  title: string | ReactNode
  subtitle?: string
  logo?: string
  logoAlt?: string
  clientId?: string
  actions?: ReactNode
}

export default function Header({ title, subtitle, logo, logoAlt, clientId, actions }: HeaderProps) {
  const router = useRouter()
  const { user } = useAuth()
  const { clients: allClients } = useClients()
  const userRole = user?.role

  const [clientSearchQuery, setClientSearchQuery] = useState('')
  const [showClientResults, setShowClientResults] = useState(false)

  const isTeam = userRole === 'super_admin' || userRole === 'admin' || userRole === 'team_member' || user?.isEaseTeam === true || !userRole

  return (
    <header className="bg-white border-b border-slate-200 px-6 h-14 flex items-center justify-between flex-shrink-0">
      {/* Left: Logo + Title */}
      <div className="flex items-center gap-6 flex-1 min-w-0">
        {(logo || clientId) && (
          <div className="flex-shrink-0">
            {clientId ? (
              <ClientLogo
                clientId={clientId}
                fallbackLogo={logo || null}
                alt={logoAlt || 'Logo'}
                className="h-10 w-auto object-contain"
                showPlaceholder={false}
              />
            ) : logo ? (
              <img
                src={logo}
                alt={logoAlt || 'Logo'}
                className="h-10 w-auto object-contain"
              />
            ) : null}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <h1 className="text-[24px] font-bold text-[#0F172A] truncate">{title}</h1>
          {subtitle && (
            <p className="text-[13px] text-[#6B7280] truncate">{subtitle}</p>
          )}
        </div>
      </div>

      {/* Right: Actions + Search + New Client + Bell */}
      <div className="flex-shrink-0 ml-4 flex items-center gap-3">
        {/* Page-specific actions */}
        {actions}

        {/* Client search bar */}
        {isTeam && (
          <div className="relative">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={clientSearchQuery}
                onChange={(e) => {
                  setClientSearchQuery(e.target.value)
                  setShowClientResults(e.target.value.length > 0)
                }}
                onFocus={() => { if (clientSearchQuery.length > 0) setShowClientResults(true) }}
                placeholder="Search clients..."
                className="w-48 pl-9 pr-3 py-1.5 text-sm border border-gray-200 rounded-md bg-white text-gray-900 focus:ring-2 focus:ring-[#035F9E] focus:border-transparent"
              />
            </div>
            {showClientResults && clientSearchQuery.length > 0 && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => { setShowClientResults(false); setClientSearchQuery('') }} />
                <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-lg shadow-lg border border-gray-200 z-50 overflow-hidden">
                  <div className="max-h-64 overflow-y-auto">
                    {allClients
                      .filter(c => c.name?.toLowerCase().includes(clientSearchQuery.toLowerCase()))
                      .slice(0, 20)
                      .map(client => (
                        <button
                          key={client.id}
                          onClick={() => {
                            router.push(`/clients/${(client as any).slug || client.id}?tab=dashboard`)
                            setShowClientResults(false)
                            setClientSearchQuery('')
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                        >
                          <Building2 className="w-4 h-4 text-gray-400" />
                          <span className="truncate">{client.name}</span>
                        </button>
                      ))
                    }
                    {allClients.filter(c => c.name?.toLowerCase().includes(clientSearchQuery.toLowerCase())).length === 0 && (
                      <div className="px-4 py-3 text-sm text-gray-500 text-center">
                        No clients found
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* New Client button */}
        {isTeam && (
          <button
            onClick={() => router.push('/clients/new')}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: '#035F9E', color: 'white', border: 'none',
              borderRadius: 6, padding: '8px 16px', fontSize: 13,
              fontWeight: 500, cursor: 'pointer', transition: 'background 0.15s',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = '#024a7d')}
            onMouseLeave={e => (e.currentTarget.style.background = '#035F9E')}
          >
            <UserPlus size={14} />
            <span>New Client</span>
          </button>
        )}

        {/* Notification bell */}
        <NotificationBell />
      </div>
    </header>
  )
}
