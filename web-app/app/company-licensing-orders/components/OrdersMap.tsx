'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { Search, Maximize2 } from 'lucide-react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'

interface OrdersMapProps {
  orders: Array<{ state: string; overallStatus: string }>
  selectedState: string | null
  onStateClick: (stateCode: string) => void
}

const US_STATES = [
  { code: 'AL', name: 'Alabama' }, { code: 'AK', name: 'Alaska' }, { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' }, { code: 'CA', name: 'California' }, { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' }, { code: 'DE', name: 'Delaware' }, { code: 'DC', name: 'District of Columbia' },
  { code: 'FL', name: 'Florida' }, { code: 'GA', name: 'Georgia' }, { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' }, { code: 'IL', name: 'Illinois' }, { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' }, { code: 'KS', name: 'Kansas' }, { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' }, { code: 'ME', name: 'Maine' }, { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' }, { code: 'MI', name: 'Michigan' }, { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' }, { code: 'MO', name: 'Missouri' }, { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' }, { code: 'NV', name: 'Nevada' }, { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' }, { code: 'NM', name: 'New Mexico' }, { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' }, { code: 'ND', name: 'North Dakota' }, { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' }, { code: 'OR', name: 'Oregon' }, { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' }, { code: 'SC', name: 'South Carolina' }, { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' }, { code: 'TX', name: 'Texas' }, { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' }, { code: 'VA', name: 'Virginia' }, { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' }, { code: 'WI', name: 'Wisconsin' }, { code: 'WY', name: 'Wyoming' },
]

export default function OrdersMap({ orders, selectedState, onStateClick }: OrdersMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<mapboxgl.Map | null>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [entitySearch, setEntitySearch] = useState('')
  const mapboxAccessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || ''

  // Calculate orders per state
  const ordersByState = useMemo(() => {
    const stateCounts = new Map<string, number>()
    orders.forEach(order => {
      const count = stateCounts.get(order.state) || 0
      stateCounts.set(order.state, count + 1)
    })
    return stateCounts
  }, [orders])

  // Calculate progress (total states with orders / total states)
  const progress = useMemo(() => {
    return ordersByState.size / US_STATES.length
  }, [ordersByState])

  useEffect(() => {
    if (!mapContainer.current || map.current || !mapboxAccessToken) return

    mapboxgl.accessToken = mapboxAccessToken

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [-98.5795, 39.8283],
      zoom: 3,
      projection: { name: 'albers' },
      attributionControl: false,
    })

    map.current.on('load', () => {
      setMapLoaded(true)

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

      fetch('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json')
        .then(response => response.json())
        .then(data => {
          if (!map.current) return

          const enhancedData = {
            ...data,
            features: data.features.map((feature: any) => {
              const stateName = feature.properties?.name
              const stateCode = getStateCodeFromName(stateName)
              const orderCount = stateCode ? ordersByState.get(stateCode) || 0 : 0
              const isSelected = selectedState === stateCode || (orderCount > 0 && !selectedState)
              
              return {
                ...feature,
                properties: {
                  ...feature.properties,
                  stateCode: stateCode || '',
                  orderCount,
                  isSelected: isSelected && orderCount > 0,
                }
              }
            })
          }

          map.current.addSource('states', {
            type: 'geojson',
            data: enhancedData
          })

          map.current.addLayer({
            id: 'states-fill',
            type: 'fill',
            source: 'states',
            paint: {
              'fill-color': [
                'case',
                ['get', 'isSelected'],
                '#035F9E',
                ['>', ['get', 'orderCount'], 0],
                '#93c5fd',
                '#d1d5db'
              ],
              'fill-opacity': 0.75,
              'fill-outline-color': '#ffffff'
            }
          })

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

          map.current.on('click', 'states-fill', (e) => {
            if (!e.features || !e.features.length) return
            const stateCode = e.features[0]?.properties?.stateCode
            if (stateCode && onStateClick) {
              onStateClick(stateCode)
            }
          })

          map.current.on('mouseenter', 'states-fill', () => {
            if (map.current) {
              map.current.getCanvas().style.cursor = 'pointer'
            }
          })

          map.current.on('mouseleave', 'states-fill', () => {
            if (map.current) {
              map.current.getCanvas().style.cursor = ''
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
  }, [mapboxAccessToken, onStateClick, selectedState, ordersByState])

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Orders Distribution Map</h3>
        <button className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <select
            value={entitySearch}
            onChange={(e) => setEntitySearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Search Orders</option>
          </select>
        </div>
      </div>

      <div className="relative mb-4">
        <div ref={mapContainer} className="w-full h-64 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700" />
        {!mapLoaded && (
          <div className="absolute inset-0 bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Loading map...</p>
            </div>
          </div>
        )}

        <div className="absolute right-2 top-2 flex flex-col gap-1">
          {['VT', 'NH', 'MA', 'RI', 'CT', 'NJ', 'DE', 'DC', 'MD'].map(code => (
            <button
              key={code}
              onClick={() => onStateClick(code)}
              className={`px-2 py-1 text-xs font-medium rounded ${
                selectedState === code
                  ? 'bg-blue-500 text-white'
                  : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex justify-between items-center mb-1">
          <span className="text-xs text-gray-600 dark:text-gray-400">Progress</span>
          <span className="text-xs text-gray-600 dark:text-gray-400">{Math.round(progress * 100)}%</span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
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
