/**
 * License import utilities for Excel parsing, validation, and normalization
 */

import ExcelJS from 'exceljs'
import { LICENSE_TYPES } from './licenseTypes'
import { findBestMatch, findTopMatches, FuzzyMatchResult } from './fuzzyMatch'

// US States for normalization
const US_STATES = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'DC', name: 'District of Columbia' },
  { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' },
  { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' },
]

export type FileFormat = 'NMLS' | 'MANUAL' | 'UNKNOWN'

export interface ParsedLicenseRow {
  state: string
  licenseNameType: string
  licenseNumber: string
  status: 'Active' | 'Pending' | 'Expired' | 'Inactive'
  effective?: string
  expires?: string
  easeRA: boolean
  renewalStatus?: 'Approved' | 'Submitted' | 'Not Submitted' | null
  // Raw data for reference
  raw: Record<string, any>
  rowNumber: number
}

export interface ValidationError {
  rowNumber: number
  field?: string
  message: string
  severity: 'error' | 'warning'
}

export interface ValidationResult {
  isValid: boolean
  errors: ValidationError[]
  warnings: ValidationError[]
  normalizedData: ParsedLicenseRow[]
}

export interface StateChanges {
  added: string[]
  removed: string[]
  preserved: string[]
}

/**
 * Detect file format based on column headers
 */
export function detectFileFormat(headers: string[]): FileFormat {
  const normalizedHeaders = headers.map(h => h.trim().toLowerCase())
  
  // NMLS format indicators
  const nmlsIndicators = [
    'company id',
    'license name',
    'license status',
    'license number',
    'original license date',
    'renewed through year',
    'branch id'
  ]
  
  const nmlsMatchCount = nmlsIndicators.filter(indicator => 
    normalizedHeaders.some(h => h.includes(indicator))
  ).length
  
  // If 5+ NMLS indicators are present, it's likely NMLS format
  if (nmlsMatchCount >= 5) {
    return 'NMLS'
  }
  
  // Manual format indicators
  const manualIndicators = [
    'license name/type',
    'license #',
    'state',
    'status'
  ]
  
  const manualMatchCount = manualIndicators.filter(indicator =>
    normalizedHeaders.some(h => h.toLowerCase().includes(indicator))
  ).length
  
  if (manualMatchCount >= 3) {
    return 'MANUAL'
  }
  
  return 'UNKNOWN'
}

/**
 * Normalize state code or name to 2-letter code
 */
export function normalizeState(stateInput: string): string | null {
  if (!stateInput) return null
  
  const trimmed = stateInput.trim()
  
  // Check if already a 2-letter code
  const stateByCode = US_STATES.find(s => s.code.toUpperCase() === trimmed.toUpperCase())
  if (stateByCode) return stateByCode.code
  
  // Check if it's a state name
  const stateByName = US_STATES.find(s => 
    s.name.toUpperCase() === trimmed.toUpperCase() ||
    s.name.toUpperCase().includes(trimmed.toUpperCase()) ||
    trimmed.toUpperCase().includes(s.name.toUpperCase())
  )
  if (stateByName) return stateByName.code
  
  return null
}

/**
 * Extract state code from license name (e.g., "AK Mortgage..." -> "AK")
 */
export function extractStateFromLicenseName(licenseName: string): string | null {
  if (!licenseName) return null
  
  // Try to match 2-letter state codes at the start
  const upperName = licenseName.toUpperCase().trim()
  
  for (const state of US_STATES) {
    if (upperName.startsWith(state.code + ' ') || 
        upperName.startsWith(state.name.toUpperCase() + ' ')) {
      return state.code
    }
  }
  
  return null
}

/**
 * Normalize license name for better matching (handle common NMLS variations)
 */
function normalizeLicenseNameForMatching(name: string): string {
  let normalized = name.trim()
  
  // Handle CA-DOC → DFPI
  normalized = normalized.replace(/CA-DOC/gi, 'DFPI')
  normalized = normalized.replace(/California.*DOC/gi, 'California DFPI')
  
  // Handle state code prefixes (e.g., "AK Mortgage..." → "Alaska Mortgage...")
  for (const state of US_STATES) {
    const codePattern = new RegExp(`^${state.code}[\\s-]`, 'i')
    if (codePattern.test(normalized)) {
      normalized = normalized.replace(codePattern, `${state.name} `)
    }
  }
  
  return normalized
}

/**
 * Match license type with fuzzy matching
 */
export function matchLicenseType(
  input: string,
  stateCode?: string
): { matched: string; confidence: number; suggestions?: string[] } | null {
  if (!input) return null
  
  const allLabels = LICENSE_TYPES.map(lt => lt.label)
  
  // Normalize input for better matching
  const normalizedInput = normalizeLicenseNameForMatching(input)
  
  // First try exact match (case-insensitive)
  const exactMatch = LICENSE_TYPES.find(lt => 
    lt.label.toLowerCase() === input.toLowerCase() ||
    lt.label.toLowerCase() === normalizedInput.toLowerCase()
  )
  if (exactMatch) {
    return { matched: exactMatch.label, confidence: 1.0 }
  }
  
  // If state code provided, filter by state-specific licenses
  let candidateLabels = allLabels
  if (stateCode) {
    const stateName = US_STATES.find(s => s.code === stateCode)?.name
    if (stateName) {
      // Filter to licenses that mention this state
      candidateLabels = allLabels.filter(label => 
        label.toLowerCase().includes(stateCode.toLowerCase()) ||
        label.toLowerCase().includes(stateName.toLowerCase())
      )
    }
  }
  
  // Try fuzzy match with normalized input
  const searchTerm = candidateLabels.length > 0 && candidateLabels.length < allLabels.length 
    ? normalizedInput 
    : normalizedInput
  const fuzzyMatch = findBestMatch(
    searchTerm, 
    candidateLabels.length > 0 ? candidateLabels : allLabels, 
    0.5
  )
  
  if (fuzzyMatch && fuzzyMatch.confidence >= 0.8) {
    // High confidence - auto-match
    return { 
      matched: fuzzyMatch.match, 
      confidence: fuzzyMatch.confidence 
    }
  }
  
  if (fuzzyMatch) {
    // Lower confidence - provide suggestions
    const topSuggestions = findTopMatches(searchTerm, allLabels, 3)
    return {
      matched: fuzzyMatch.match,
      confidence: fuzzyMatch.confidence,
      suggestions: topSuggestions.map(s => s.match)
    }
  }
  
  // No match found - provide top suggestions
  const topSuggestions = findTopMatches(searchTerm, allLabels, 3)
  return {
    matched: input, // Return original
    confidence: 0,
    suggestions: topSuggestions.map(s => s.match)
  }
}

/**
 * Normalize NMLS status to simple status
 */
export function normalizeNMLSStatus(nmlsStatus: string, renewedThroughYear?: number): 'Active' | 'Pending' | 'Expired' | 'Inactive' {
  const status = nmlsStatus.trim()
  const currentYear = new Date().getFullYear()
  
  // Check if expired based on renewal year
  if (renewedThroughYear && renewedThroughYear < currentYear) {
    return 'Expired'
  }
  
  // Active statuses
  if (status.includes('Approved') && !status.includes('Deficient')) {
    if (status.includes('Deficient') || status.includes('Conditional')) {
      return 'Active' // Approved with conditions is still Active
    }
    return 'Active'
  }
  
  // Pending statuses
  if (status.includes('Pending')) {
    return 'Pending'
  }
  
  // Inactive statuses
  if (status.includes('Terminated') || 
      status.includes('Withdrawn') ||
      status.includes('Cancelled') ||
      status.includes('Surrendered')) {
    return 'Inactive'
  }
  
  // Default to Active for approved variants
  if (status.toLowerCase().includes('approved')) {
    return 'Active'
  }
  
  // Default to Pending if unclear
  return 'Pending'
}

/**
 * Normalize date from various formats
 */
export function normalizeDate(dateValue: any): string | null {
  if (!dateValue) return null
  
  // If it's already a string in YYYY-MM-DD format
  if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
    return dateValue
  }
  
  // Handle Excel serial dates (numbers)
  if (typeof dateValue === 'number') {
    try {
      // Excel epoch is January 1, 1900
      const excelEpoch = new Date(1900, 0, 1)
      const excelDate = new Date(excelEpoch.getTime() + (dateValue - 2) * 24 * 60 * 60 * 1000)
      return excelDate.toISOString().split('T')[0] ?? null
    } catch (e) {
      return null
    }
  }

  // Handle date strings
  if (typeof dateValue === 'string') {
    const trimmed = dateValue.trim()

    // Try parsing various formats
    const formats = [
      /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/, // MM/DD/YYYY or MM/DD/YY
      /^(\d{4})-(\d{2})-(\d{2})$/,          // YYYY-MM-DD
      /^(\d{2})-(\d{2})-(\d{4})$/,          // DD-MM-YYYY
    ]

    for (const format of formats) {
      const match = trimmed.match(format)
      if (match) {
        let year: number
        let month: number
        let day: number

        if (format === formats[0]) {
          // MM/DD/YYYY or MM/DD/YY
          month = parseInt(match[1] ?? '', 10)
          day = parseInt(match[2] ?? '', 10)
          year = parseInt(match[3] ?? '', 10)
          if (year < 100) {
            year += 2000 // Assume 20xx for 2-digit years
          }
        } else if (format === formats[1]) {
          // YYYY-MM-DD
          year = parseInt(match[1] ?? '', 10)
          month = parseInt(match[2] ?? '', 10)
          day = parseInt(match[3] ?? '', 10)
        } else {
          // DD-MM-YYYY
          day = parseInt(match[1] ?? '', 10)
          month = parseInt(match[2] ?? '', 10)
          year = parseInt(match[3] ?? '', 10)
        }

        // Validate date
        if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 1900 && year <= 2100) {
          try {
            const date = new Date(year, month - 1, day)
            if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) {
              return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
            }
          } catch (e) {
            // Invalid date, continue to next format
          }
        }
      }
    }

    // Try parsing as standard date string
    try {
      const date = new Date(trimmed)
      if (!isNaN(date.getTime())) {
        return date.toISOString().split('T')[0] ?? null
      }
    } catch (e) {
      // Invalid date
    }
  }
  
  return null
}

