'use client'

import { useState, useRef, useCallback, useEffect } from 'react'

const STORAGE_KEY = 'tasks-split-pane-ratio'
const MIN_RATIO = 0.22
const MAX_RATIO = 0.6
const DEFAULT_RATIO = 0.28

export function useResizableDivider() {
  const [ratio, setRatio] = useState<number>(() => {
    if (typeof window === 'undefined') return DEFAULT_RATIO
    const stored = Number(window.localStorage.getItem(STORAGE_KEY))
    if (!stored || Number.isNaN(stored)) return DEFAULT_RATIO
    return Math.max(MIN_RATIO, Math.min(MAX_RATIO, stored))
  })
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(ratio))
    } catch {}
  }, [ratio])

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    const container = containerRef.current
    if (!container) return
    const rect = container.getBoundingClientRect()
    const startX = e.clientX
    let currentRatio = 0
    setRatio((r) => {
      currentRatio = r
      return r
    })

    const onMove = (ev: MouseEvent) => {
      const delta = (ev.clientX - startX) / rect.width
      setRatio(() => {
        const next = Math.max(MIN_RATIO, Math.min(MAX_RATIO, currentRatio + delta))
        return next
      })
    }

    const onUp = () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }, [])

  return { ratio, containerRef, onMouseDown }
}
