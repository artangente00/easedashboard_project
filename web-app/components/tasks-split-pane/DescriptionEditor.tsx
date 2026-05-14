'use client'

import { useEffect, useRef, useState } from 'react'

interface Props {
  taskId: string
  initial: string
  disabled: boolean
  onSave: (value: string) => Promise<boolean | void> | void
}

const DEBOUNCE_MS = 700

/**
 * Notion-style always-on description editor:
 * - rendered as a focusable contenteditable
 * - placeholder via :empty + ::before
 * - saves on blur AND debounced while typing
 * - resets local state when taskId changes (avoids cross-task leak)
 */
export default function DescriptionEditor({ taskId, initial, disabled, onSave }: Props) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [value, setValue] = useState(initial || '')
  const [savingState, setSavingState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Sync incoming `initial` (e.g., on task switch).
  useEffect(() => {
    setValue(initial || '')
    if (ref.current && ref.current.textContent !== initial) {
      ref.current.textContent = initial || ''
    }
    setSavingState('idle')
  }, [taskId, initial])

  const commit = async (next: string) => {
    if (next === (initial || '')) { setSavingState('idle'); return }
    setSavingState('saving')
    try {
      const ok = await onSave(next)
      setSavingState(ok === false ? 'error' : 'saved')
      // Auto-clear "saved" indicator after 1.5s
      setTimeout(() => setSavingState((s) => (s === 'saved' ? 'idle' : s)), 1500)
    } catch {
      setSavingState('error')
    }
  }

  return (
    <div style={{ position: 'relative' }}>
      <div
        ref={ref}
        contentEditable={!disabled}
        suppressContentEditableWarning
        spellCheck={true}
        data-placeholder={disabled ? 'No description' : 'Click to add a description…'}
        onInput={(e) => {
          const v = (e.currentTarget.textContent || '')
          setValue(v)
          if (debounceRef.current) clearTimeout(debounceRef.current)
          debounceRef.current = setTimeout(() => commit(v), DEBOUNCE_MS)
        }}
        onBlur={(e) => {
          if (debounceRef.current) { clearTimeout(debounceRef.current); debounceRef.current = null }
          commit((e.currentTarget.textContent || '').trim())
        }}
        onKeyDown={(e) => {
          // Cmd/Ctrl+Enter saves immediately and blurs
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault()
            ;(e.currentTarget as HTMLElement).blur()
          }
        }}
        style={{
          padding: 12,
          background: '#FFFFFF',
          border: '1px solid #E5E7EB',
          borderRadius: 6,
          fontSize: 13,
          color: '#111827',
          whiteSpace: 'pre-wrap',
          outline: 'none',
          minHeight: 56,
          fontFamily: 'inherit',
          lineHeight: 1.5,
        }}
        onFocus={(e) => { e.currentTarget.style.borderColor = '#93C5FD' }}
        onBlurCapture={(e) => { e.currentTarget.style.borderColor = '#E5E7EB' }}
      />
      <style jsx>{`
        div[contenteditable=true]:empty::before {
          content: attr(data-placeholder);
          color: #9CA3AF;
          pointer-events: none;
        }
        div[contenteditable=false]:empty::before {
          content: attr(data-placeholder);
          color: #9CA3AF;
        }
      `}</style>
      {savingState !== 'idle' && (
        <div style={{
          position: 'absolute',
          right: 8,
          bottom: 6,
          fontSize: 10,
          color: savingState === 'error' ? '#DC2626' : '#9CA3AF',
          pointerEvents: 'none',
        }}>
          {savingState === 'saving' ? 'Saving…' : savingState === 'saved' ? 'Saved' : 'Error'}
        </div>
      )}
    </div>
  )
}
