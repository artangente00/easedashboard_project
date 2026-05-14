'use client'

import { useState, useEffect } from 'react'
import { Building2 } from 'lucide-react'

interface ClientLogoProps {
  clientId: string
  fallbackLogo?: string | null
  className?: string
  alt?: string
  showPlaceholder?: boolean
}

/**
 * Component that displays client logo from branding (primary logo)
 * Falls back to client.logo for backward compatibility
 */
export default function ClientLogo({ 
  clientId, 
  fallbackLogo, 
  className = 'w-full h-full object-contain p-1.5',
  alt = 'Client logo',
  showPlaceholder = true
}: ClientLogoProps) {
  const [logoUrl, setLogoUrl] = useState<string | null>(fallbackLogo || null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!clientId) {
      setLogoUrl(fallbackLogo || null)
      setLoading(false)
      return
    }

    const fetchBrandingLogo = async () => {
      try {
        const response = await fetch(`/api/clients/${clientId}/branding`)
        if (response.ok) {
          const data = await response.json()
          // Use branding primary logo, fallback to client.logo
          setLogoUrl(data.primaryLogoUrl || fallbackLogo || null)
        } else {
          setLogoUrl(fallbackLogo || null)
        }
      } catch (error) {
        console.error('Error fetching branding logo:', error)
        setLogoUrl(fallbackLogo || null)
      } finally {
        setLoading(false)
      }
    }

    fetchBrandingLogo()
  }, [clientId, fallbackLogo])

  if (loading) {
    return showPlaceholder ? <Building2 className="w-6 h-6 text-gray-400 animate-pulse" /> : null
  }

  if (logoUrl) {
    return <img src={logoUrl} alt={alt} className={className} />
  }

  return showPlaceholder ? <Building2 className="w-6 h-6 text-gray-400" /> : null
}





