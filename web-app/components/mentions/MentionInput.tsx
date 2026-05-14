'use client'

import { useCallback, useRef, useState } from 'react'

export interface MentionUser {
  id: string
  name: string
}

interface MentionInputProps {
  value: string
  onChange: (text: string, mentionIds: string[]) => void
  users: MentionUser[]
  placeholder?: string
  rows?: number
  className?: string
  disabled?: boolean
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Scan plain-text content for @FullName tokens and return the user IDs of
 * exact matches. Longer names take precedence so "@Ann Smith" wins over "@Ann".
 */
export function extractMentionIds(content: string, users: MentionUser[]): string[] {
  if (!users.length) return []
  const sorted = [...users].sort((a, b) => b.name.length - a.name.length)
  const ids: string[] = []
  let scan = content
  for (const u of sorted) {
    const token = `@${u.name}`
    const re = new RegExp(`(^|\\s|[,.;!?])${escapeRegex(token)}(?=$|\\s|[,.;!?])`, 'g')
    if (re.test(scan)) {
      ids.push(u.id)
      scan = scan.replace(
        new RegExp(`(^|\\s|[,.;!?])${escapeRegex(token)}`, 'g'),
        (_, pre) => `${pre}${'·'.repeat(token.length)}`,
      )
    }
  }
  return ids
}

/**
 * Render plain-text comment content with @mentions highlighted.
 */
export function MentionText({ content, users }: { content: string; users: MentionUser[] }) {
  if (!users.length || !content) return <>{content}</>
  const sorted = [...users].sort((a, b) => b.name.length - a.name.length)
  const pattern = sorted.map(u => escapeRegex(u.name)).join('|')
  const re = new RegExp(`@(${pattern})(?=$|\\s|[,.;!?])`, 'g')
  const parts: Array<{ text: string; mention: boolean }> = []
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(content)) !== null) {
    if (m.index > last) parts.push({ text: content.slice(last, m.index), mention: false })
    parts.push({ text: m[0], mention: true })
    last = re.lastIndex
  }
  if (last < content.length) parts.push({ text: content.slice(last), mention: false })
  return (
    <>
      {parts.map((p, i) =>
        p.mention ? (
          <span
            key={i}
            style={{
              background: '#DBEAFE',
              color: '#1E40AF',
              padding: '0 4px',
              borderRadius: 4,
              fontWeight: 500,
            }}
          >
            {p.text}
          </span>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  )
}

export default function MentionInput({
  value,
  onChange,
  users,
  placeholder = 'Add a comment…',
  rows = 3,
  className = '',
  disabled = false,
}: MentionInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerQuery, setPickerQuery] = useState('')
  const [pickerStart, setPickerStart] = useState(-1)
  const [highlight, setHighlight] = useState(0)

  const filtered = pickerOpen
    ? users
        .filter(u => u.name.toLowerCase().includes(pickerQuery.toLowerCase()))
        .slice(0, 8)
    : []

  const emitChange = useCallback(
    (next: string) => {
      onChange(next, extractMentionIds(next, users))
    },
    [onChange, users],
  )

  const onTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const next = e.target.value
    const cursor = e.target.selectionStart
    emitChange(next)

    if (pickerOpen && pickerStart >= 0) {
      if (cursor <= pickerStart) {
        setPickerOpen(false)
        setPickerStart(-1)
        return
      }
      const slice = next.slice(pickerStart + 1, cursor)
      if (/[\s\n]/.test(slice)) {
        setPickerOpen(false)
        setPickerStart(-1)
      } else {
        setPickerQuery(slice)
        setHighlight(0)
      }
      return
    }

    const charBefore = cursor > 0 ? next[cursor - 1] : ''
    if (charBefore === '@') {
      const charBeforeAt = cursor > 1 ? next[cursor - 2] : ''
      if (!charBeforeAt || /[\s\n]/.test(charBeforeAt)) {
        setPickerOpen(true)
        setPickerStart(cursor - 1)
        setPickerQuery('')
        setHighlight(0)
      }
    }
  }

  const insertMention = (u: MentionUser) => {
    if (!textareaRef.current) return
    const el = textareaRef.current
    const text = el.value
    const before = text.slice(0, pickerStart)
    const rest = text.slice(pickerStart + 1 + pickerQuery.length)
    const token = `@${u.name} `
    const next = before + token + rest
    emitChange(next)
    setPickerOpen(false)
    setPickerStart(-1)
    setPickerQuery('')
    requestAnimationFrame(() => {
      el.focus()
      const caret = before.length + token.length
      el.setSelectionRange(caret, caret)
    })
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!pickerOpen || filtered.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlight(h => (h + 1) % filtered.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlight(h => (h - 1 + filtered.length) % filtered.length)
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault()
      insertMention(filtered[highlight])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      setPickerOpen(false)
      setPickerStart(-1)
    }
  }

  return (
    <div style={{ position: 'relative' }}>
      <textarea
        ref={textareaRef}
        value={value}
        onChange={onTextChange}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        rows={rows}
        disabled={disabled}
        className={className}
      />
      {pickerOpen && filtered.length > 0 && (
        <div
          role="listbox"
          style={{
            position: 'absolute',
            left: 0,
            top: '100%',
            marginTop: 4,
            background: 'white',
            border: '1px solid #E5E7EB',
            borderRadius: 8,
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            minWidth: 220,
            maxHeight: 240,
            overflowY: 'auto',
            zIndex: 100,
          }}
        >
          {filtered.map((u, i) => (
            <div
              key={u.id}
              role="option"
              aria-selected={i === highlight}
              onMouseDown={e => {
                e.preventDefault()
                insertMention(u)
              }}
              onMouseEnter={() => setHighlight(i)}
              style={{
                padding: '8px 12px',
                background: i === highlight ? '#EFF6FF' : 'white',
                color: '#111827',
                fontSize: 13,
                cursor: 'pointer',
                borderBottom: i < filtered.length - 1 ? '1px solid #F3F4F6' : 'none',
              }}
            >
              <span style={{ fontWeight: 500 }}>{u.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