/**
 * Calculate expiration date from "Renewed Through Year"
 */
export function calculateExpirationFromYear(year: number | string | null): string | null {
  if (!year) return null
  
  const yearNum = typeof year === 'string' ? parseInt(year, 10) : year
  if (isNaN(yearNum) || yearNum < 1900 || yearNum > 2100) return null
  
  // Return Dec 31 of that year
  return `${yearNum}-12-31`
}

/**
 * Normalize boolean field
 */
export function normalizeBoolean(value: any): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    return normalized === 'true' || normalized === 'yes' || normalized === '1' || normalized === 'y'
  }
  if (typeof value === 'number') {
    return value !== 0
  }
  return false
}

/**
 * Normalize status field
 */
export function normalizeStatus(status: string): 'Active' | 'Pending' | 'Expired' | 'Inactive' | null {
  if (!status) return null
  
  const normalized = status.trim()
  const lower = normalized.toLowerCase()
  
  // Exact matches
  if (lower === 'active') return 'Active'
  if (lower === 'pending') return 'Pending'
  if (lower === 'expired') return 'Expired'
  if (lower === 'inactive') return 'Inactive'
  
  return null
}

/**
 * Parse NMLS format row
 */
export function parseNMLSRow(row: Record<string, any>, rowNumber: number): ParsedLicenseRow | null {
  // Try multiple column name variations (case-insensitive)
  const getValue = (keys: string[]) => {
    for (const key of keys) {
      const value = row[key]
      if (value !== undefined && value !== null && value !== '') {
        return value
      }
      // Try case-insensitive match
      const foundKey = Object.keys(row).find(k => k.toLowerCase() === key.toLowerCase())
      if (foundKey && row[foundKey] !== undefined && row[foundKey] !== null && row[foundKey] !== '') {
        return row[foundKey]
      }
    }
    return null
  }
  
  const licenseName = getValue(['License Name', 'license name']) || ''
  const state = getValue(['State', 'state']) || ''
  const licenseNumber = getValue(['License Number', 'license number', 'License #']) || ''
  const licenseStatus = getValue(['License Status', 'license status']) || ''
  const originalLicenseDate = getValue(['Original License Date', 'original license date']) || ''
  const renewedThroughYear = getValue(['Renewed Through Year', 'renewed through year']) || null
  
  if (!licenseName || !state) {
    return null
  }
  
  // Normalize state
  const normalizedState = normalizeState(state) || extractStateFromLicenseName(licenseName)
  if (!normalizedState) {
    return null
  }
  
  // Match license type
  const licenseMatch = matchLicenseType(licenseName, normalizedState)
  if (!licenseMatch || licenseMatch.confidence < 0.5) {
    return null
  }
  
  // Normalize status - handle Approved - Deficient as Active
  const normalizedStatus = normalizeNMLSStatus(licenseStatus || 'Pending', undefined)
  
  // Check expiration from Renewed Through Year
  const yearNum = renewedThroughYear 
    ? (typeof renewedThroughYear === 'string' ? parseInt(renewedThroughYear.toString().trim(), 10) : renewedThroughYear)
    : null
  const currentYear = new Date().getFullYear()
  const finalStatus = (yearNum && yearNum < currentYear && normalizedStatus === 'Active')
    ? 'Expired'
    : normalizedStatus
  
  // Normalize dates
  const effective = normalizeDate(originalLicenseDate)
  const expires = yearNum ? calculateExpirationFromYear(yearNum) : null
  
  return {
    state: normalizedState,
    licenseNameType: licenseMatch.matched,
    licenseNumber: (licenseNumber && typeof licenseNumber === 'string') ? licenseNumber.trim() : (licenseNumber ? String(licenseNumber) : ''),
    status: finalStatus,
    effective: effective || undefined,
    expires: expires || undefined,
    easeRA: false, // Default for NMLS
    renewalStatus: null, // Default for NMLS
    raw: row,
    rowNumber,
  }
}

