'use client'

import { Analytics } from '@vercel/analytics/react'
import { useEffect, useState } from 'react'

export default function ConditionalAnalytics() {
  const [shouldLoad, setShouldLoad] = useState(false)

  useEffect(() => {
    // Check if we're in Safari
    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent)
    
    if (isSafari) {
      // Skip Analytics in Safari to avoid 404 errors that might interfere with page rendering
      setShouldLoad(false)
      return
    }

    // For non-Safari browsers, load Analytics
    // The 404 error is harmless but we'll let it load anyway
    setShouldLoad(true)
  }, [])

  // Don't render Analytics in Safari
  if (!shouldLoad) {
    return null
  }

  return <Analytics />
}
