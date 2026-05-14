'use client'

import { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { AlertCircle } from 'lucide-react'

interface StateLicensingData {
  stateCode: string
  stateName: string
  
  // Company License Info
  companyLicense: {
    isLicensed: boolean
    status: 'Active' | 'Pending' | 'Expired' | 'Inactive'
    expiresDate: string | null
    daysUntilExpiration: number | null
    renewalStatus: string | null
  }
  
  // MLO License Aggregation
  mloLicenses: {
    total: number
    active: number
    pending: number
    expired: number
    expiringIn30Days: number
    expiringIn60Days: number
    expiringIn90Days: number
    earliestExpirationDate: string | null
    daysUntilEarliestExpiration: number | null
  }
  
  // Compliance Risk
  complianceRisk: 'none' | 'low' | 'medium' | 'high' | 'critical'
  riskReason: string | null
  
  // Examinations
  hasOngoingExamination: boolean
  examinationStatus?: string
}

interface LicensingStatesMapProps {
  stateData: Map<string, StateLicensingData>
  onStateClick?: (stateCode: string) => void
  showLabels?: boolean
  mapboxAccessToken: string
  height?: string
  className?: string
}

export default function LicensingStatesMap({ 
  stateData, 
  onStateClick,
  showLabels = true,
  mapboxAccessToken,
  height = 'h-96',
  className = ''
}: LicensingStatesMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<mapboxgl.Map | null>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const originalGeoJSON = useRef<any>(null)
  const popupRef = useRef<mapboxgl.Popup | null>(null)
  const hoveredStateId = useRef<string | null>(null)
  const stateDataRef = useRef(stateData)
  const markersRef = useRef<mapboxgl.Marker[]>([])
  
  // Keep ref updated when stateData changes
  useEffect(() => {
    stateDataRef.current = stateData
  }, [stateData])

  // Get color based on company license status (company-license focused)
  const getStateColor = (data: StateLicensingData | undefined): string => {
    if (!data) return '#d1d5db' // gray-300 (not licensed)
    
    // Primary focus: Company license status
    if (!data.companyLicense.isLicensed) {
      return '#d1d5db' // gray-300 (not licensed)
    }
    
    // Company license expiration risk
    const daysUntil = data.companyLicense.daysUntilExpiration
    if (data.companyLicense.status === 'Expired' || (daysUntil !== null && daysUntil < 0)) {
      return '#dc2626' // red-600 (expired)
    }
    if (daysUntil !== null && daysUntil <= 30) {
      return '#ea580c' // orange-600 (critical - expiring <30 days)
    }
    if (daysUntil !== null && daysUntil <= 60) {
      return '#f59e0b' // amber-500 (high - expiring 30-60 days)
    }
    if (daysUntil !== null && daysUntil <= 90) {
      return '#eab308' // yellow-500 (medium - expiring 60-90 days)
    }
    
    // Active company license (safe)
    if (data.companyLicense.status === 'Active') {
      return '#10b981' // green-500 (licensed and safe)
    }
    
    // Pending or other status
    if (data.companyLicense.status === 'Pending') {
      return '#3b82f6' // blue-500 (pending)
    }
    
    return '#d1d5db' // gray-300 (default)
  }

  const getStateColorHover = (data: StateLicensingData | undefined): string => {
    if (!data) return '#9ca3af' // gray-400
    
    // Match hover colors to base colors (darker)
    if (!data.companyLicense.isLicensed) {
      return '#9ca3af' // gray-400
    }
    
    const daysUntil = data.companyLicense.daysUntilExpiration
    if (data.companyLicense.status === 'Expired' || (daysUntil !== null && daysUntil < 0)) {
      return '#b91c1c' // red-700
    }
    if (daysUntil !== null && daysUntil <= 30) {
      return '#c2410c' // orange-700
    }
    if (daysUntil !== null && daysUntil <= 60) {
      return '#d97706' // amber-600
    }
    if (daysUntil !== null && daysUntil <= 90) {
      return '#ca8a04' // yellow-600
    }
    if (data.companyLicense.status === 'Active') {
      return '#059669' // green-600
    }
    if (data.companyLicense.status === 'Pending') {
      return '#035f9e' // blue-600
    }
    
    return '#9ca3af' // gray-400
  }

  // Helper to get center coordinates of a state
  const getStateCenter = (geometry: any): [number, number] | null => {
    if (geometry.type === 'Polygon') {
      const coords = geometry.coordinates[0]
      let sumLng = 0
      let sumLat = 0
      for (const coord of coords) {
        sumLng += coord[0]
        sumLat += coord[1]
      }
      return [sumLng / coords.length, sumLat / coords.length]
    } else if (geometry.type === 'MultiPolygon') {
      // Use first polygon
      const coords = geometry.coordinates[0][0]
      let sumLng = 0
      let sumLat = 0
      for (const coord of coords) {
        sumLng += coord[0]
        sumLat += coord[1]
      }
      return [sumLng / coords.length, sumLat / coords.length]
    }
    return null
  }

  // Function to add examination markers
  const addExaminationMarkers = (geoJSON: any) => {
    if (!map.current) return

    // Remove existing markers
    markersRef.current.forEach(marker => marker.remove())
    markersRef.current = []

    geoJSON.features.forEach((feature: any) => {
      const stateCode = feature.properties?.stateCode
      const hasOngoingExamination = feature.properties?.hasOngoingExamination

      if (hasOngoingExamination && stateCode) {
        // Calculate center of state for marker placement
        const coordinates = getStateCenter(feature.geometry)
        if (coordinates) {
          // Create marker element
          const el = document.createElement('div')
          el.className = 'examination-marker'
          el.style.cssText = `
            width: 24px;
            height: 24px;
            background-color: #ea580c;
            border-radius: 50%;
            border: 2px solid white;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
          `
          
          // Add alert icon
          const icon = document.createElement('div')
          icon.innerHTML = '⚠️'
          icon.style.cssText = 'font-size: 12px;'
          el.appendChild(icon)

          const marker = new mapboxgl.Marker(el)
            .setLngLat(coordinates)
            .addTo(map.current!)

          markersRef.current.push(marker)
        }
      }
    })
  }

  useEffect(() => {
    if (!mapContainer.current || map.current) return

    // Initialize map
    mapboxgl.accessToken = mapboxAccessToken

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [-98.5795, 39.8283], // Center of US
      zoom: 2.8,
      projection: { name: 'albers' },
      antialias: true,
      fadeDuration: 300,
      attributionControl: false
    })

    // Add navigation controls
    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right')

    map.current.on('load', () => {
      setMapLoaded(true)
      
      // Hide Mapbox attribution
      const style = document.createElement('style')
      style.textContent = `
        .mapboxgl-ctrl-attrib,
        .mapboxgl-ctrl-logo,
        a[href*="mapbox.com/about/maps"] {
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

          originalGeoJSON.current = data

          // Enhance GeoJSON with licensing data
          const enhancedData = {
            ...data,
            features: data.features.map((feature: any) => {
              const stateName = feature.properties?.name
              const stateCode = getStateCodeFromName(stateName)
              const stateData = stateCode ? stateDataRef.current.get(stateCode) : null
              const fillColor = getStateColor(stateData ?? undefined)
              
              return {
                ...feature,
                properties: {
                  ...feature.properties,
                  stateCode: stateCode || '',
                  fillColor: fillColor,
                  hasOngoingExamination: stateData?.hasOngoingExamination || false,
                  complianceRisk: stateData?.complianceRisk || 'none'
                }
              }
            })
          }
          
          // Add source
          if (map.current.getSource('states')) {
            map.current.removeLayer('states-fill')
            map.current.removeLayer('states-outline')
            map.current.removeLayer('states-labels')
            map.current.removeSource('states')
          }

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
              'fill-color': ['get', 'fillColor'],
              'fill-opacity': [
                'case',
                ['boolean', ['feature-state', 'hover'], false],
                0.9,
                0.75
              ],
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
              'line-width': [
                'case',
                ['boolean', ['feature-state', 'hover'], false],
                2.5,
                1.5
              ],
              'line-opacity': 0.9
            }
          })

          // Add labels if enabled
          if (showLabels) {
            map.current.addLayer({
              id: 'states-labels',
              type: 'symbol',
              source: 'states',
              layout: {
                'text-field': ['get', 'name'],
                'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'],
                'text-size': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  3, 10,
                  5, 12,
                  7, 14
                ],
                'text-allow-overlap': false,
                'text-ignore-placement': false
              },
              paint: {
                'text-color': '#111827',
                'text-halo-color': '#ffffff',
                'text-halo-width': 2.5,
                'text-halo-blur': 1
              }
            })
          }

          // Add examination markers for states with ongoing examinations
          addExaminationMarkers(enhancedData)

          // Hover effects
          map.current.on('mouseenter', 'states-fill', (e) => {
            if (!map.current || !e.features || !e.features.length || !e.features[0]) return
            
            const feature = e.features[0]
            const stateCode = feature.properties?.stateCode
            
            if (!stateCode) return

            map.current.getCanvas().style.cursor = 'pointer'

            if (hoveredStateId.current) {
              map.current.setFeatureState(
                { source: 'states', id: hoveredStateId.current },
                { hover: false }
              )
            }
            
            hoveredStateId.current = feature.id as string
            map.current.setFeatureState(
              { source: 'states', id: hoveredStateId.current },
              { hover: true }
            )

            // Create tooltip
            const data = stateDataRef.current.get(stateCode)
            if (!data) return

            // Format expiration date
            const formatExpirationDate = (dateStr: string | null, days: number | null) => {
              if (!dateStr) return 'N/A'
              const date = new Date(dateStr)
              const formatted = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
              if (days !== null && days <= 30) {
                return `${formatted} (${days} days) ⚠️`
              }
              return `${formatted} (${days !== null ? days : 'N/A'} days)`
            }

            // Build company license info (PRIMARY FOCUS)
            const companyLicenseInfo = data.companyLicense.isLicensed 
              ? `
                <div style="padding: 8px; background-color: ${data.companyLicense.status === 'Active' ? '#f0fdf4' : data.companyLicense.status === 'Expired' ? '#fef2f2' : '#fef3c7'}; border-radius: 6px; margin-bottom: 8px;">
                  <div style="font-size: 11px; font-weight: 600; color: #6b7280; text-transform: uppercase; margin-bottom: 6px;">Company License</div>
                  <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
                    <span style="font-size: 12px; font-weight: 500; color: #4b5563;">Status:</span>
                    <span style="font-size: 12px; color: ${data.companyLicense.status === 'Active' ? '#059669' : data.companyLicense.status === 'Expired' ? '#dc2626' : '#f59e0b'}; font-weight: 600;">
                      ${data.companyLicense.status}
                    </span>
                  </div>
                  ${data.companyLicense.expiresDate ? `
                    <div style="display: flex; align-items: center; justify-content: space-between;">
                      <span style="font-size: 12px; font-weight: 500; color: #4b5563;">Expires:</span>
                      <span style="font-size: 12px; color: ${data.companyLicense.daysUntilExpiration !== null && data.companyLicense.daysUntilExpiration <= 30 ? '#dc2626' : '#111827'}; font-weight: 500;">
                        ${formatExpirationDate(data.companyLicense.expiresDate, data.companyLicense.daysUntilExpiration)}
                      </span>
                    </div>
                  ` : '<div style="font-size: 11px; color: #6b5563; font-style: italic;">No expiration date</div>'}
                </div>
              `
              : `
                <div style="padding: 8px; background-color: #f9fafb; border-radius: 6px; margin-bottom: 8px;">
                  <div style="font-size: 11px; font-weight: 600; color: #6b7280; text-transform: uppercase; margin-bottom: 4px;">Company License</div>
                  <div style="font-size: 12px; color: #9ca3af; font-weight: 500;">Not Licensed</div>
                </div>
              `

            // Build loan officer count info (SECONDARY - simple count only)
            const loanOfficerInfo = data.mloLicenses.total > 0
              ? `
                <div style="border-top: 1px solid #e5e7eb; padding-top: 8px;">
                  <div style="display: flex; align-items: center; justify-content: space-between;">
                    <span style="font-size: 11px; font-weight: 500; color: #4b5563;">Loan Officers Licensed:</span>
                    <span style="font-size: 12px; color: #111827; font-weight: 600;">${data.mloLicenses.total}</span>
                  </div>
                  ${data.mloLicenses.active > 0 ? `
                    <div style="font-size: 10px; color: #6b5563; margin-top: 2px;">
                      (${data.mloLicenses.active} active)
                    </div>
                  ` : ''}
                </div>
              `
              : ''

            // Remove existing popup
            if (popupRef.current) {
              popupRef.current.remove()
            }

            // Create popup content (company-license focused)
            const popupContent = document.createElement('div')
            popupContent.style.cssText = 'min-width: 220px; max-width: 280px; padding: 12px; font-family: system-ui, -apple-system, sans-serif;'
            popupContent.innerHTML = `
              <div style="font-weight: 600; color: #111827; font-size: 15px; margin-bottom: 10px;">${data.stateName}</div>
              <div style="display: flex; flex-direction: column; gap: 6px;">
                ${companyLicenseInfo}
                ${loanOfficerInfo}
                ${data.hasOngoingExamination ? `
                  <div style="border-top: 1px solid #e5e7eb; padding-top: 8px; margin-top: 4px;">
                    <div style="display: flex; align-items: center; justify-content: space-between;">
                      <span style="font-size: 11px; font-weight: 500; color: #4b5563;">Examination:</span>
                      <span style="font-size: 11px; color: #ea580c; font-weight: 500;">Ongoing</span>
                    </div>
                  </div>
                ` : ''}
              </div>
            `

            if (e.lngLat) {
              popupRef.current = new mapboxgl.Popup({
                closeButton: false,
                closeOnClick: false,
                anchor: 'bottom',
                offset: [0, -5],
                className: 'map-state-popup'
              })
                .setLngLat(e.lngLat)
                .setDOMContent(popupContent)
                .addTo(map.current)
            }
          })

          map.current.on('mouseleave', 'states-fill', () => {
            if (!map.current) return
            
            map.current.getCanvas().style.cursor = ''
            
            if (hoveredStateId.current) {
              map.current.setFeatureState(
                { source: 'states', id: hoveredStateId.current },
                { hover: false }
              )
              hoveredStateId.current = null
            }

            if (popupRef.current) {
              popupRef.current.remove()
              popupRef.current = null
            }
          })

          // Click handler
          map.current.on('click', 'states-fill', (e) => {
            if (!e.features || !e.features.length || !e.features[0]) return
            
            const feature = e.features[0]
            const stateCode = feature.properties?.stateCode
            
            if (!stateCode) return
            
            if (onStateClick) {
              onStateClick(stateCode)
            }
          })

          // Update popup position on mouse move
          map.current.on('mousemove', 'states-fill', (e) => {
            if (popupRef.current && e.lngLat && e.lngLat.lat !== undefined && e.lngLat.lng !== undefined) {
              popupRef.current.setLngLat(e.lngLat)
            }
          })
        })
        .catch(error => {
          console.error('Error loading states GeoJSON:', error)
        })
    })

    return () => {
      // Clean up markers
      markersRef.current.forEach(marker => marker.remove())
      markersRef.current = []
      
      if (map.current) {
        map.current.remove()
        map.current = null
      }
      if (popupRef.current) {
        popupRef.current.remove()
        popupRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapboxAccessToken])


  // Update map when stateData changes
  useEffect(() => {
    if (!map.current || !mapLoaded || !originalGeoJSON.current) return

    const enhancedData = {
      ...originalGeoJSON.current,
      features: originalGeoJSON.current.features.map((feature: any) => {
        const stateName = feature.properties?.name
        const stateCode = getStateCodeFromName(stateName)
        const stateData = stateCode ? stateDataRef.current.get(stateCode) : null
        const fillColor = getStateColor(stateData ?? undefined)
        
        return {
          ...feature,
          properties: {
            ...feature.properties,
            stateCode: stateCode || '',
            fillColor: fillColor,
            hasOngoingExamination: stateData?.hasOngoingExamination || false,
            complianceRisk: stateData?.complianceRisk || 'none'
          }
        }
      })
    }

    const source = map.current.getSource('states') as mapboxgl.GeoJSONSource
    if (source) {
      source.setData(enhancedData)
      addExaminationMarkers(enhancedData)
    }
  }, [stateData, mapLoaded])

  return (
    <div className={`w-full ${height} rounded-lg overflow-hidden relative shadow-inner border border-gray-200 dark:border-gray-700 ${className}`}>
      {!mapLoaded && (
        <div className="absolute inset-0 bg-gray-50 dark:bg-gray-900 flex items-center justify-center z-10">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Loading map...</p>
          </div>
        </div>
      )}
      <div ref={mapContainer} className="w-full h-full" />
    </div>
  )
}

// Helper functions to convert between state codes and names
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

