'use client'

import { useState, useCallback } from 'react'
import { RotateCcw } from 'lucide-react'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface RecurrenceConfig {
  isRecurring: boolean
  pattern: 'DAILY' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'ANNUALLY' | 'CUSTOM'
  interval: number
  daysOfWeek?: string[]  // e.g. ['MON', 'WED', 'FRI']
  dayOfMonth?: number
  endType: 'never' | 'on_date' | 'after_occurrences'
  endDate?: string
  endAfterOccurrences?: number
}

export interface RecurrencePickerProps {
  value: RecurrenceConfig | null
  onChange: (config: RecurrenceConfig | null) => void
}

// ── Constants ─────────────────────────────────────────────────────────────────

const DAYS_OF_WEEK = [
  { key: 'SUN', label: 'Su' },
  { key: 'MON', label: 'M' },
  { key: 'TUE', label: 'Tu' },
  { key: 'WED', label: 'W' },
  { key: 'THU', label: 'Th' },
  { key: 'FRI', label: 'F' },
  { key: 'SAT', label: 'Sa' },
]

const PATTERN_OPTIONS = [
  { value: 'DAILY',     label: 'Daily' },
  { value: 'WEEKLY',    label: 'Weekly' },
  { value: 'BIWEEKLY',  label: 'Every 2 weeks' },
  { value: 'MONTHLY',   label: 'Monthly' },
  { value: 'QUARTERLY', label: 'Quarterly' },
  { value: 'ANNUALLY',  label: 'Annually' },
  { value: 'CUSTOM',    label: 'Custom' },
]

const DEFAULT_CONFIG: RecurrenceConfig = {
  isRecurring: true,
  pattern: 'WEEKLY',
  interval: 1,
  daysOfWeek: [],
  endType: 'never',
}

// ── Design tokens (EASE-style) ────────────────────────────────────────────────

const token = {
  bg: 'var(--color-surface, #ffffff)',
  border: 'var(--color-border, #e5e7eb)',
  text: 'var(--color-text, #1e293b)',
  textMuted: 'var(--color-text-muted, #64748b)',
  accent: 'var(--color-accent, #6366f1)',
  accentText: '#ffffff',
  inputBg: 'var(--color-input-bg, #f8fafc)',
  radius: '8px',
  radiusSm: '6px',
}

// ── Summary builder ───────────────────────────────────────────────────────────

