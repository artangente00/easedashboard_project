'use client'

import { useEffect, useRef, useState, useLayoutEffect } from 'react'

interface Props {
  anchor: { current: HTMLElement | null }
  open: boolean
  onClose: () => void
  children: React.ReactNode
  width?: number
  align?: 'start' | 'end'
}

export default function InlineEditPopover({ anchor, open, onClose, children, width = 240, align = 'start' }: Props) {
  const popRef = useRef<HTMLDivElement | null>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)

  useLayoutEffect(() => {
    if (!open) return
    const a = anchor.current
    if (!a) return
    const rect = a.getBoundingClientRect()
    const left = align === 'start' ? rect.left : rect.right - width
    setPos({ top: rect.bottom + 4, left: Math.max(8, Math.min(window.innerWidth - width - 8, left)) })
  }, [open, anchor, width, align])

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node
      if (popRef.current?.contains(t)) return
      if (anchor.current?.contains(t)) return
      onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose() }
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, anchor, onClose])

  if (!open || !pos) return null

  return (
    <div
      ref={popRef}
      style={{
        position: 'fixed',
        top: pos.top,
        left: pos.left,
        width,
        zIndex: 1000,
        background: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: 6,
        boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
        padding: 6,
      }}
    >
      {children}
    </div>
  )
}
