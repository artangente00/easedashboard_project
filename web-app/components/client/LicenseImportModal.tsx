'use client'

import { useState, useRef, useCallback } from 'react'
import { X, Upload, FileSpreadsheet, Loader2, CheckCircle, AlertCircle, Download, AlertTriangle } from 'lucide-react'
import {
  parseExcelFile,
  parseNMLSRow,
  parseManualRow,
  validateLicenseData,
  calculateStateChanges,
  checkRegisteredAgentImpact,
  FileFormat,
  ParsedLicenseRow,
  ValidationResult,
} from '@/lib/licenseImportUtils'
import { generateLicenseTemplate } from '@/lib/licenseTemplateGenerator'

interface LicenseImportModalProps {
  isOpen: boolean
  onClose: () => void
  clientId: string
  currentLicenses: Array<{ state: string }>
  existingRAStates: string[]
  onSuccess: () => void
}

interface PreviewData {
  format: FileFormat
  parsedRows: ParsedLicenseRow[]
  validation: ValidationResult
  stateChanges: {
    added: string[]
    removed: string[]
    preserved: string[]
  }
  raImpact: {
    newStatesNeedRA: string[]
    removedStatesKeepRA: string[]
  }
  rawRows: Record<string, any>[]
}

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

export default function LicenseImportModal({
  isOpen,
  onClose,
  clientId,
  currentLicenses,
  existingRAStates,
  onSuccess,
}: LicenseImportModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [previewData, setPreviewData] = useState<PreviewData | null>(null)
  const [excludeBranchLicenses, setExcludeBranchLicenses] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const currentStates = Array.from(new Set(currentLicenses.map(l => l.state)))

  const handleFileSelect = useCallback(async (selectedFile: File) => {
    if (!selectedFile) return

    // Validate file type
    const validExtensions = ['.xlsx', '.xls']
    const fileExtension = selectedFile.name.toLowerCase().slice(selectedFile.name.lastIndexOf('.'))
    if (!validExtensions.includes(fileExtension)) {
      alert('Please select a valid Excel file (.xlsx or .xls)')
      return
    }

    setFile(selectedFile)
    setIsProcessing(true)

    try {
      // Parse Excel file
      const { format, rows, headers } = await parseExcelFile(selectedFile)

      if (format === 'UNKNOWN') {
        alert('Could not detect file format. Please ensure the file has proper column headers.')
        setIsProcessing(false)
        setFile(null)
        return
      }

      // Filter branch licenses if requested (NMLS only)
      let filteredRows = rows
      if (format === 'NMLS' && excludeBranchLicenses) {
        filteredRows = rows.filter((row: any) => {
          const branchId = row['Branch Id'] || row['Branch id'] || ''
          return !branchId || branchId.toString().trim() === ''
        })
      }

      // Parse rows based on format
      const parsedLicenseRows: ParsedLicenseRow[] = []
      for (let i = 0; i < filteredRows.length; i++) {
        const row = filteredRows[i]
        if (!row) continue
        let parsed: ParsedLicenseRow | null = null

        if (format === 'NMLS') {
          parsed = parseNMLSRow(row, i + 2) // +2 because Excel rows start at 1, header is row 1
        } else {
          parsed = parseManualRow(row, i + 2)
        }

        if (parsed) {
          parsedLicenseRows.push(parsed)
        }
      }

      // Validate data
      const validation = validateLicenseData(parsedLicenseRows, format)

      // Calculate state changes
      const newStates = Array.from(new Set(validation.normalizedData.map(l => l.state)))
      const stateChanges = calculateStateChanges(currentStates, newStates)

      // Check registered agent impact
      const raImpact = checkRegisteredAgentImpact(stateChanges, existingRAStates)

      setPreviewData({
        format,
        parsedRows: validation.normalizedData,
        validation,
        stateChanges,
        raImpact,
        rawRows: filteredRows,
      })
    } catch (error: any) {
      console.error('Error processing file:', error)
      alert(`Error processing file: ${error.message}`)
      setFile(null)
    } finally {
      setIsProcessing(false)
    }
  }, [excludeBranchLicenses, currentStates, existingRAStates])

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)

    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile) {
      handleFileSelect(droppedFile)
    }
  }

  const handleImport = async () => {
    if (!previewData || !file) return

    setIsImporting(true)

    try {
      // Prepare data for import - send raw rows for server-side parsing
      const response = await fetch(`/api/clients/${clientId}/licenses/import`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          parsedRows: previewData.rawRows.map((row, idx) => ({
            raw: row,
            rowNumber: idx + 2,
          })),
          format: previewData.format,
          excludeBranchLicenses: previewData.format === 'NMLS' ? excludeBranchLicenses : false,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to import licenses')
      }

      const result = await response.json()

      // Show success summary
      const successMessage = [
        'Import completed successfully!',
        '',
        `✅ Created: ${result.created} license(s)`,
        `✅ Updated: ${result.updated} license(s)`,
        ...(result.raCreated > 0
          ? [`✅ Created: ${result.raCreated} registered agent entr${result.raCreated === 1 ? 'y' : 'ies'} for new states`]
          : []),
        ...(result.errors && result.errors.length > 0 
          ? [`⚠️ Errors: ${result.errors.length} row(s) had errors`]
          : []),
        ...(result.stateChanges?.added?.length > 0
          ? [`\n📌 New states added: ${result.stateChanges.added.map(getStateName).join(', ')}`]
          : []),
        ...(result.registeredAgentImpact?.removedStatesKeepRA?.length > 0
          ? [`\n⚠️ States with registered agents removed from licenses: ${result.registeredAgentImpact.removedStatesKeepRA.map(getStateName).join(', ')}`]
          : []),
      ].join('\n')

      alert(successMessage)

      onSuccess()
      handleClose()
    } catch (error: any) {
      console.error('Error importing licenses:', error)
      alert(`Error importing licenses: ${error.message}`)
    } finally {
      setIsImporting(false)
    }
  }

  const handleClose = () => {
    setFile(null)
    setPreviewData(null)
    setExcludeBranchLicenses(false)
    setIsProcessing(false)
    setIsImporting(false)
    onClose()
  }

  const getStateName = (code: string) => {
    return US_STATES.find(s => s.code === code)?.name || code
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">
            Import Licenses from Excel
          </h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            disabled={isImporting}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {!previewData ? (
            // File Upload Step
            <div className="space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border-2 border-dashed border-gray-300 dark:border-gray-600 p-12">
                <div className="text-center">
                  <FileSpreadsheet className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                    Upload License Data
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-6 max-w-2xl mx-auto">
                    Upload an Excel file (.xlsx or .xls) containing license information. The system will
                    automatically detect if the file is in NMLS format or manual template format.
                  </p>

                  {/* Download Template Button */}
                  <div className="mb-6 flex items-center justify-center gap-3">
                    <button
                      onClick={generateLicenseTemplate}
                      disabled={isProcessing}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Download className="w-4 h-4" />
                      Download Manual Template
                    </button>
                  </div>

                  {/* NMLS Format Option */}
                  <div className="mb-6 flex items-center justify-center">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={excludeBranchLicenses}
                        onChange={(e) => setExcludeBranchLicenses(e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                        disabled={isProcessing}
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        Exclude Branch Licenses (NMLS format only)
                      </span>
                    </label>
                  </div>

                  <div
                    className={`border-2 border-dashed rounded-lg p-8 transition-colors ${
                      isDragOver
                        ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20'
                        : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
                    } ${isProcessing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                    onDragEnter={handleDragEnter}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => !isProcessing && fileInputRef.current?.click()}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={(e) => {
                        const selectedFile = e.target.files?.[0]
                        if (selectedFile) {
                          handleFileSelect(selectedFile)
                        }
                      }}
                      className="hidden"
                      disabled={isProcessing}
                    />
                    <div className="text-center">
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Processing file...
                          </p>
                        </>
                      ) : (
                        <>
                          <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                            Click to upload or drag and drop
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Excel files (.xlsx, .xls) up to 10MB
                          </p>
                          {file && (
                            <p className="text-sm text-gray-900 dark:text-white mt-4">
                              Selected: {file.name}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            // Preview Step
            <div className="space-y-6">
              {/* Format Detection */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <span className="text-sm font-medium text-blue-900 dark:text-blue-300">
                    {previewData.format === 'NMLS'
                      ? 'NMLS Format Detected'
                      : 'Manual Template Format Detected'}
                  </span>
                </div>
              </div>

              {/* Summary Statistics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 border border-gray-200 dark:border-gray-700">
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">
                    {previewData.parsedRows.length}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Total Rows</div>
                </div>
                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg shadow p-4 border border-green-200 dark:border-green-800">
                  <div className="text-2xl font-bold text-green-900 dark:text-green-300">
                    {previewData.validation.normalizedData.length}
                  </div>
                  <div className="text-sm text-green-700 dark:text-green-400">Valid Rows</div>
                </div>
                <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg shadow p-4 border border-yellow-200 dark:border-yellow-800">
                  <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-300">
                    {previewData.validation.warnings.length}
                  </div>
                  <div className="text-sm text-yellow-700 dark:text-yellow-400">Warnings</div>
                </div>
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg shadow p-4 border border-red-200 dark:border-red-800">
                  <div className="text-2xl font-bold text-red-900 dark:text-red-300">
                    {previewData.validation.errors.length}
                  </div>
                  <div className="text-sm text-red-700 dark:text-red-400">Errors</div>
                </div>
              </div>

              {/* State Changes - Informational Only */}
              {(() => {
                // Get all states from normalizedData (same source as preview table)
                const allImportStates = Array.from(new Set(previewData.validation.normalizedData.map(l => l.state).filter(Boolean)))
                const hasChanges = previewData.stateChanges.added.length > 0 || 
                                  previewData.stateChanges.removed.length > 0 ||
                                  previewData.raImpact.removedStatesKeepRA.length > 0
                
                return hasChanges || allImportStates.length > 0 ? (
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <div className="flex items-start gap-2 mb-3">
                      <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                      <div className="flex-1">
                        <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">
                          License State Information
                        </h4>
                        <div className="mb-2">
                          <p className="text-sm font-medium text-blue-800 dark:text-blue-400">
                            All States in Import ({allImportStates.length}):
                          </p>
                          <p className="text-sm text-blue-700 dark:text-blue-500 mt-1">
                            {allImportStates.sort().map(getStateName).join(', ')}
                          </p>
                        </div>
                        {previewData.stateChanges.added.length > 0 && (
                          <div className="mb-2">
                            <p className="text-sm font-medium text-green-800 dark:text-green-400">
                              New States Being Added ({previewData.stateChanges.added.length}):
                            </p>
                            <p className="text-sm text-green-700 dark:text-green-500 mt-1">
                              {previewData.stateChanges.added.map(getStateName).join(', ')}
                            </p>
                          </div>
                        )}
                        {previewData.raImpact.removedStatesKeepRA.length > 0 && (
                          <div>
                            <p className="text-sm font-medium text-amber-800 dark:text-amber-400">
                              ⚠️ States with Registered Agents Being Removed ({previewData.raImpact.removedStatesKeepRA.length}):
                            </p>
                            <p className="text-sm text-amber-700 dark:text-amber-500 mt-1">
                              {previewData.raImpact.removedStatesKeepRA.map(getStateName).join(', ')}
                            </p>
                            <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                              These states currently have registered agents but will be removed from licenses. Registered agent data will be preserved.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : null
              })()}

              {/* Errors */}
              {previewData.validation.errors.length > 0 && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                  <h4 className="font-semibold text-red-900 dark:text-red-300 mb-2">
                    Validation Errors
                  </h4>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {previewData.validation.errors.map((error, idx) => (
                      <p key={idx} className="text-sm text-red-700 dark:text-red-400">
                        Row {error.rowNumber}: {error.message}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Warnings */}
              {previewData.validation.warnings.length > 0 && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                  <h4 className="font-semibold text-yellow-900 dark:text-yellow-300 mb-2">
                    Warnings
                  </h4>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {previewData.validation.warnings.map((warning, idx) => (
                      <p key={idx} className="text-sm text-yellow-700 dark:text-yellow-400">
                        Row {warning.rowNumber}: {warning.message}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Preview Table */}
              {previewData.validation.normalizedData.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
                  <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <h4 className="font-semibold text-gray-900 dark:text-white">
                      Preview ({previewData.validation.normalizedData.length} rows)
                    </h4>
                  </div>
                  <div className="overflow-x-auto max-h-96">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700 sticky top-0">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                            License Type
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                            License #
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                            Status
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                            Effective
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                            Expires
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {previewData.validation.normalizedData.map((row, idx) => (
                          <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                            <td className="px-4 py-2 text-gray-900 dark:text-white">
                              {row.licenseNameType}
                            </td>
                            <td className="px-4 py-2 text-gray-900 dark:text-white">
                              {row.licenseNumber || '-'}
                            </td>
                            <td className="px-4 py-2">
                              <span
                                className={`px-2 py-1 text-xs rounded-full ${
                                  row.status === 'Active'
                                    ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                                    : row.status === 'Pending'
                                    ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                                    : row.status === 'Expired'
                                    ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                                    : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                                }`}
                              >
                                {row.status}
                              </span>
                            </td>
                            <td className="px-4 py-2 text-gray-900 dark:text-white">
                              {row.effective || '-'}
                            </td>
                            <td className="px-4 py-2 text-gray-900 dark:text-white">
                              {row.expires || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex items-center justify-end gap-3 flex-shrink-0">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
            disabled={isImporting}
          >
            {previewData ? 'Cancel' : 'Close'}
          </button>
          {previewData && previewData.validation.normalizedData.length > 0 && (
            <button
              onClick={handleImport}
              disabled={isImporting}
              className="px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isImporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Confirm Import
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

