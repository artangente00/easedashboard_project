export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET /api/zipcode-lookup?zip=12345 - Lookup ZIP code information
 * Uses Zippopotam.us API (free, no API key required)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const zip = searchParams.get('zip')

    if (!zip) {
      return NextResponse.json(
        { error: 'ZIP code is required' },
        { status: 400 }
      )
    }

    // Clean ZIP code (remove non-numeric characters, take first 5 digits)
    const cleanZip = zip.replace(/\D/g, '').substring(0, 5)

    if (cleanZip.length < 5) {
      return NextResponse.json(
        { error: 'Invalid ZIP code' },
        { status: 400 }
      )
    }

    // Use Zippopotam.us API for basic info (free, no API key)
    const response = await fetch(`https://api.zippopotam.us/us/${cleanZip}`, {
      headers: {
        'Accept': 'application/json',
      },
    })

    if (!response.ok) {
      if (response.status === 404) {
        return NextResponse.json(
          { error: 'ZIP code not found' },
          { status: 404 }
        )
      }
      throw new Error(`ZIP lookup failed: ${response.statusText}`)
    }

    const data = await response.json()

    // Extract information
    const place = data.places?.[0]
    if (!place) {
      return NextResponse.json(
        { error: 'No location data found for this ZIP code' },
        { status: 404 }
      )
    }

    // Zippopotam.us doesn't provide county, so we'll use OpenStreetMap Nominatim API
    // This is free and includes county information in the address components
    let county = ''
    try {
      // Use Nominatim (OpenStreetMap) reverse geocoding to get county
      // First get lat/lon from the place data
      const lat = place.latitude
      const lon = place.longitude
      
      if (lat && lon) {
        // Use reverse geocoding to get detailed address including county
        const nominatimResponse = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1`, {
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'EASE-Application/1.0', // Required by Nominatim
          },
        })
        
        if (nominatimResponse.ok) {
          const nominatimData = await nominatimResponse.json()
          if (nominatimData.address) {
            // County can be in different fields depending on location
            county = nominatimData.address.county || 
                     nominatimData.address.municipality || 
                     nominatimData.address.state_district || 
                     ''
          }
        }
      }
    } catch (nominatimError) {
      console.warn('County lookup failed, user can enter manually:', nominatimError)
      // County will remain empty - user can enter it manually if needed
    }

    return NextResponse.json({
      zip: cleanZip,
      city: place['place name'] || '',
      state: data.state || '',
      stateAbbreviation: place['state abbreviation'] || data.state || '',
      county: county,
      latitude: place.latitude || null,
      longitude: place.longitude || null,
    })
  } catch (error: any) {
    console.error('Error looking up ZIP code:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to lookup ZIP code' },
      { status: 500 }
    )
  }
}