/**
 * Parse manual template row
 */
export function parseManualRow(row: Record<string, any>, rowNumber: number): ParsedLicenseRow | null {
  const state = row['State'] || row['state'] || ''
  const licenseNameType = row['License Name/Type'] || row['license name/type'] || row['License Name/Type'] || ''
  const licenseNumber = row['License #'] || row['license #'] || row['License Number'] || ''
  const status = row['Status'] || row['status'] || ''
  const effective = row['Effective'] || row['effective'] || ''
  const expires = row['Expires'] || row['expires'] || ''
  const easeRA = row['EASE RA?'] || row['ease ra?'] || row['EASE RA'] || false
  const renewalStatus = row['Renewal Status'] || row['renewal status'] || null
  
  if (!state || !licenseNameType || !licenseNumber || !status) {
    return null
  }
  
  // Normalize state
  const normalizedState = normalizeState(state)
  if (!normalizedState) {
    return null
  }
  
  // Match license type
  const licenseMatch = matchLicenseType(licenseNameType, normalizedState)
  if (!licenseMatch) {
    return null
  }
  
  // Normalize status
  const normalizedStatus = normalizeStatus(status)
  if (!normalizedStatus) {
    return null
  }
  
  // Normalize dates
  const normalizedEffective = normalizeDate(effective)
  const normalizedExpires = normalizeDate(expires)
  
  return {
    state: normalizedState,
    licenseNameType: licenseMatch.matched,
    licenseNumber,
    status: normalizedStatus,
    effective: normalizedEffective || undefined,
    expires: normalizedExpires || undefined,
    easeRA: normalizeBoolean(easeRA),
    renewalStatus: renewalStatus as 'Approved' | 'Submitted' | 'Not Submitted' | null | undefined,
    raw: row,
    rowNumber,
  }
}

