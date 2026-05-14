'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { Search, Maximize2, ChevronDown } from 'lucide-react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'

interface Client {
  id: string
  name: string
  nmlsId?: string | null
  is_active?: boolean | null
}

interface RegistrationMapProps {
  selectedState: string | null
  onStateClick: (stateCode: string) => void
  licenses?: Array<{ state: string; company?: string; licenseNameType?: string }>
  activeOrders?: Array<{ state: string; licenseName: string; overallStatus: string; clientName: string }>
  onClientSelect?: (clientName: string | null) => void
  isExpanded?: boolean
  onToggleExpand?: () => void
}

const US_STATES = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'DC', name: 'District of Columbia' },
  { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' },
  { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' },
]

export default function RegistrationMap({ selectedState, onStateClick, licenses = [], activeOrders = [], onClientSelect, isExpanded = false, onToggleExpand }: RegistrationMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<mapboxgl.Map | null>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)
  const [clients, setClients] = useState<Client[]>([])
  const [loadingClients, setLoadingClients] = useState(false)
  const [tooltip, setTooltip] = useState<{ stateName: string; licenseNames: string[]; orderNames: string[]; isComingSoon: boolean; x: number; y: number } | null>(null)
  const mapboxAccessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || ''

  // Fetch clients from API
  useEffect(() => {
    const fetchClients = async () => {
      setLoadingClients(true)
      try {
        const response = await fetch('/api/clients')
        if (response.ok) {
          const data = await response.json()
          // Filter for active clients only
          const activeClients = (data || []).filter((client: Client) => 
            client.is_active === true || client.is_active === null
          )
          setClients(activeClients)
        }
      } catch (error) {
        console.error('Error fetching clients:', error)
      } finally {
        setLoadingClients(false)
      }
    }
    fetchClients()
  }, [])

  // Helper function to normalize state to uppercase code
  const normalizeStateCode = (state: string | null | undefined): string | null => {
    if (!state) return null
    const trimmed = state.trim().toUpperCase()
    // If it's already a 2-letter code, return it
    if (trimmed.length === 2) {
      return trimmed
    }
    // If it's a state name, convert to code
    const stateObj = US_STATES.find(s => 
      s.name.toUpperCase() === trimmed || s.code.toUpperCase() === trimmed
    )
    return stateObj ? stateObj.code : trimmed
  }

  // Get states for selected client (or all states with any client data when "All Clients" is selected)
  const clientStates = useMemo(() => {
    // If "All Clients" is selected, return all states that have licenses from any client
    if (!selectedClient) {
      const allStatesWithLicenses = new Set<string>()
      licenses.forEach(license => {
        if (license.state) {
          const normalized = normalizeStateCode(license.state)
          if (normalized) {
            allStatesWithLicenses.add(normalized)
          }
        }
      })
      return allStatesWithLicenses
    }
    
    // Filter licenses by selected client name and get unique states
    const clientLicenses = licenses.filter(license => {
      return license.company === selectedClient.name
    })
    
    // Extract unique state codes (normalized)
    const states = new Set<string>()
    clientLicenses.forEach(license => {
      if (license.state) {
        const normalized = normalizeStateCode(license.state)
        if (normalized) {
          states.add(normalized)
        }
      }
    })
    
    return states
  }, [selectedClient, licenses])

  // Get states with active orders but no active licenses (Coming Soon states)
  const comingSoonStates = useMemo(() => {
    // Normalize and collect states with active licenses
    const statesWithActiveLicenses = new Set<string>()
    licenses
      .filter(license => license.state && (selectedClient ? license.company === selectedClient.name : true))
      .forEach(license => {
        const normalized = normalizeStateCode(license.state)
        if (normalized) {
          statesWithActiveLicenses.add(normalized)
        }
      })
    
    // Normalize and collect states with orders
    const statesWithOrders = new Set<string>()
    activeOrders
      .filter(order => order.state && (selectedClient ? order.clientName === selectedClient.name : true))
      .forEach(order => {
        const normalized = normalizeStateCode(order.state)
        if (normalized) {
          statesWithOrders.add(normalized)
        }
      })
    
    // Coming Soon = has orders but no active licenses
    const comingSoon = new Set<string>()
    statesWithOrders.forEach(state => {
      if (!statesWithActiveLicenses.has(state)) {
        comingSoon.add(state)
      }
    })
    
    // Debug logging
    console.log('=== Coming Soon States Calculation ===')
    console.log('Selected client:', selectedClient?.name || 'All Clients')
    console.log('Active orders count:', activeOrders.length)
    console.log('Licenses count:', licenses.length)
    console.log('States with orders:', Array.from(statesWithOrders).sort())
    console.log('States with licenses:', Array.from(statesWithActiveLicenses).sort())
    console.log('Coming Soon states:', Array.from(comingSoon).sort())
    console.log('=====================================')
    
    return comingSoon
  }, [licenses, activeOrders, selectedClient])

  // Get license names for a state
  const getLicenseNames = (stateCode: string): string[] => {
    let stateLicenses
    if (selectedClient) {
      // Filter by selected client's licenses
      stateLicenses = licenses.filter(license => 
        license.company === selectedClient.name && license.state === stateCode
      )
    } else {
      stateLicenses = licenses.filter(license => license.state === stateCode)
    }
    
    // Extract unique license names
    const licenseNames = stateLicenses
      .map(license => license.licenseNameType || license.company || 'Unknown License')
      .filter((name, index, self) => self.indexOf(name) === index) // Get unique names
    
    return licenseNames
  }

  // Get order names for a state (Coming Soon)
  const getOrderNames = (stateCode: string): string[] => {
    let stateOrders
    if (selectedClient) {
      // Filter by selected client's orders
      stateOrders = activeOrders.filter(order => 
        order.clientName === selectedClient.name && order.state === stateCode
      )
    } else {
      stateOrders = activeOrders.filter(order => order.state === stateCode)
    }
    
    // Extract unique order/license names
    const orderNames = stateOrders
      .map(order => order.licenseName || 'Unknown Order')
      .filter((name, index, self) => self.indexOf(name) === index) // Get unique names
    
    return orderNames
  }

  useEffect(() => {
    if (!mapContainer.current || map.current) return
    
    if (!mapboxAccessToken) {
      console.warn('Mapbox access token not found. Map will not be displayed.')
      return
    }

    mapboxgl.accessToken = mapboxAccessToken

    const currentMap = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [-98.5795, 39.8283],
      zoom: 3,
      projection: { name: 'albers' },
      attributionControl: false,
    })

    map.current = currentMap

    currentMap.on('load', () => {
      setMapLoaded(true)

      // Hide Mapbox attribution
      const style = document.createElement('style')
      style.textContent = `
        .mapboxgl-ctrl-attrib,
        .mapboxgl-ctrl-logo {
          display: none !important;
        }
      `
      if (!document.head.querySelector('style[data-mapbox-hide-attribution]')) {
        style.setAttribute('data-mapbox-hide-attribution', 'true')
        document.head.appendChild(style)
      }

      // Fetch US states GeoJSON
      fetch('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json')
        .then(response => response.json())
        .then(data => {
          if (!map.current) return

          // Helper function to enhance data with state selection
          const enhanceData = (geoData: any, currentClientStates: Set<string>, currentComingSoonStates: Set<string>) => {
            return {
              ...geoData,
              features: geoData.features.map((feature: any) => {
                const stateName = feature.properties?.name
                const stateCode = getStateCodeFromName(stateName)
                const normalizedStateCode = stateCode ? stateCode.toUpperCase() : null
                const normalizedSelectedState = selectedState ? normalizeStateCode(selectedState) : null
                const isSelected = normalizedSelectedState === normalizedStateCode
                // When "All Clients" is selected, show all states with licenses; otherwise show only selected client's states
                const isClientState = currentClientStates.has(normalizedStateCode || '')
                const isComingSoon = currentComingSoonStates.has(normalizedStateCode || '')
                
                return {
                  ...feature,
                  properties: {
                    ...feature.properties,
                    stateCode: stateCode || '',
                    isSelected,
                    isClientState,
                    isComingSoon,
                  }
                }
              })
            }
          }

          // Highlight selected state, client states, and coming soon states
          const enhancedData = enhanceData(data, clientStates, comingSoonStates)

          map.current.addSource('states', {
            type: 'geojson',
            data: enhancedData
          })

          // Add fill layer
          map.current.addLayer({
            id: 'states-fill',
            type: 'fill',
            source: 'states',
            paint: {
              'fill-color': [
                'case',
                ['get', 'isSelected'],
                '#035F9E', // Blue for selected
                ['get', 'isComingSoon'],
                '#eab308', // Yellow for Coming Soon states (orders but no active licenses)
                ['get', 'isClientState'],
                '#10b981', // Green for states with active licenses (client-specific or all clients)
                '#d1d5db' // Gray for others
              ],
              'fill-opacity': 0.75,
              'fill-outline-color': '#ffffff'
            }
          })

          // Add outline
          map.current.addLayer({
            id: 'states-outline',
            type: 'line',
            source: 'states',
            paint: {
              'line-color': '#ffffff',
              'line-width': 1.5,
              'line-opacity': 0.9
            }
          })

          // Update source when selectedState, client, or coming soon states change
          const updateStateSelection = (currentClientStates: Set<string>, currentComingSoonStates: Set<string>) => {
            if (!map.current) return
            const source = map.current.getSource('states') as mapboxgl.GeoJSONSource
            if (!source) return

            const currentData = source._data as any
            if (!currentData || !currentData.features) return

            const updatedData = {
              ...currentData,
              features: currentData.features.map((feature: any) => {
        const stateCode = feature.properties?.stateCode
        const normalizedStateCode = stateCode ? stateCode.toUpperCase() : null
        const normalizedSelectedState = selectedState ? normalizeStateCode(selectedState) : null
        const isSelected = normalizedSelectedState === normalizedStateCode
        // When "All Clients" is selected, show all states with licenses; otherwise show only selected client's states
        const isClientState = currentClientStates.has(normalizedStateCode || '')
        const isComingSoon = currentComingSoonStates.has(normalizedStateCode || '')
                return {
                  ...feature,
                  properties: {
                    ...feature.properties,
                    isSelected,
                    isClientState,
                    isComingSoon,
                  }
                }
              })
            }
            source.setData(updatedData)
          }

          // Click handler
          map.current.on('click', 'states-fill', (e) => {
            if (!e.features || !e.features.length) return
            const stateCode = e.features[0]?.properties?.stateCode
            if (stateCode && onStateClick) {
              onStateClick(stateCode)
            }
          })

          // Initial state selection update
          updateStateSelection(clientStates, comingSoonStates)

          // Hover effects
          map.current.on('mouseenter', 'states-fill', () => {
            if (map.current) {
              map.current.getCanvas().style.cursor = 'pointer'
            }
          })

          map.current.on('mouseleave', 'states-fill', () => {
            if (map.current) {
              map.current.getCanvas().style.cursor = ''
            }
            setTooltip(null)
          })

          // Mouse move handler for tooltip
          map.current.on('mousemove', 'states-fill', (e) => {
            if (!e.features || !e.features.length || !map.current) return

            const feature = e.features[0]!
            const stateName = feature.properties?.name
            const stateCode = feature.properties?.stateCode
            const isComingSoon = feature.properties?.isComingSoon || false
            
            if (stateName && stateCode) {
              const licenseNames = getLicenseNames(stateCode)
              const orderNames = getOrderNames(stateCode)
              const point = e.point
              
              setTooltip({
                stateName,
                licenseNames,
                orderNames,
                isComingSoon,
                x: point.x,
                y: point.y,
              })
            }
          })
        })
        .catch(error => {
          console.error('Error loading states GeoJSON:', error)
        })
    })

    return () => {
      if (map.current) {
        map.current.remove()
        map.current = null
      }
    }
  }, [mapboxAccessToken, onStateClick, selectedState, selectedClient, clientStates, comingSoonStates])

  // Update map when selectedState, selectedClient, or comingSoonStates changes
  useEffect(() => {
    if (!map.current || !mapLoaded) return

    const source = map.current.getSource('states') as mapboxgl.GeoJSONSource
    if (!source) return

    const currentData = source._data as any
    if (!currentData || !currentData.features) return

    const updatedData = {
      ...currentData,
      features: currentData.features.map((feature: any) => {
        const stateCode = feature.properties?.stateCode
        const normalizedStateCode = stateCode ? stateCode.toUpperCase() : null
        const normalizedSelectedState = selectedState ? normalizeStateCode(selectedState) : null
        const isSelected = normalizedSelectedState === normalizedStateCode
        // When "All Clients" is selected, show all states with licenses; otherwise show only selected client's states
        const isClientState = clientStates.has(normalizedStateCode || '')
        const isComingSoon = comingSoonStates.has(normalizedStateCode || '')
        
        // Debug log for Coming Soon states
        if (isComingSoon) {
          console.log(`State ${normalizedStateCode} is marked as Coming Soon`)
        }
        
        return {
          ...feature,
          properties: {
            ...feature.properties,
            isSelected,
            isClientState,
            isComingSoon,
          }
        }
      })
    }
    source.setData(updatedData)
  }, [selectedState, selectedClient, clientStates, comingSoonStates, mapLoaded])

  // Resize map when expanded state changes
  useEffect(() => {
    if (map.current && mapLoaded) {
      setTimeout(() => {
        map.current?.resize()
      }, 100)
    }
  }, [isExpanded, mapLoaded])

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-center mb-4">
        {onToggleExpand && (
          <button 
            onClick={onToggleExpand}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
            title={isExpanded ? "Collapse map" : "Expand map"}
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 z-10" />
          <select
            value={selectedClient?.id || ''}
            onChange={(e) => {
              const clientId = e.target.value
              if (clientId) {
                const client = clients.find(c => c.id === clientId)
                setSelectedClient(client || null)
                // Notify parent component to update filters
                if (onClientSelect && client) {
                  onClientSelect(client.name)
                }
              } else {
                setSelectedClient(null)
                if (onClientSelect) {
                  onClientSelect(null)
                }
              }
            }}
            className="w-full pl-10 pr-8 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
          >
            <option value="">All Clients</option>
            {loadingClients ? (
              <option value="" disabled>Loading clients...</option>
            ) : (
              clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name} {client.nmlsId && `(NMLS: ${client.nmlsId})`}
                </option>
              ))
            )}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
        </div>
      </div>

      {/* Map */}
      <div className="relative flex-1 min-h-0">
        <div ref={mapContainer} className="w-full h-full min-h-[500px] rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700" />
        {(!mapLoaded || !mapboxAccessToken) && (
          <div className="absolute inset-0 bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
            <div className="text-center">
              {!mapboxAccessToken ? (
                <>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Map unavailable</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">Mapbox token not configured</p>
                </>
              ) : (
                <>
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Loading map...</p>
                </>
              )}
            </div>
          </div>
        )}

        {/* Legend */}
        {mapLoaded && (
          <div className="absolute bottom-4 right-4 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg p-4 z-10">
            <div className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Legend</div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-blue-500 border border-white"></div>
                <span className="text-xs text-gray-700 dark:text-gray-300">Selected State</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-green-500 border border-white"></div>
                <span className="text-xs text-gray-700 dark:text-gray-300">Active Licenses</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-yellow-500 border border-white"></div>
                <span className="text-xs text-gray-700 dark:text-gray-300">Coming Soon</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-gray-300 dark:bg-gray-600 border border-white"></div>
                <span className="text-xs text-gray-700 dark:text-gray-300">No Data</span>
              </div>
            </div>
          </div>
        )}

        {/* Tooltip */}
        {tooltip && (
          <div
            className="absolute z-10 bg-white dark:bg-gray-800 border border-blue-300 dark:border-blue-600 rounded-lg shadow-lg p-3 pointer-events-none"
            style={{
              left: `${Math.min(tooltip.x + 10, (mapContainer.current?.offsetWidth || 0) - 300)}px`,
              top: `${Math.max(tooltip.y - 60, 10)}px`,
              maxWidth: '300px',
            }}
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="text-sm font-semibold text-gray-900 dark:text-white">
                {tooltip.stateName}
              </div>
              {tooltip.isComingSoon && (
                <span className="px-2 py-0.5 text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 rounded-full">
                  Coming Soon
                </span>
              )}
            </div>
            {tooltip.isComingSoon && tooltip.orderNames.length > 0 ? (
              <div className="space-y-1">
                <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Orders in Progress:
                </div>
                {tooltip.orderNames.map((name, index) => (
                  <div key={index} className="text-xs text-gray-600 dark:text-gray-400">
                    • {name}
                  </div>
                ))}
              </div>
            ) : tooltip.licenseNames.length > 0 ? (
              <div className="space-y-1">
                <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  License Names:
                </div>
                {tooltip.licenseNames.map((name, index) => (
                  <div key={index} className="text-xs text-gray-600 dark:text-gray-400">
                    • {name}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-gray-500 dark:text-gray-500">
                No licenses
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  )
}

function getStateCodeFromName(name: string): string | null {
  const stateMap: Record<string, string> = {
    'Alabama': 'AL', 'Alaska': 'AK', 'Arizona': 'AZ', 'Arkansas': 'AR',
    'California': 'CA', 'Colorado': 'CO', 'Connecticut': 'CT', 'Delaware': 'DE',
    'Florida': 'FL', 'Georgia': 'GA', 'Hawaii': 'HI', 'Idaho': 'ID',
    'Illinois': 'IL', 'Indiana': 'IN', 'Iowa': 'IA', 'Kansas': 'KS',
    'Kentucky': 'KY', 'Louisiana': 'LA', 'Maine': 'ME', 'Maryland': 'MD',
    'Massachusetts': 'MA', 'Michigan': 'MI', 'Minnesota': 'MN', 'Mississippi': 'MS',
    'Missouri': 'MO', 'Montana': 'MT', 'Nebraska': 'NE', 'Nevada': 'NV',
    'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY',
    'North Carolina': 'NC', 'North Dakota': 'ND', 'Ohio': 'OH', 'Oklahoma': 'OK',
    'Oregon': 'OR', 'Pennsylvania': 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC',
    'South Dakota': 'SD', 'Tennessee': 'TN', 'Texas': 'TX', 'Utah': 'UT',
    'Vermont': 'VT', 'Virginia': 'VA', 'Washington': 'WA', 'West Virginia': 'WV',
    'Wisconsin': 'WI', 'Wyoming': 'WY', 'District of Columbia': 'DC'
  }
  return stateMap[name] || null
}
