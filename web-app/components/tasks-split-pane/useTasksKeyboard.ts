'use client'

import { useEffect, useRef } from 'react'

interface Options {
  enabled: boolean
  taskIds: string[]
  selectedTaskId: string | null
  onSelect: (id: string) => void
  onClear: () => void
  onMarkDone: (() => void) | null
  onFocusComment: (() => void) | null
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable) return true
  return false
}

export function useTasksKeyboard(options: Options) {
  // Keep latest values in a ref so the listener (registered once) always reads fresh state.
  const ref = useRef(options)
  ref.current = options

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const o = ref.current
      if (!o.enabled) return
      if (isTypingTarget(e.target)) return
      if (e.metaKey || e.ctrlKey || e.altKey) return

      const idx = o.selectedTaskId ? o.taskIds.indexOf(o.selectedTaskId) : -1

      switch (e.key) {
        case 'j':
        case 'ArrowDown': {
          if (o.taskIds.length === 0) return
          e.preventDefault()
          const next = idx < 0 ? 0 : Math.min(o.taskIds.length - 1, idx + 1)
          o.onSelect(o.taskIds[next])
          break
        }
        case 'k':
        case 'ArrowUp': {
          if (o.taskIds.length === 0) return
          e.preventDefault()
          const prev = idx <= 0 ? 0 : idx - 1
          o.onSelect(o.taskIds[prev])
          break
        }
        case 'e': {
          if (!o.onMarkDone || !o.selectedTaskId) return
          e.preventDefault()
          o.onMarkDone()
          break
        }
        case 'c': {
          if (!o.onFocusComment || !o.selectedTaskId) return
          e.preventDefault()
          o.onFocusComment()
          break
        }
        case 'Escape': {
          if (!o.selectedTaskId) return
          e.preventDefault()
          o.onClear()
          break
        }
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
