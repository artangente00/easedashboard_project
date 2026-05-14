/**
 * Generate Excel template for manual license import
 */

import ExcelJS from 'exceljs'

/**
 * Generate and download Excel template for manual license import
 */
export async function generateLicenseTemplate(): Promise<void> {
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('Licenses')

  // Define headers
  const headers = [
    'State',
    'License Name/Type',
    'License #',
    'Status',
    'Effective',
    'Expires',
    'EASE RA?',
    'Renewal Status',
  ]

  // Add header row with styling
  const headerRow = worksheet.addRow(headers)
  headerRow.font = { bold: true }
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE0E0E0' },
  }
  headerRow.alignment = { horizontal: 'center', vertical: 'middle' }

  // Set column widths
  worksheet.columns = [
    { width: 12 }, // State
    { width: 50 }, // License Name/Type
    { width: 20 }, // License #
    { width: 12 }, // Status
    { width: 15 }, // Effective
    { width: 15 }, // Expires
    { width: 12 }, // EASE RA?
    { width: 18 }, // Renewal Status
  ]

  // Add example row
  const exampleRow = worksheet.addRow([
    'CA',
    'California - DFPI Financing Law License',
    '60DBO-123456',
    'Active',
    '01/15/2024',
    '12/31/2026',
    'Yes',
    'Approved',
  ])

  // Style example row (light gray background)
  exampleRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF5F5F5' },
  }
  exampleRow.font = { italic: true, color: { argb: 'FF666666' } }

  // Add data validation for Status column
  const statusColumn = worksheet.getColumn(4) // Status is column D
  statusColumn.eachCell({ includeEmpty: false }, (cell, rowNumber) => {
    if (rowNumber === 1) return // Skip header
    
    cell.dataValidation = {
      type: 'list',
      allowBlank: false,
      formulae: ['"Active,Pending,Expired,Inactive"'],
    }
  })

  // Add data validation for EASE RA? column
  const easeRAColumn = worksheet.getColumn(7) // EASE RA? is column G
  easeRAColumn.eachCell({ includeEmpty: false }, (cell, rowNumber) => {
    if (rowNumber === 1) return // Skip header
    
    cell.dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['"Yes,No,True,False"'],
    }
  })

  // Add data validation for Renewal Status column
  const renewalStatusColumn = worksheet.getColumn(8) // Renewal Status is column H
  renewalStatusColumn.eachCell({ includeEmpty: false }, (cell, rowNumber) => {
    if (rowNumber === 1) return // Skip header
    
    cell.dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['"Approved,Submitted,Not Submitted"'],
    }
  })

  // Generate file buffer
  const buffer = await workbook.xlsx.writeBuffer()

  // Create blob and download
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `license-import-template-${new Date().toISOString().split('T')[0]}.xlsx`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

