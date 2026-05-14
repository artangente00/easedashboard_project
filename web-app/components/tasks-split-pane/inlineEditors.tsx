'use client'

import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import InlineEditPopover from './InlineEditPopover'

// ─── ChipButton — the visible trigger for inline edits ────────────────────
interface ChipButtonProps {
  onClick: (e: React.MouseEvent) => void
  children: React.ReactNode
  bg?: string
  fg?: string
  outlined?: boolean
  ariaLabel?: string
  disabled?: boolean
  innerRef?: React.RefObject<HTMLButtonElement>
}

export const ChipButton = ({ onClick, children, bg = '#F3F4F6', fg = '#1F2937', outlined, ariaLabel, disabled, innerRef }: ChipButtonProps) => (
  <button
    ref={innerRef}
    onClick={onClick}
    aria-label={ariaLabel}
    disabled={disabled}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      padding: '4px 10px',
      borderRadius: 9999,
      border: outlined ? '1px dashed #D1D5DB' : '1px solid transparent',
      background: outlined ? 'transparent' : bg,
      color: outlined ? '#6B7280' : fg,
      fontSize: 12,
      fontWeight: 500,
      cursor: disabled ? 'default' : 'pointer',
      whiteSpace: 'nowrap',
      opacity: disabled ? 0.5 : 1,
    }}
    onMouseEnter={(e) => { if (!disabled) e.currentTarget.style.outline = '1px solid #93C5FD' }}
    onMouseLeave={(e) => { e.currentTarget.style.outline = 'none' }}
  >
    {children}
  </button>
)

// ─── SelectPopover — list of options ──────────────────────────────────────
interface SelectOption { value: string; label: string; bg?: string; fg?: string }

interface SelectPopoverProps {
  anchor: React.RefObject<HTMLElement>
  open: boolean
  onClose: () => void
  options: SelectOption[]
  current: string | null | undefined
  onPick: (value: string) => void
  width?: number
}

export function SelectPopover({ anchor, open, onClose, options, current, onPick, width = 220 }: SelectPopoverProps) {
  return (
    <InlineEditPopover anchor={anchor} open={open} onClose={onClose} width={width}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxHeight: 320, overflowY: 'auto' }}>
        {options.map((o) => {
          const selected = o.value === current
          return (
            <button
              key={o.value}
              onClick={() => { onPick(o.value); onClose() }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                padding: '7px 10px',
                border: 'none',
                background: selected ? '#EFF6FF' : 'transparent',
                color: '#111827',
                fontSize: 13,
                cursor: 'pointer',
                textAlign: 'left',
                borderRadius: 4,
              }}
              onMouseEnter={(e) => { if (!selected) e.currentTarget.style.background = '#FAFBFC' }}
              onMouseLeave={(e) => { if (!selected) e.currentTarget.style.background = 'transparent' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {o.bg && <span style={{ width: 8, height: 8, borderRadius: 9999, background: o.bg }} />}
                {o.label}
              </span>
              {selected && <Check size={14} color="#035F9E" />}
            </button>
          )
        })}
      </div>
    </InlineEditPopover>
  )
}

// ─── DatePopover ──────────────────────────────────────────────────────────
interface DatePopoverProps {
  anchor: React.RefObject<HTMLElement>
  open: boolean
  onClose: () => void
  value: string | null
  onChange: (value: string | null) => void
}

export function DatePopover({ anchor, open, onClose, value, onChange }: DatePopoverProps) {
  const initial = value ? value.slice(0, 10) : ''
  const [v, setV] = useState(initial)
  useEffect(() => { setV(initial) }, [initial])

  return (
    <InlineEditPopover anchor={anchor} open={open} onClose={onClose} width={220}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <input
          type="date"
          value={v}
          autoFocus
          onChange={(e) => setV(e.target.value)}
          style={{
            width: '100%',
            padding: '6px 8px',
            border: '1px solid #E5E7EB',
            borderRadius: 4,
            fontSize: 13,
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
        <div style={{ display: 'flex', gap: 6, justifyContent: 'space-between' }}>
          <button
            onClick={() => { onChange(null); onClose() }}
            style={{ padding: '4px 10px', fontSize: 12, color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            Clear
          </button>
          <button
            onClick={() => { onChange(v || null); onClose() }}
            style={{ padding: '4px 10px', fontSize: 12, color: 'white', background: '#035F9E', border: 'none', borderRadius: 4, cursor: 'pointer' }}
          >
            Save
          </button>
        </div>
      </div>
    </InlineEditPopover>
  )
}

// ─── TextPopover (single-line text) ───────────────────────────────────────
interface TextPopoverProps {
  anchor: React.RefObject<HTMLElement>
  open: boolean
  onClose: () => void
  value: string | null
  placeholder?: string
  onChange: (value: string | null) => void
  width?: number
}

export function TextPopover({ anchor, open, onClose, value, placeholder, onChange, width = 280 }: TextPopoverProps) {
  const [v, setV] = useState(value || '')
  useEffect(() => { setV(value || '') }, [value])
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  return (
    <InlineEditPopover anchor={anchor} open={open} onClose={onClose} width={width}>
      <input
        ref={inputRef}
        type="text"
        value={v}
        placeholder={placeholder}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); onChange(v.trim() || null); onClose() }
          if (e.key === 'Escape') { e.preventDefault(); onClose() }
        }}
        onBlur={() => { onChange(v.trim() || null); onClose() }}
        style={{
          width: '100%',
          padding: '6px 8px',
          border: '1px solid #E5E7EB',
          borderRadius: 4,
          fontSize: 13,
          outline: 'none',
          boxSizing: 'border-box',
        }}
      />
    </InlineEditPopover>
  )
}