/**
 * Validate a single license row
 */
export function validateLicenseRow(row: ParsedLicenseRow): ValidationError[] {
  const errors: ValidationError[] = []
  
  // Required fields
  if (!row.state) {
    errors.push({
      rowNumber: row.rowNumber,
      field: 'state',
      message: 'State is required',
      severity: 'error',
    })
  }
  
  if (!row.licenseNameType) {
    errors.push({
      rowNumber: row.rowNumber,
      field: 'licenseNameType',
      message: 'License Name/Type is required',
      severity: 'error',
    })
  }
  
  if (!row.licenseNumber && !row.raw['License Name']) {
    errors.push({
      rowNumber: row.rowNumber,
      field: 'licenseNumber',
      message: 'License number is required (or will be matched by state + license type)',
      severity: 'warning',
    })
  }
  
  if (!row.status) {
    errors.push({
      rowNumber: row.rowNumber,
      field: 'status',
      message: 'Status is required',
      severity: 'error',
    })
  }
  
  // Validate date ranges
  if (row.effective && row.expires) {
    const effectiveDate = new Date(row.effective)
    const expiresDate = new Date(row.expires)
    if (effectiveDate > expiresDate) {
      errors.push({
        rowNumber: row.rowNumber,
        field: 'expires',
        message: 'Expiration date must be after effective date',
        severity: 'error',
      })
    }
  }
  
  return errors
}

/**
 * Generate unique key for upsert matching
 */
