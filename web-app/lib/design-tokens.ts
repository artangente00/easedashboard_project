/**
 * EASE Design Tokens — Single source of truth for the UI style guide v3.0
 * All colors, sizes, and styles must reference these constants.
 */

// Brand Colors
export const BRAND = {
  primary: '#035F9E',
  navy: '#1B3A5C',
  accent: '#A3CF58',
  accentLight: '#E8F5D4',
  blueMid: '#2E75B6',
  blueLight: '#EFF6FF',
} as const

// Neutral Palette
export const GRAY = {
  900: '#0F172A',
  800: '#1F2937',
  700: '#374151',
  600: '#4B5563',
  500: '#6B7280',
  400: '#9CA3AF',
  300: '#D1D5DB',
  200: '#E5E7EB',
  100: '#F3F4F6',
  50: '#F9FAFB',
  white: '#FFFFFF',
} as const

// Semantic / Status Colors
export const STATUS = {
  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#FBBF24',
  warningOrange: '#F97316',
  danger: '#DC3545',
  dangerLight: '#FEE2E2',
  info: '#3B82F6',
  infoLight: '#DBEAFE',
} as const

// Priority badge styles (text-only, no backgrounds)
export const PRIORITY_STYLES: Record<string, { color: string; fontWeight: number }> = {
  URGENT:   { color: STATUS.danger, fontWeight: 600 },
  CRITICAL: { color: STATUS.danger, fontWeight: 600 },
  HIGH:     { color: STATUS.warningOrange, fontWeight: 600 },
  MEDIUM:   { color: GRAY[600], fontWeight: 500 },
  LOW:      { color: GRAY[400], fontWeight: 500 },
}

// Status dot colors
export const STATUS_DOT: Record<string, string> = {
  active: STATUS.success,
  in_progress: STATUS.info,
  pending: GRAY[400],
  expiring: STATUS.warning,
  expired: STATUS.danger,
}

// Table header style
export const TABLE_HEADER = {
  fontSize: 12,
  fontWeight: 600,
  color: GRAY[500],
  textTransform: 'uppercase' as const,
  letterSpacing: '0.05em',
}

// Stat card label style
export const STAT_LABEL = {
  fontSize: 12,
  fontWeight: 600,
  color: GRAY[500],
  textTransform: 'uppercase' as const,
  letterSpacing: '0.05em',
}

// Stat card number style
export const STAT_NUMBER = {
  fontSize: 36,
  fontWeight: 700,
  color: GRAY[900],
}