// ─── TextareaPopover (multiline) ──────────────────────────────────────────
interface TextareaPopoverProps {
  anchor: React.RefObject<HTMLElement>
  open: boolean
  onClose: () => void
  value: string | null
  placeholder?: string
  onChange: (value: string | null) => void
}

export function TextareaPopover({ anchor, open, onClose, value, placeholder, onChange }: TextareaPopoverProps) {
  const [v, setV] = useState(value || '')
  useEffect(() => { setV(value || '') }, [value])
  const taRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    if (open) requestAnimationFrame(() => taRef.current?.focus())
  }, [open])

  return (
    <InlineEditPopover anchor={anchor} open={open} onClose={onClose} width={360}>
      <textarea
        ref={taRef}
        rows={4}
        value={v}
        placeholder={placeholder}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); onChange(v.trim() || null); onClose() }
          if (e.key === 'Escape') { e.preventDefault(); onClose() }
        }}
        style={{
          width: '100%',
          padding: '8px 10px',
          border: '1px solid #E5E7EB',
          borderRadius: 4,
          fontSize: 13,
          outline: 'none',
          boxSizing: 'border-box',
          resize: 'vertical',
          minHeight: 80,
          fontFamily: 'inherit',
        }}
      />
      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', marginTop: 6 }}>
        <button
          onClick={onClose}
          style={{ padding: '4px 10px', fontSize: 12, color: '#6B7280', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          Cancel
        </button>
        <button
          onClick={() => { onChange(v.trim() || null); onClose() }}
          style={{ padding: '4px 10px', fontSize: 12, color: 'white', background: '#035F9E', border: 'none', borderRadius: 4, cursor: 'pointer' }}
        >
          Save
        </button>
      </div>
    </InlineEditPopover>
  )
}

// ─── TagsPopover (comma-separated list) ───────────────────────────────────
interface TagsPopoverProps {
  anchor: React.RefObject<HTMLElement>
  open: boolean
  onClose: () => void
  value: string[] | null
  onChange: (value: string[]) => void
}

export function TagsPopover({ anchor, open, onClose, value, onChange }: TagsPopoverProps) {
  const initial = (value || []).join(', ')
  const [v, setV] = useState(initial)
  useEffect(() => { setV(initial) }, [initial])

  const commit = () => {
    const tags = v.split(',').map((t) => t.trim()).filter(Boolean)
    onChange(tags)
    onClose()
  }

  return (
    <InlineEditPopover anchor={anchor} open={open} onClose={onClose} width={300}>
      <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 4 }}>
        Comma-separated tags
      </div>
      <input
        type="text"
        autoFocus
        value={v}
        placeholder="urgent, q1, audit"
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); commit() }
          if (e.key === 'Escape') { e.preventDefault(); onClose() }
        }}
        onBlur={commit}
        style={{
          width: '100%',
          padding: '6px 8px',
          border: '1px solid #E5E7EB',
          borderRadius: 4,
          fontSize: 13,
          outline: 'none',
          boxSizing: 'border-box',
        }}
      />
    </InlineEditPopover>
  )
}

// ─── BooleanPopover (Yes/No) ──────────────────────────────────────────────
export function BooleanPopover({ anchor, open, onClose, value, onChange }: {
  anchor: React.RefObject<HTMLElement>
  open: boolean
  onClose: () => void
  value: boolean | null | undefined
  onChange: (value: boolean) => void
}) {
  return (
    <InlineEditPopover anchor={anchor} open={open} onClose={onClose} width={140}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {[
          { value: true, label: 'Yes' },
          { value: false, label: 'No' },
        ].map((o) => (
          <button
            key={String(o.value)}
            onClick={() => { onChange(o.value); onClose() }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '7px 10px',
              border: 'none',
              background: value === o.value ? '#EFF6FF' : 'transparent',
              color: '#111827',
              fontSize: 13,
              cursor: 'pointer',
              textAlign: 'left',
              borderRadius: 4,
            }}
          >
            {o.label}
            {value === o.value && <Check size={14} color="#035F9E" />}
          </button>
        ))}
      </div>
    </InlineEditPopover>
  )
}
