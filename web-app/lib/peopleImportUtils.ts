/**
 * People import utilities for NMLS Excel parsing, validation, and normalization
 */

import ExcelJS from 'exceljs'

// US States for state extraction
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

/**
 * Get state name from state code
 */
export function getStateNameFromCode(stateCode: string): string {
  const state = US_STATES.find(s => s.code === stateCode.toUpperCase())
  return state ? state.name : stateCode
}

export type FileFormat = 'NMLS' | 'UNKNOWN'

export interface ParsedPeopleRow {
  nmlsId: string
  fullName: string
  workerClassification?: 'Employee' | 'Independent Contractor'
  isRemoteWorker?: boolean
  employmentStatus?: 'Active' | 'Inactive' | 'Terminated'
  role?: string
  // Raw data for reference
  raw: Record<string, any>
  rowNumber: number
  // License information (for reference, multiple rows per person possible)
  licenseInfo?: LicenseInfo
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
  normalizedData: ParsedPeopleRow[]
}

export interface LicenseInfo {
  licenseNumber?: string
  licenseName?: string
  licenseStatus?: string
  industryType?: string
  licenseStatusDate?: string
  originalLicenseDate?: string
  renewedThroughYear?: string
  preventRenewal?: string
  sponsorshipStatus?: string
  sponsorshipStatusDate?: string
  stateCode?: string // Extracted from license name
}

export interface ConsolidatedPerson {
  nmlsId: string
  fullName: string
  workerClassification?: 'Employee' | 'Independent Contractor'
  isRemoteWorker?: boolean
  employmentStatus?: 'Active' | 'Inactive' | 'Terminated'
  role?: string
  licenseInfo?: LicenseInfo[]
  rawRows: Record<string, any>[]
  rowNumbers: number[]
}

export interface GapAnalysis {
  totalPeople: number
  peopleWithGaps: number
  fieldGaps: {
    email: number
    phone: number
    socialMedia: number
    stateLicenses: number
    role: number
    companyName: number
    branchTeam: number
    acceptableVariations: number
  }
  detailedGaps: Array<{
    nmlsId: string
    fullName: string
    missingFields: string[]
  }>
}

/**
 * Detect NMLS people format based on column headers
 */
export function detectNMLSPeopleFormat(headers: string[]): FileFormat {
  const normalizedHeaders = headers.map(h => h.trim().toLowerCase())
  
  // NMLS people format indicators
  const nmlsIndicators = [
    'individual id',
    'individual last name',
    'individual first name',
    'worker classification',
    'remote classification',
    'license number',
    'license name',
    'license status'
  ]
  
  const nmlsMatchCount = nmlsIndicators.filter(indicator => 
    normalizedHeaders.some(h => h.includes(indicator))
  ).length
  
  // If 5+ NMLS indicators are present, it's likely NMLS format
  if (nmlsMatchCount >= 5) {
    return 'NMLS'
  }
  
  return 'UNKNOWN'
}

/**
 * Construct full name from name parts
 */
export function constructFullName(
  firstName?: string | null,
  middleName?: string | null,
  lastName?: string | null,
  suffix?: string | null
): string {
  const parts = [
    firstName?.toString().trim(),
    middleName?.toString().trim(),
    lastName?.toString().trim(),
    suffix?.toString().trim()
  ].filter(Boolean)
  
  return parts.join(' ').trim()
}

/**
 * Normalize worker classification
 */
export function normalizeWorkerClassification(
  classification: string | null | undefined
): 'Employee' | 'Independent Contractor' | undefined {
  if (!classification) return undefined
  
  const normalized = classification.toString().trim()
  const lower = normalized.toLowerCase()
  
  // Employee variations
  if (lower.includes('employee') || lower === 'emp' || lower === 'e') {
    return 'Employee'
  }
  
  // Independent Contractor variations
  if (
    lower.includes('independent') ||
    lower.includes('contractor') ||
    lower.includes('ic') ||
    lower === '1099'
  ) {
    return 'Independent Contractor'
  }
  
  return undefined
}

/**
 * Normalize remote classification to boolean
 */
export function normalizeRemoteClassification(
  classification: string | null | undefined
): boolean {
  if (!classification) return false
  
  const normalized = classification.toString().trim().toLowerCase()
  
  return (
    normalized === 'yes' ||
    normalized === 'y' ||
    normalized === 'true' ||
    normalized === '1' ||
    normalized === 'remote'
  )
}

/**
 * Normalize employment status from license status
 */
