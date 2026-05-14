'use client'

import React, { useState } from 'react'
import { LayoutDashboard, Building2, Users, Network } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import AuditHoundDashboardV2 from './audit-hound/AuditHoundDashboardV2'
import BrandingDBAsListView from './audit-hound/BrandingDBAsListView'
import PeopleListView from './audit-hound/PeopleListView'
import BranchesTeamsListView from './audit-hound/BranchesTeamsListView'
import EntityCompliancePassportV2 from './audit-hound/EntityCompliancePassportV2'

interface AuditHoundViewProps {
  clientId: string
}

type TabType = 'dashboard' | 'branding-dbas' | 'people' | 'branches-teams'

export default function AuditHoundView({ clientId }: AuditHoundViewProps) {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null)
  
  // Determine if user is internal (not a client_viewer)
  // Internal users: super_admin, admin, team_member, client_admin
  // External users (viewers): client_viewer
  const isInternalUser = user?.role !== 'client_viewer'

  const tabs = [
    {
      id: 'dashboard' as TabType,
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'branding-dbas' as TabType,
      label: 'Branding & DBAs',
      icon: Building2,
    },
    {
      id: 'people' as TabType,
      label: 'People',
      icon: Users,
    },
    {
      id: 'branches-teams' as TabType,
      label: 'Branches & Teams',
      icon: Network,
    },
  ]

  // If entity is selected, show passport view
  if (selectedEntityId) {
    return (
      <div className="max-w-7xl mx-auto">
        <button
          onClick={() => setSelectedEntityId(null)}
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
        >
          ← Back to {tabs.find(t => t.id === activeTab)?.label || 'List'}
        </button>
        <EntityCompliancePassportV2 
          clientId={clientId} 
          entityId={selectedEntityId}
          onClose={() => setSelectedEntityId(null)}
          isInternalUser={isInternalUser}
        />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">AuditHound</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Compliance Intelligence Portal
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
        <nav className="flex space-x-8" aria-label="Tabs">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors
                  ${
                    isActive
                      ? 'border-[#035F9E] text-[#035F9E] dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'dashboard' && <AuditHoundDashboardV2 clientId={clientId} onEntityClick={setSelectedEntityId} />}
        {activeTab === 'branding-dbas' && <BrandingDBAsListView clientId={clientId} onEntityClick={setSelectedEntityId} />}
        {activeTab === 'people' && <PeopleListView clientId={clientId} onEntityClick={setSelectedEntityId} />}
        {activeTab === 'branches-teams' && <BranchesTeamsListView clientId={clientId} onEntityClick={setSelectedEntityId} />}
      </div>
    </div>
  )
}