function buildSummary(cfg: RecurrenceConfig): string {
  if (!cfg.isRecurring) return ''

  let repeatStr = ''
  switch (cfg.pattern) {
    case 'DAILY':
      repeatStr = cfg.interval > 1 ? `Every ${cfg.interval} days` : 'Daily'
      break
    case 'WEEKLY': {
      const dayLabels =
        cfg.daysOfWeek && cfg.daysOfWeek.length > 0
          ? cfg.daysOfWeek.map(d => d[0] + d.slice(1).toLowerCase().slice(0, 2)).join(', ')
          : ''
      repeatStr = dayLabels ? `Weekly on ${dayLabels}` : 'Weekly'
      break
    }
    case 'BIWEEKLY':
      repeatStr = 'Every 2 weeks'
      break
    case 'MONTHLY':
      repeatStr = 'Monthly'
      break
    case 'QUARTERLY':
      repeatStr = 'Quarterly'
      break
    case 'ANNUALLY':
      repeatStr = 'Annually'
      break
    case 'CUSTOM':
      repeatStr = `Every ${cfg.interval} ${cfg.interval === 1 ? 'day' : 'days'}`
      break
    default:
      repeatStr = cfg.pattern
  }

  let endStr = ''
  switch (cfg.endType) {
    case 'never':
      endStr = 'Ends never'
      break
    case 'on_date':
      endStr = cfg.endDate ? `Ends ${cfg.endDate}` : 'Ends on date'
      break
    case 'after_occurrences':
      endStr = cfg.endAfterOccurrences
        ? `Ends after ${cfg.endAfterOccurrences} occurrence${cfg.endAfterOccurrences !== 1 ? 's' : ''}`
        : 'Ends after N occurrences'
      break
  }

  return `${repeatStr} · ${endStr}`
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function RecurrencePicker({ value, onChange }: RecurrencePickerProps) {
  const [cfg, setCfg] = useState<RecurrenceConfig>(value ?? DEFAULT_CONFIG)
  const [customUnit, setCustomUnit] = useState<'days' | 'weeks' | 'months'>('weeks')

  const isOn = value?.isRecurring ?? false

  const update = useCallback(
    (patch: Partial<RecurrenceConfig>) => {
      const next = { ...cfg, ...patch }
      setCfg(next)
      onChange(next)
    },
    [cfg, onChange]
  )

  const handleToggle = () => {
    if (isOn) {
      // Turn off
      onChange(null)
      setCfg(DEFAULT_CONFIG)
    } else {
      // Turn on with defaults
      const next = { ...DEFAULT_CONFIG }
      setCfg(next)
      onChange(next)
    }
  }

  const toggleDay = (day: string) => {
    const current = cfg.daysOfWeek ?? []
    const next = current.includes(day) ? current.filter(d => d !== day) : [...current, day]
    update({ daysOfWeek: next })
  }

  const summary = isOn ? buildSummary(cfg) : ''

  // ── Styles ──────────────────────────────────────────────────────────────────

  const containerStyle: React.CSSProperties = {
    borderRadius: token.radius,
    border: `1px solid ${token.border}`,
    padding: '12px 14px',
    background: token.bg,
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  }

  const rowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
  }

  const labelStyle: React.CSSProperties = {
    fontSize: '13px',
    fontWeight: 500,
    color: token.text,
    minWidth: '56px',
  }

  const selectStyle: React.CSSProperties = {
    fontSize: '13px',
    padding: '5px 8px',
    borderRadius: token.radiusSm,
    border: `1px solid ${token.border}`,
    background: token.inputBg,
    color: token.text,
    cursor: 'pointer',
    outline: 'none',
  }

  const inputStyle: React.CSSProperties = {
    fontSize: '13px',
    padding: '5px 8px',
    borderRadius: token.radiusSm,
    border: `1px solid ${token.border}`,
    background: token.inputBg,
    color: token.text,
    width: '60px',
    outline: 'none',
  }

  const summaryStyle: React.CSSProperties = {
    fontSize: '12px',
    color: token.textMuted,
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    paddingTop: '4px',
    borderTop: `1px solid ${token.border}`,
    marginTop: '2px',
  }

  const toggleTrackStyle = (on: boolean): React.CSSProperties => ({
    display: 'inline-flex',
    alignItems: 'center',
    width: '36px',
    height: '20px',
    borderRadius: '10px',
    background: on ? token.accent : token.border,
    cursor: 'pointer',
    transition: 'background 0.2s',
    position: 'relative',
    flexShrink: 0,
  })

  const toggleThumbStyle = (on: boolean): React.CSSProperties => ({
    position: 'absolute',
    left: on ? '18px' : '2px',
    width: '16px',
    height: '16px',
    borderRadius: '50%',
    background: '#ffffff',
    boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
    transition: 'left 0.2s',
  })

  const dayBtnStyle = (active: boolean): React.CSSProperties => ({
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    border: `1px solid ${active ? token.accent : token.border}`,
    background: active ? token.accent : token.inputBg,
    color: active ? token.accentText : token.text,
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s',
    flexShrink: 0,
  })

  const radioLabelStyle: React.CSSProperties = {
    fontSize: '13px',
    color: token.text,
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer',
  }

  return (
    <div style={containerStyle}>
      {/* Toggle row */}
      <div style={rowStyle}>
        <button
          type="button"
          role="switch"
          aria-checked={isOn}
          onClick={handleToggle}
          style={toggleTrackStyle(isOn)}
        >
          <span style={toggleThumbStyle(isOn)} />
        </button>
        <span style={{ fontSize: '13px', fontWeight: 500, color: token.text, cursor: 'pointer' }}
          onClick={handleToggle}>
          Recurring task
        </span>
      </div>

      {/* Expanded options */}
      {isOn && (
        <>
          {/* Repeat pattern */}
          <div style={rowStyle}>
            <span style={labelStyle}>Repeat</span>
            <select
              style={selectStyle}
              value={cfg.pattern}
              onChange={e => update({ pattern: e.target.value as RecurrenceConfig['pattern'] })}
            >
              {PATTERN_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          {/* Weekly day picker */}
          {cfg.pattern === 'WEEKLY' && (
            <div style={rowStyle}>
              <span style={labelStyle}>On</span>
              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                {DAYS_OF_WEEK.map(d => (
                  <button
                    key={d.key}
                    type="button"
                    style={dayBtnStyle((cfg.daysOfWeek ?? []).includes(d.key))}
                    onClick={() => toggleDay(d.key)}
                    title={d.key}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Custom interval */}
          {cfg.pattern === 'CUSTOM' && (
            <div style={rowStyle}>
              <span style={labelStyle}>Every</span>
              <input
                type="number"
                min={1}
                style={inputStyle}
                value={cfg.interval}
                onChange={e => update({ interval: parseInt(e.target.value, 10) || 1 })}
              />
              <select
                style={selectStyle}
                value={customUnit}
                onChange={e => {
                  const u = e.target.value as typeof customUnit
                  setCustomUnit(u)
                  // Keep interval, pattern drives unit via summary
                }}
              >
                <option value="days">day(s)</option>
                <option value="weeks">week(s)</option>
                <option value="months">month(s)</option>
              </select>
            </div>
          )}

          {/* End type */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={labelStyle}>Ends</span>

            {/* Never */}
            <label style={radioLabelStyle}>
              <input
                type="radio"
                name="recurrence-end"
                checked={cfg.endType === 'never'}
                onChange={() => update({ endType: 'never', endDate: undefined, endAfterOccurrences: undefined })}
              />
              Never
            </label>

            {/* On date */}
            <label style={radioLabelStyle}>
              <input
                type="radio"
                name="recurrence-end"
                checked={cfg.endType === 'on_date'}
                onChange={() => update({ endType: 'on_date' })}
              />
              On
              {cfg.endType === 'on_date' && (
                <input
                  type="date"
                  style={{ ...inputStyle, width: 'auto', marginLeft: '4px' }}
                  value={cfg.endDate ?? ''}
                  onChange={e => update({ endDate: e.target.value })}
                />
              )}
            </label>

            {/* After N occurrences */}
            <label style={radioLabelStyle}>
              <input
                type="radio"
                name="recurrence-end"
                checked={cfg.endType === 'after_occurrences'}
                onChange={() => update({ endType: 'after_occurrences' })}
              />
              After
              {cfg.endType === 'after_occurrences' && (
                <>
                  <input
                    type="number"
                    min={1}
                    style={{ ...inputStyle, marginLeft: '4px' }}
                    value={cfg.endAfterOccurrences ?? 1}
                    onChange={e => update({ endAfterOccurrences: parseInt(e.target.value, 10) || 1 })}
                  />
                  <span style={{ fontSize: '13px', color: token.text }}>occurrence(s)</span>
                </>
              )}
            </label>
          </div>

          {/* Summary */}
          {summary && (
            <div style={summaryStyle}>
              <RotateCcw size={12} style={{ color: token.accent, flexShrink: 0 }} />
              <span>{summary}</span>
            </div>
          )}
        </>
      )}
    </div>
  )
}
