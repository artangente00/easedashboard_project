'use client'

import React, { useState, useEffect } from 'react'
import { Users, Eye, Calendar, AlertCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

interface PeopleListViewProps {
  clientId: string
  onEntityClick: (entityId: string) => void
}

export default function PeopleListView({ clientId, onEntityClick }: PeopleListViewProps) {
  const { user } = useAuth()
  const [people, setPeople] = useState<any[]>([])
  const [entityMap, setEntityMap] = useState<Map<string, string>>(new Map()) // personId -> entityId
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
      const [peopleResponse, entitiesResponse] = await Promise.all([
        fetch(`/api/clients/${clientId}/people`),
        fetch(`/api/clients/${clientId}/audit-hound/entities?entityType=person`),
      ])
      
      if (peopleResponse.ok) {
        const peopleData = await peopleResponse.json()
        setPeople(peopleData || [])
      }
      
      if (entitiesResponse.ok) {
        const entitiesData = await entitiesResponse.json()
        // Create a map of person ID to entity ID
        const map = new Map<string, string>()
        entitiesData.entities?.forEach((entity: any) => {
          if (entity.entity_reference_id) {
            map.set(entity.entity_reference_id, entity.id)
          }
        })
        setEntityMap(map)
      }
    } catch (err: any) {
      console.error('Error loading data:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusColor = (status?: string) => {
    if (!status || status === 'Active') {
      return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
    } else if (status === 'Inactive') {
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
    } else if (status === 'Terminated') {
      return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    }
    return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
  }

  const getRoleColor = (role?: string) => {
    if (!role) return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    if (role.includes('Owner') || role === 'Executive') {
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400'
    } else if (role === 'Loan Officer') {
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
    } else if (role === 'LO Assistant') {
      return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
    }
    return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  }

  if (isLoading) {
    return <div className="text-center py-12 text-gray-500 dark:text-gray-400">Loading people...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">People</h2>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Manage compliance monitoring for all people (LOs, staff, etc.)
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">ROLE</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">FULL NAME</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">STATUS</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">OWNER/EXEC?</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">BRANCH/TEAM</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">EMAIL</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">PHONE</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {people.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Users className="w-12 h-12 text-gray-400 dark:text-gray-500" />
                      <p className="text-gray-500 dark:text-gray-400 font-medium">
                        No people found
                      </p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">
                        People will appear here once added in Client Profile.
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
                people.map((person) => {
                  const entityId = entityMap.get(person.id)
                  return (
                    <tr key={person.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        {person.role && (
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRoleColor(person.role)}`}>
                            {person.role}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        {person.fullName}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(person.employmentStatus)}`}>
                          {person.employmentStatus || 'Active'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {person.isOwnerOrExec ? 'Yes' : 'No'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {person.branchTeam || '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {person.email || '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {person.phoneNumber || '—'}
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