export function normalizeEmploymentStatus(
  licenseStatus?: string | null
): 'Active' | 'Inactive' | 'Terminated' | undefined {
  if (!licenseStatus) return undefined
  
  const normalized = licenseStatus.toString().trim().toLowerCase()
  
  if (normalized.includes('active') || normalized.includes('approved')) {
    return 'Active'
  }
  
  if (
    normalized.includes('inactive') ||
    normalized.includes('terminated') ||
    normalized.includes('withdrawn') ||
    normalized.includes('cancelled')
  ) {
    return 'Terminated'
  }
  
  if (normalized.includes('pending')) {
    return 'Inactive'
  }
  
  return undefined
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
 * Extract state code from license name (e.g., "AK Mortgage..." -> "AK")
 * Handles various formats: "CA Mortgage", "California Mortgage", "CA-Mortgage", etc.
 */
export function extractStateFromLicenseName(licenseName: string): string | null {
  if (!licenseName) return null
  
  const upperName = licenseName.toUpperCase().trim()
  
  // Try to match 2-letter state codes at the start (with space, dash, or colon)
  for (const state of US_STATES) {
    // Match patterns like "CA ", "CA-", "CA:", "CA Mortgage"
    if (
      upperName.startsWith(state.code + ' ') ||
      upperName.startsWith(state.code + '-') ||
      upperName.startsWith(state.code + ':') ||
      upperName.startsWith(state.name.toUpperCase() + ' ') ||
      upperName.startsWith(state.name.toUpperCase() + '-') ||
      upperName.startsWith(state.name.toUpperCase() + ':')
    ) {
      return state.code
    }
    
    // Also check if state code appears early in the string (within first 5 characters)
    const codeIndex = upperName.indexOf(state.code)
    if (codeIndex >= 0 && codeIndex <= 5 && (codeIndex === 0 || !/[A-Z]/.test(upperName[codeIndex - 1] ?? ''))) {
      return state.code
    }
  }
  
  return null
}

/**
 * Infer role from license name
 */
export function inferRoleFromLicenseName(licenseName?: string | null): string | undefined {
  if (!licenseName) return undefined
  
  const normalized = licenseName.toString().trim().toLowerCase()
  
  if (normalized.includes('loan officer') || normalized.includes('mlo')) {
    return 'Loan Officer'
  }
  
  if (normalized.includes('branch manager') || normalized.includes('branch')) {
    return 'Branch Manager'
  }
  
  if (normalized.includes('compliance')) {
    return 'Compliance Officer'
  }
  
  return undefined
}

/**
 * Get value from row with case-insensitive key matching
 */
function getValue(row: Record<string, any>, keys: string[]): string | null {
  for (const key of keys) {
    const value = row[key]
    if (value !== undefined && value !== null && value !== '') {
      return value.toString().trim()
    }
    // Try case-insensitive match
    const foundKey = Object.keys(row).find(k => k.toLowerCase() === key.toLowerCase())
    if (foundKey && row[foundKey] !== undefined && row[foundKey] !== null && row[foundKey] !== '') {
      return row[foundKey].toString().trim()
    }
  }
  return null
}

/**
 * Parse NMLS people row
 */
export function parseNMLSPeopleRow(
  row: Record<string, any>,
  rowNumber: number
): ParsedPeopleRow | null {
  // Get values with case-insensitive matching
  const individualId = getValue(row, ['Individual Id', 'individual id', 'Individual ID'])
  const firstName = getValue(row, ['Individual First Name', 'individual first name', 'First Name'])
  const middleName = getValue(row, ['Individual Middle Name', 'individual middle name', 'Middle Name'])
  const lastName = getValue(row, ['Individual Last Name', 'individual last name', 'Last Name'])
  const suffix = getValue(row, ['Individual Suffix', 'individual suffix', 'Suffix'])
  const workerClassification = getValue(row, ['Worker Classification', 'worker classification'])
  const remoteClassification = getValue(row, ['Remote Classification', 'remote classification'])
  const licenseStatus = getValue(row, ['License Status', 'license status'])
  const licenseName = getValue(row, ['License Name', 'license name'])
  const licenseNumber = getValue(row, ['License Number', 'license number'])
  const industryType = getValue(row, ['Industry Type', 'industry type'])
  const licenseStatusDate = getValue(row, ['License Status Date', 'license status date'])
  const originalLicenseDate = getValue(row, ['Original License Date', 'original license date'])
  const renewedThroughYear = getValue(row, ['Renewed Through Year', 'renewed through year'])
  const preventRenewal = getValue(row, ['Prevent Renewal', 'prevent renewal'])
  const sponsorshipStatus = getValue(row, ['Sponsorship Status', 'sponsorship status'])
  const sponsorshipStatusDate = getValue(row, ['Sponsorship Status Date', 'sponsorship status date'])
  
  // Individual Id is required
  if (!individualId) {
    return null
  }
  
  // Construct full name
  const fullName = constructFullName(firstName, middleName, lastName, suffix)
  
  // Must have at least first and last name
  if (!firstName || !lastName) {
    return null
  }
  
  // Normalize fields
  const normalizedWorkerClassification = normalizeWorkerClassification(workerClassification)
  const normalizedRemoteWorker = normalizeRemoteClassification(remoteClassification)
  const normalizedEmploymentStatus = normalizeEmploymentStatus(licenseStatus)
  const inferredRole = inferRoleFromLicenseName(licenseName)
  
  // Extract state code from license name
  let stateCode = licenseName ? extractStateFromLicenseName(licenseName) : null
  
  // If state code not found in license name, try to extract from other fields
  if (!stateCode) {
    // Try to extract from license number if it contains state code
    if (licenseNumber) {
      const upperNumber = licenseNumber.toString().toUpperCase().trim()
      for (const state of US_STATES) {
        if (upperNumber.includes(state.code) && upperNumber.length <= 10) {
          stateCode = state.code
          break
        }
      }
    }
  }
  
  return {
    nmlsId: individualId,
    fullName,
    workerClassification: normalizedWorkerClassification,
    isRemoteWorker: normalizedRemoteWorker,
    employmentStatus: normalizedEmploymentStatus,
    role: inferredRole,
    licenseInfo: {
      licenseNumber: licenseNumber || undefined,
      licenseName: licenseName || undefined,
      licenseStatus: licenseStatus || undefined,
      industryType: industryType || undefined,
      licenseStatusDate: licenseStatusDate || undefined,
      originalLicenseDate: originalLicenseDate || undefined,
      renewedThroughYear: renewedThroughYear || undefined,
      preventRenewal: preventRenewal || undefined,
      sponsorshipStatus: sponsorshipStatus || undefined,
      sponsorshipStatusDate: sponsorshipStatusDate || undefined,
      stateCode: stateCode || undefined,
    },
    raw: row,
    rowNumber,
  }
}

/**
 * Consolidate multiple rows per person (group by NMLS ID)
 */
export function consolidatePersonRows(
  parsedRows: ParsedPeopleRow[]
): ConsolidatedPerson[] {
  const peopleMap = new Map<string, ParsedPeopleRow[]>()
  
  // Group rows by NMLS ID
  for (const row of parsedRows) {
    if (!peopleMap.has(row.nmlsId)) {
      peopleMap.set(row.nmlsId, [])
    }
    peopleMap.get(row.nmlsId)!.push(row)
  }
  
  // Consolidate each person
  const consolidated: ConsolidatedPerson[] = []
  
  for (const [nmlsId, rows] of peopleMap.entries()) {
    // Use first row for person-level fields
    const firstRow = rows[0]
    
    // Collect all license info with state codes, deduplicate by state code
    const licenseMap = new Map<string, LicenseInfo>()
    for (const row of rows) {
      if (row.licenseInfo && row.licenseInfo.stateCode) {
        const key = row.licenseInfo.stateCode
        // If we already have a license for this state, keep the first one (or merge if needed)
        if (!licenseMap.has(key)) {
          licenseMap.set(key, row.licenseInfo)
        }
      }
    }
    const licenseInfo: LicenseInfo[] = Array.from(licenseMap.values())
    
    const first = firstRow!
    consolidated.push({
      nmlsId,
      fullName: first.fullName,
      workerClassification: first.workerClassification,
      isRemoteWorker: first.isRemoteWorker,
      employmentStatus: first.employmentStatus,
      role: first.role,
      licenseInfo: licenseInfo.length > 0 ? licenseInfo : undefined,
      rawRows: rows.map(r => r.raw),
      rowNumbers: rows.map(r => r.rowNumber),
    })
  }
  
  return consolidated
}

/**
 * Validate a single person row
 */
export function validatePeopleRow(row: ParsedPeopleRow): ValidationError[] {
  const errors: ValidationError[] = []
  
  // Required fields
  if (!row.nmlsId) {
    errors.push({
      rowNumber: row.rowNumber,
      field: 'nmlsId',
      message: 'Individual Id (NMLS ID) is required',
      severity: 'error',
    })
  }
  
  if (!row.fullName || row.fullName.trim() === '') {
    errors.push({
      rowNumber: row.rowNumber,
      field: 'fullName',
      message: 'Full name is required (constructed from name parts)',
      severity: 'error',
    })
  }
  
  // Warnings
  if (!row.workerClassification) {
    errors.push({
      rowNumber: row.rowNumber,
      field: 'workerClassification',
      message: 'Worker Classification is missing (will be a gap)',
      severity: 'warning',
    })
  }
  
  return errors
}

/**
 * Validate people data batch
 */
export function validatePeopleData(
  parsedRows: ParsedPeopleRow[]
): ValidationResult {
  const errors: ValidationError[] = []
  const warnings: ValidationError[] = []
  const normalizedData: ParsedPeopleRow[] = []
  
  // Check for duplicate NMLS IDs in import file
  const nmlsIdCounts = new Map<string, number>()
  for (const row of parsedRows) {
    const count = nmlsIdCounts.get(row.nmlsId) || 0
    nmlsIdCounts.set(row.nmlsId, count + 1)
  }
  
  for (const row of parsedRows) {
    const rowErrors = validatePeopleRow(row)
    
    // Check for duplicate NMLS ID
    if (nmlsIdCounts.get(row.nmlsId)! > 1) {
      warnings.push({
        rowNumber: row.rowNumber,
        field: 'nmlsId',
        message: `Duplicate NMLS ID in import file: ${row.nmlsId} (will be consolidated)`,
        severity: 'warning',
      })
    }
    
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
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    normalizedData,
  }
}

/**
 * Generate key for upsert matching (NMLS ID)
 */
export function generatePeopleUpsertKey(row: ConsolidatedPerson): string {
  return row.nmlsId
}

/**
 * Parse Excel file (chunked for large files)
 */
export async function parseExcelFile(
  file: File,
  onProgress?: (progress: number) => void
): Promise<{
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
        'Alternatively, copy your data to a new worksheet with a simple name (e.g., "People") and upload that.'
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
  const format = detectNMLSPeopleFormat(headers)
  
  // Parse data rows in chunks for large files
  const rows: Record<string, any>[] = []
  const totalRows = worksheet.rowCount - 1 // Exclude header
  let processedRows = 0
  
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
    processedRows++
    
    // Report progress every 100 rows
    if (onProgress && processedRows % 100 === 0) {
      const progress = Math.min(95, (processedRows / totalRows) * 100)
      onProgress(progress)
    }
  })
  
  if (onProgress) {
    onProgress(100)
  }
  
  return { format, rows, headers }
}