export function generateUpsertKey(row: ParsedLicenseRow): string {
  if (row.licenseNumber) {
    return `${row.state}:${row.licenseNumber}`
  }
  return `${row.state}:${row.licenseNameType}`
}

/**
 * Parse Excel file
 */
export async function parseExcelFile(file: File): Promise<{
  format: FileFormat
  rows: Record<string, any>[]
  headers: string[]
}> {
  const workbook = new ExcelJS.Workbook()
  const buffer = await file.arrayBuffer()
  
  try {
    await workbook.xlsx.load(buffer)
  } catch (error: any) {
    // If the error is about invalid worksheet names, provide helpful guidance
    if (error.message && error.message.includes('cannot include any of the following characters')) {
      throw new Error(
        'This Excel file contains a worksheet with an invalid name. ' +
        'ExcelJS cannot process worksheet names containing: : * ? \\ / [ ]\n\n' +
        'To fix this:\n' +
        '1. Open the file in Excel\n' +
        '2. Rename any worksheets with special characters (right-click tab → Rename)\n' +
        '3. Remove colons, asterisks, question marks, backslashes, forward slashes, and brackets from worksheet names\n' +
        '4. Save and try uploading again\n\n' +
        'Alternatively, copy your license data to a new worksheet with a simple name (e.g., "Licenses") and upload that.'
      )
    }
    throw error
  }
  
  // Get the first worksheet
  const worksheet = workbook.worksheets[0]
  if (!worksheet) {
    throw new Error('Excel file must contain at least one worksheet')
  }
  
  // Get headers from first row
  const headerRow = worksheet.getRow(1)
  const headers: string[] = []
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    headers[colNumber - 1] = cell.value?.toString() || ''
  })
  
  // Detect format
  const format = detectFileFormat(headers)
  
  // Parse data rows
  const rows: Record<string, any>[] = []
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return // Skip header row
    
    const rowData: Record<string, any> = {}
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const header = headers[colNumber - 1]
      if (header) {
        rowData[header] = cell.value
      }
    })
    
    rows.push(rowData)
  })
  
  return { format, rows, headers }
}

/**
 * Validate license data batch
 */
export function validateLicenseData(
  parsedRows: ParsedLicenseRow[],
  format: FileFormat
): ValidationResult {
  const errors: ValidationError[] = []
  const warnings: ValidationError[] = []
  const normalizedData: ParsedLicenseRow[] = []
  
  for (const row of parsedRows) {
    const rowErrors = validateLicenseRow(row)
    
    for (const error of rowErrors) {
      if (error.severity === 'error') {
        errors.push(error)
      } else {
        warnings.push(error)
      }
    }
    
    // Only include rows without critical errors
    const hasErrors = rowErrors.some(e => e.severity === 'error')
    if (!hasErrors) {
      normalizedData.push(row)
    }
  }
  
  // Check for duplicates
  const keyCounts = new Map<string, number>()
  for (const row of normalizedData) {
    const key = generateUpsertKey(row)
    keyCounts.set(key, (keyCounts.get(key) || 0) + 1)
  }
  
  for (const [key, count] of keyCounts.entries()) {
    if (count > 1) {
      errors.push({
        rowNumber: 0,
        field: 'duplicate',
        message: `Duplicate license detected: ${key} (appears ${count} times)`,
        severity: 'error',
      })
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    normalizedData,
  }
}

/**
 * Calculate state changes between current and new states
 */
export function calculateStateChanges(
  currentStates: string[],
  newStates: string[]
): StateChanges {
  const currentSet = new Set(currentStates)
  const newSet = new Set(newStates)
  
  const added = newStates.filter(state => !currentSet.has(state))
  const removed = currentStates.filter(state => !newSet.has(state))
  const preserved = currentStates.filter(state => newSet.has(state))
  
  return {
    added,
    removed,
    preserved,
  }
}

/**
 * Check registered agent impact for state changes
 */
export function checkRegisteredAgentImpact(
  stateChanges: StateChanges,
  existingRAStates: string[]
): {
  newStatesNeedRA: string[]
  removedStatesKeepRA: string[]
} {
  const newStatesNeedRA = stateChanges.added.filter(
    state => !existingRAStates.includes(state)
  )
  
  const removedStatesKeepRA = stateChanges.removed.filter(
    state => existingRAStates.includes(state)
  )
  
  return {
    newStatesNeedRA,
    removedStatesKeepRA,
  }
}

