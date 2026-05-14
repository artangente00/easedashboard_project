'use client'

import React, { useState, useEffect } from 'react'
import { Network, Eye, Calendar, AlertCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

interface BranchesTeamsListViewProps {
  clientId: string
  onEntityClick: (entityId: string) => void
}

export default function BranchesTeamsListView({ clientId, onEntityClick }: BranchesTeamsListViewProps) {
  const { user } = useAuth()
  const [branchesTeams, setBranchesTeams] = useState<any[]>([])
  const [entityMap, setEntityMap] = useState<Map<string, string>>(new Map()) // branchTeamName -> entityId
  const [isLoading, setIsLoading] = useState(true)
  
  // Check if user is client_viewer (read-only)
  const isClientViewer = user?.role === 'client_viewer'

  useEffect(() => {
    loadData()
  }, [clientId])

  const loadData = async () => {
    try {
      setIsLoading(true)
      // Load people from Client Profile (same source as Client Profile uses)
      const [peopleResponse, branchEntitiesResponse, teamEntitiesResponse, corporateTeamEntitiesResponse] = await Promise.all([
        fetch(`/api/clients/${clientId}/people`),
        fetch(`/api/clients/${clientId}/audit-hound/entities?entityType=branch`),
        fetch(`/api/clients/${clientId}/audit-hound/entities?entityType=team`),
        fetch(`/api/clients/${clientId}/audit-hound/entities?entityType=corporate_team`),
      ])
      
      if (peopleResponse.ok) {
        const peopleData = await peopleResponse.json()
        
        // Group people by branch_team to create unique branches/teams
        const branchTeamMap = new Map<string, { name: string, type: string, people: any[], isActive: boolean }>()
        
        peopleData.forEach((person: any) => {
          if (person.branchTeam) {
            const isBranch = person.isRegisteredBranchOrTeam === true
            const type = isBranch ? 'branch' : 'corporate_team'
            
            if (!branchTeamMap.has(person.branchTeam)) {
              branchTeamMap.set(person.branchTeam, {
                name: person.branchTeam,
                type: type,
                people: [],
                isActive: person.employmentStatus === 'Active',
              })
            }
            
            const bt = branchTeamMap.get(person.branchTeam)!
            bt.people.push(person)
            // If any person is active, mark the branch/team as active
            if (person.employmentStatus === 'Active') {
              bt.isActive = true
            }
          }
        })
        
        // Convert map to array
        const branchesTeamsList = Array.from(branchTeamMap.values())
        setBranchesTeams(branchesTeamsList)
      }
      
      // Load entities to map branch/team names to entity IDs
      const [branchData, teamData, corporateTeamData] = await Promise.all([
        branchEntitiesResponse.ok ? branchEntitiesResponse.json() : { entities: [] },
        teamEntitiesResponse.ok ? teamEntitiesResponse.json() : { entities: [] },
        corporateTeamEntitiesResponse.ok ? corporateTeamEntitiesResponse.json() : { entities: [] },
      ])
      
      const map = new Map<string, string>()
      ;[branchData, teamData, corporateTeamData].forEach(entityData => {
        entityData.entities?.forEach((entity: any) => {
          map.set(entity.name, entity.id)
        })
      })
      setEntityMap(map)
    } catch (err: any) {
      console.error('Error loading data:', err)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return <div className="text-center py-12 text-gray-500 dark:text-gray-400">Loading branches & teams...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Branches & Teams</h2>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Manage compliance monitoring for all branches and corporate teams
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Monitoring Frequency</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Last Review</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Next Review Due</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Open Findings</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Risk Score</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Action</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {branchesTeams.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Network className="w-12 h-12 text-gray-400 dark:text-gray-500" />
                      <p className="text-gray-500 dark:text-gray-400 font-medium">
                        No branches or teams found
                      </p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">
                        Branches and teams will appear here once added in Client Profile.
                      </p>
                      {!isClientViewer && (
                        <button
                          onClick={async () => {
                            try {
                              await fetch(`/api/clients/${clientId}/audit-hound/entities/sync`, { method: 'POST' })
                              loadData()
                            } catch (err) {
                              console.error('Sync error:', err)
                            }
                          }}
                          className="mt-2 px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-900/20 rounded-lg"
                        >
                          Sync from Client Profile
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                branchesTeams.map((bt) => {
                  const entityId = entityMap.get(bt.name)
                  return (
                    <tr key={bt.name} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          {bt.name}
                          {!bt.isActive && (
                            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400">
                              Inactive
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 capitalize">
                          {bt.type === 'branch' ? 'Branch' : 'Corporate Team'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        Monthly
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        Never
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        —
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        0
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        —
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                        {entityId ? (
                          <button
                            onClick={() => onEntityClick(entityId)}
                            className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium inline-flex items-center gap-1"
                          >
                            <Eye className="w-4 h-4" />
                            View Passport
                          </button>
                        ) : (
                          <span className="text-gray-400 dark:text-gray-500 text-sm">Not synced</span>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

