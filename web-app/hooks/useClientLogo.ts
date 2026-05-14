import { useState, useEffect } from 'react'

/**
 * Hook to get the client's logo from branding (primary logo)
 * Falls back to client.logo for backward compatibility
 */
export function useClientLogo(clientId: string | undefined, fallbackLogo?: string | null) {
  const [logoUrl, setLogoUrl] = useState<string | null>(fallbackLogo || null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!clientId) {
      setLogoUrl(fallbackLogo || null)
      return
    }

    const fetchBrandingLogo = async () => {
      try {
        setLoading(true)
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

  return { logoUrl, loading }
}





