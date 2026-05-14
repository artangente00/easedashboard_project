'use client'

import React, { useState, useEffect } from 'react'
import { Building2, Eye, Calendar, AlertCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

interface BrandingDBAsListViewProps {
  clientId: string
  onEntityClick: (entityId: string) => void
}

export default function BrandingDBAsListView({ clientId, onEntityClick }: BrandingDBAsListViewProps) {
  const { user } = useAuth()
  const [dbas, setDbas] = useState<any[]>([])
  const [entityMap, setEntityMap] = useState<Map<string, string>>(new Map()) // dbaId -> entityId
  const [isLoading, setIsLoading] = useState(true)
  
  // Check if user is client_viewer (read-only)
  const isClientViewer = user?.role === 'client_viewer'

  useEffect(() => {
    loadData()
  }, [clientId])

  const loadData = async () => {
    try {
      setIsLoading(true)
      // Load branding and DBAs from Client Profile (same source as Client Profile uses)
      const [brandingResponse, dbasResponse, entitiesResponse] = await Promise.all([
        fetch(`/api/clients/${clientId}/branding`),
        fetch(`/api/clients/${clientId}/dbas`),
        fetch(`/api/clients/${clientId}/audit-hound/entities?entityType=dba`),
      ])
      
      const allDbas: any[] = []
      let brandingData: any = null
      let dbasData: any[] = []
      
      // Get branding data to include primary DBA
      if (brandingResponse.ok) {
        brandingData = await brandingResponse.json()
      }
      
      // Get actual DBA records from client_dbas table
      if (dbasResponse.ok) {
        dbasData = await dbasResponse.json() || []
        allDbas.push(...dbasData)
      }
      
      // If there's a primary_dba in branding that's not in the dbas list, add it
      if (brandingData?.primaryDba) {
        const primaryDbaExists = dbasData.some(dba => 
          dba.dbaName?.toLowerCase() === brandingData.primaryDba?.toLowerCase()
        )
        
        if (!primaryDbaExists) {
          allDbas.unshift({
            id: `primary-dba-${brandingData.primaryDba}`,
            dbaName: brandingData.primaryDba,
            nmlsId: null,
            isPrimary: true,
            isActive: true,
            isFromBranding: true, // Flag to indicate this is from branding table, not client_dbas
          })
        }
      }
      
      setDbas(allDbas)
      
      // Map DBA IDs to entity IDs
      if (entitiesResponse.ok) {
        const entitiesData = await entitiesResponse.json()
        const map = new Map<string, string>()
        entitiesData.entities?.forEach((entity: any) => {
          if (entity.entity_reference_id) {
            map.set(entity.entity_reference_id, entity.id)
          }
          // Also map by name for primary DBA from branding
          if (entity.name && entity.entity_type === 'dba') {
            map.set(entity.name, entity.id)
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

  if (isLoading) {
    return <div className="text-center py-12 text-gray-500 dark:text-gray-400">Loading DBAs...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Branding & DBAs</h2>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Manage compliance monitoring for all DBAs and brand entities
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Monitoring Frequency</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Last Review</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Next Review Due</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Open Findings</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Risk Score</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Action</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {dbas.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Building2 className="w-12 h-12 text-gray-400 dark:text-gray-500" />
                      <p className="text-gray-500 dark:text-gray-400 font-medium">
                        No DBAs found
                      </p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">
                        DBAs will appear here once added in Client Profile.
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
                dbas.map((dba) => {
                  // For primary DBA from branding table, try to find entity by name
                  const entityId = dba.isFromBranding 
                    ? entityMap.get(dba.dbaName) || entityMap.get(dba.id)
                    : entityMap.get(dba.id)
                  return (
                    <tr key={dba.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          {dba.dbaName}
                          {dba.isPrimary && (
                            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400">
                              Primary
                            </span>
                          )}
                          {!dba.isActive && (
                            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400">
                              Inactive
                            </span>
                          )}
                        </div>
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