/**
 * Calculate gap analysis for imported people
 */
export function calculateGapAnalysis(
  people: Array<{
    nmlsId: string
    fullName: string
    email?: string | null
    phone?: string | null
    phoneNumber?: string | null
    address?: string | null
    websiteUrl?: string | null
    linkedinUrl?: string | null
    facebookUrl?: string | null
    twitterUrl?: string | null
    instagramUrl?: string | null
    role?: string | null
    companyName?: string | null
    dba?: string | null
    branchTeam?: string | null
    acceptableVariations?: string | null
    // State licenses (check if any are true)
    licensedInAlabama?: boolean | null
    licensedInAlaska?: boolean | null
    licensedInArizona?: boolean | null
    licensedInArkansas?: boolean | null
    licensedInCalifornia?: boolean | null
    licensedInColorado?: boolean | null
    licensedInConnecticut?: boolean | null
    licensedInDelaware?: boolean | null
    licensedInDistrictOfColumbia?: boolean | null
    licensedInFlorida?: boolean | null
    licensedInGeorgia?: boolean | null
    licensedInHawaii?: boolean | null
    licensedInIdaho?: boolean | null
    licensedInIllinois?: boolean | null
    licensedInIndiana?: boolean | null
    licensedInIowa?: boolean | null
    licensedInKansas?: boolean | null
    licensedInKentucky?: boolean | null
    licensedInLouisiana?: boolean | null
    licensedInMaine?: boolean | null
    licensedInMaryland?: boolean | null
    licensedInMassachusetts?: boolean | null
    licensedInMichigan?: boolean | null
    licensedInMinnesota?: boolean | null
    licensedInMississippi?: boolean | null
    licensedInMissouri?: boolean | null
    licensedInMontana?: boolean | null
    licensedInNebraska?: boolean | null
    licensedInNevada?: boolean | null
    licensedInNewHampshire?: boolean | null
    licensedInNewJersey?: boolean | null
    licensedInNewMexico?: boolean | null
    licensedInNewYork?: boolean | null
    licensedInNorthCarolina?: boolean | null
    licensedInNorthDakota?: boolean | null
    licensedInOhio?: boolean | null
    licensedInOklahoma?: boolean | null
    licensedInOregon?: boolean | null
    licensedInPennsylvania?: boolean | null
    licensedInPuertoRico?: boolean | null
    licensedInRhodeIsland?: boolean | null
    licensedInSouthCarolina?: boolean | null
    licensedInSouthDakota?: boolean | null
    licensedInTennessee?: boolean | null
    licensedInTexas?: boolean | null
    licensedInUtah?: boolean | null
    licensedInVermont?: boolean | null
    licensedInVirginia?: boolean | null
    licensedInWashington?: boolean | null
    licensedInWestVirginia?: boolean | null
    licensedInWisconsin?: boolean | null
    licensedInWyoming?: boolean | null
  }>
): GapAnalysis {
  const fieldGaps = {
    email: 0,
    phone: 0,
    socialMedia: 0,
    stateLicenses: 0,
    role: 0,
    companyName: 0,
    branchTeam: 0,
    acceptableVariations: 0,
  }
  
  const detailedGaps: Array<{
    nmlsId: string
    fullName: string
    missingFields: string[]
  }> = []
  
  // State license field names
  const stateLicenseFields = [
    'licensedInAlabama', 'licensedInAlaska', 'licensedInArizona', 'licensedInArkansas',
    'licensedInCalifornia', 'licensedInColorado', 'licensedInConnecticut', 'licensedInDelaware',
    'licensedInDistrictOfColumbia', 'licensedInFlorida', 'licensedInGeorgia', 'licensedInHawaii',
    'licensedInIdaho', 'licensedInIllinois', 'licensedInIndiana', 'licensedInIowa',
    'licensedInKansas', 'licensedInKentucky', 'licensedInLouisiana', 'licensedInMaine',
    'licensedInMaryland', 'licensedInMassachusetts', 'licensedInMichigan', 'licensedInMinnesota',
    'licensedInMississippi', 'licensedInMissouri', 'licensedInMontana', 'licensedInNebraska',
    'licensedInNevada', 'licensedInNewHampshire', 'licensedInNewJersey', 'licensedInNewMexico',
    'licensedInNewYork', 'licensedInNorthCarolina', 'licensedInNorthDakota', 'licensedInOhio',
    'licensedInOklahoma', 'licensedInOregon', 'licensedInPennsylvania', 'licensedInPuertoRico',
    'licensedInRhodeIsland', 'licensedInSouthCarolina', 'licensedInSouthDakota', 'licensedInTennessee',
    'licensedInTexas', 'licensedInUtah', 'licensedInVermont', 'licensedInVirginia',
    'licensedInWashington', 'licensedInWestVirginia', 'licensedInWisconsin', 'licensedInWyoming',
  ]
  
  for (const person of people) {
    const missingFields: string[] = []
    
    // Check email
    if (!person.email || person.email.trim() === '') {
      missingFields.push('email')
      fieldGaps.email++
    }
    
    // Check phone
    const phone = person.phone || person.phoneNumber
    if (!phone || phone.trim() === '') {
      missingFields.push('phone')
      fieldGaps.phone++
    }
    
    // Check social media (at least one)
    const hasSocialMedia = !!(
      person.linkedinUrl ||
      person.facebookUrl ||
      person.twitterUrl ||
      person.instagramUrl
    )
    if (!hasSocialMedia) {
      missingFields.push('socialMedia')
      fieldGaps.socialMedia++
    }
    
    // Check state licenses (at least one)
    const hasStateLicense = stateLicenseFields.some(field => {
      const value = (person as any)[field]
      return value === true
    })
    if (!hasStateLicense) {
      missingFields.push('stateLicenses')
      fieldGaps.stateLicenses++
    }
    
    // Check role
    if (!person.role || person.role.trim() === '') {
      missingFields.push('role')
      fieldGaps.role++
    }
    
    // Check company name
    if (!person.companyName || person.companyName.trim() === '') {
      missingFields.push('companyName')
      fieldGaps.companyName++
    }
    
    // Check branch/team
    if (!person.branchTeam || person.branchTeam.trim() === '') {
      missingFields.push('branchTeam')
      fieldGaps.branchTeam++
    }
    
    // Check acceptable variations
    if (!person.acceptableVariations || person.acceptableVariations.trim() === '') {
      missingFields.push('acceptableVariations')
      fieldGaps.acceptableVariations++
    }
    
    if (missingFields.length > 0) {
      detailedGaps.push({
        nmlsId: person.nmlsId,
        fullName: person.fullName,
        missingFields,
      })
    }
  }
  
  return {
    totalPeople: people.length,
    peopleWithGaps: detailedGaps.length,
    fieldGaps,
    detailedGaps,
  }
}

