'use client'

import { useState, useRef, useCallback } from 'react'
import { X, Upload, FileSpreadsheet, Loader2, CheckCircle, AlertCircle, Download, AlertTriangle, ChevronRight, ChevronLeft, Filter } from 'lucide-react'
import {
  parseExcelFile,
  parseNMLSPeopleRow,
  validatePeopleData,
  consolidatePersonRows,
  calculateGapAnalysis,
  FileFormat,
  ParsedPeopleRow,
  ConsolidatedPerson,
  ValidationResult,
  GapAnalysis,
} from '@/lib/peopleImportUtils'

interface PeopleImportModalProps {
  isOpen: boolean
  onClose: () => void
  clientId: string
  onSuccess: () => void
}

interface PreviewData {
  format: FileFormat
  parsedRows: ParsedPeopleRow[]
  consolidatedPeople: ConsolidatedPerson[]
  validation: ValidationResult
  rawRows: Record<string, any>[]
}

type WizardStep = 'upload' | 'preview' | 'confirm' | 'results'

interface ImportResult {
  success: boolean
  created: number
  updated: number
  licensesCreated?: number
  licensesUpdated?: number
  errors: string[]
  gapAnalysis?: GapAnalysis
}

export default function PeopleImportModal({
  isOpen,
  onClose,
  clientId,
  onSuccess,
}: PeopleImportModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [previewData, setPreviewData] = useState<PreviewData | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [currentStep, setCurrentStep] = useState<WizardStep>('upload')
  const [parseProgress, setParseProgress] = useState(0)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [gapFilter, setGapFilter] = useState<string>('all')
  const fileInputRef = useRef<HTMLInputElement>(null)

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
    setParseProgress(0)

    try {
      // Parse Excel file with progress callback
      const { format, rows, headers } = await parseExcelFile(selectedFile, (progress) => {
        setParseProgress(progress)
      })

      if (format === 'UNKNOWN') {
        alert('Could not detect NMLS format. Please ensure the file has proper column headers matching the NMLS people report format.')
        setIsProcessing(false)
        setFile(null)
        return
      }

      // Parse rows
      const parsedPeopleRows: ParsedPeopleRow[] = []
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i]
        if (!row) continue
        const parsed = parseNMLSPeopleRow(row, i + 2) // +2 because Excel rows start at 1, header is row 1

        if (parsed) {
          parsedPeopleRows.push(parsed)
        }
      }

      // Consolidate multiple rows per person
      const consolidatedPeople = consolidatePersonRows(parsedPeopleRows)

      // Validate data
      const validation = validatePeopleData(parsedPeopleRows)

      setPreviewData({
        format,
        parsedRows: validation.normalizedData,
        consolidatedPeople,
        validation,
        rawRows: rows,
      })

      // Move to preview step
      setCurrentStep('preview')
    } catch (error: any) {
      console.error('Error processing file:', error)
      alert(`Error processing file: ${error.message}`)
      setFile(null)
    } finally {
      setIsProcessing(false)
      setParseProgress(0)
    }
  }, [])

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
    
    // Prevent multiple simultaneous imports
    if (isImporting) {
      console.warn('Import already in progress')
      return
    }

    setIsImporting(true)

    try {
      // Prepare data for import - send raw rows for server-side parsing
      const response = await fetch(`/api/clients/${clientId}/people/import`, {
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
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to import people')
      }

      const result = await response.json()

      setImportResult({
        success: true,
        created: result.created || 0,
        updated: result.updated || 0,
        licensesCreated: result.licensesCreated || 0,
        licensesUpdated: result.licensesUpdated || 0,
        errors: result.errors || [],
        gapAnalysis: result.gapAnalysis,
      })

      setCurrentStep('results')
      
      // Call onSuccess callback to refresh the people list
      if (onSuccess) {
        onSuccess()
      }
    } catch (error: any) {
      console.error('Error importing people:', error)
      setImportResult({
        success: false,
        created: 0,
        updated: 0,
        errors: [error.message || 'Failed to import people'],
      })
      setCurrentStep('results')
    } finally {
      setIsImporting(false)
    }
  }

  const handleClose = () => {
    setFile(null)
    setPreviewData(null)
    setIsProcessing(false)
    setIsImporting(false)
    setCurrentStep('upload')
    setParseProgress(0)
    setImportResult(null)
    setGapFilter('all')
    onClose()
  }

  const handleNext = () => {
    if (currentStep === 'upload' && previewData) {
      setCurrentStep('preview')
    } else if (currentStep === 'preview') {
      setCurrentStep('confirm')
    }
  }

  const handleBack = () => {
    if (currentStep === 'preview') {
      setCurrentStep('upload')
    } else if (currentStep === 'confirm') {
      setCurrentStep('preview')
    }
  }

  const exportGapReport = () => {
    if (!importResult?.gapAnalysis) return

    // Create CSV content
    const headers = ['NMLS ID', 'Full Name', 'Missing Fields']
    const rows = importResult?.gapAnalysis?.detailedGaps?.map(gap => [
      gap.nmlsId,
      gap.fullName,
      gap.missingFields.join('; ')
    ]) || []

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `people-gap-analysis-${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const filteredGaps = importResult?.gapAnalysis?.detailedGaps.filter(gap => {
    if (gapFilter === 'all') return true
    return gap.missingFields.includes(gapFilter)
  }) || []

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              Import People from NMLS Report
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Step {currentStep === 'upload' ? '1' : currentStep === 'preview' ? '2' : currentStep === 'confirm' ? '3' : '4'} of 4
            </p>
          </div>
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
          {/* Step 1: Upload */}
          {currentStep === 'upload' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border-2 border-dashed border-gray-300 dark:border-gray-600 p-12">
                <div className="text-center">
                  <FileSpreadsheet className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                    Upload NMLS People Report
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-6 max-w-2xl mx-auto">
                    Upload an Excel file (.xlsx or .xls) containing NMLS people data. The system will
                    automatically detect the NMLS format and parse the data.
                  </p>

                  {isProcessing && (
                    <div className="mb-6">
                      <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                        <div
                          className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                          style={{ width: `${parseProgress}%` }}
                        ></div>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                        Processing file... {Math.round(parseProgress)}%
                      </p>
                    </div>
                  )}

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
          )}

          {/* Step 2: Preview */}
          {currentStep === 'preview' && previewData && (
            <div className="space-y-6">
              {/* Format Detection */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <span className="text-sm font-medium text-blue-900 dark:text-blue-300">
                    NMLS Format Detected - {previewData.consolidatedPeople.length} unique people found
                  </span>
                </div>
              </div>

              {/* Summary Statistics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 border border-gray-200 dark:border-gray-700">
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">
                    {previewData.rawRows.length}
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
              {previewData.consolidatedPeople.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
                  <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <h4 className="font-semibold text-gray-900 dark:text-white">
                      Preview ({previewData.consolidatedPeople.length} people)
                    </h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Showing first 50 people. Multiple rows per person have been consolidated.
                    </p>
                  </div>
                  <div className="overflow-x-auto max-h-96">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700 sticky top-0">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                            NMLS ID
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                            Full Name
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                            Worker Classification
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                            Remote
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                            Role
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {previewData.consolidatedPeople.slice(0, 50).map((person, idx) => (
                          <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                            <td className="px-4 py-2 text-gray-900 dark:text-white">
                              {person.nmlsId}
                            </td>
                            <td className="px-4 py-2 text-gray-900 dark:text-white">
                              {person.fullName}
                            </td>
                            <td className="px-4 py-2 text-gray-900 dark:text-white">
                              {person.workerClassification || '-'}
                            </td>
                            <td className="px-4 py-2">
                              {person.isRemoteWorker ? (
                                <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">
                                  Yes
                                </span>
                              ) : (
                                <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">
                                  No
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-2 text-gray-900 dark:text-white">
                              {person.role || '-'}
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

          {/* Step 3: Gap Analysis (shown in results) */}
          {false && (currentStep as any) === 'gaps' && importResult?.gapAnalysis && (
            <div className="space-y-6">
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">
                  Gap Analysis Preview
                </h4>
                <p className="text-sm text-blue-700 dark:text-blue-500">
                  This preview shows what fields will be missing after import. You can export this report after import for team follow-up.
                </p>
              </div>

              {/* Gap Summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 border border-gray-200 dark:border-gray-700">
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">
                    {importResult?.gapAnalysis?.totalPeople}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Total People</div>
                </div>
                <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg shadow p-4 border border-yellow-200 dark:border-yellow-800">
                  <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-300">
                    {importResult?.gapAnalysis?.peopleWithGaps}
                  </div>
                  <div className="text-sm text-yellow-700 dark:text-yellow-400">With Gaps</div>
                </div>
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg shadow p-4 border border-red-200 dark:border-red-800">
                  <div className="text-2xl font-bold text-red-900 dark:text-red-300">
                    {importResult?.gapAnalysis?.fieldGaps?.email}
                  </div>
                  <div className="text-sm text-red-700 dark:text-red-400">Missing Email</div>
                </div>
                <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg shadow p-4 border border-orange-200 dark:border-orange-800">
                  <div className="text-2xl font-bold text-orange-900 dark:text-orange-300">
                    {importResult?.gapAnalysis?.fieldGaps?.socialMedia}
                  </div>
                  <div className="text-sm text-orange-700 dark:text-orange-400">Missing Social Media</div>
                </div>
              </div>

              {/* Gap Filters */}
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-500" />
                <select
                  value={gapFilter}
                  onChange={(e) => setGapFilter(e.target.value)}
                  className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="all">All Gaps</option>
                  <option value="email">Missing Email</option>
                  <option value="phone">Missing Phone</option>
                  <option value="socialMedia">Missing Social Media</option>
                  <option value="stateLicenses">Missing State Licenses</option>
                  <option value="role">Missing Role</option>
                </select>
              </div>

              {/* Gap Table */}
              {filteredGaps.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
                  <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <h4 className="font-semibold text-gray-900 dark:text-white">
                      People with Missing Data ({filteredGaps.length})
                    </h4>
                  </div>
                  <div className="overflow-x-auto max-h-96">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700 sticky top-0">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                            NMLS ID
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                            Full Name
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                            Missing Fields
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {filteredGaps.map((gap, idx) => (
                          <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                            <td className="px-4 py-2 text-gray-900 dark:text-white">
                              {gap.nmlsId}
                            </td>
                            <td className="px-4 py-2 text-gray-900 dark:text-white">
                              {gap.fullName}
                            </td>
                            <td className="px-4 py-2">
                              <div className="flex flex-wrap gap-1">
                                {gap.missingFields.map((field, fieldIdx) => (
                                  <span
                                    key={fieldIdx}
                                    className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400"
                                  >
                                    {field}
                                  </span>
                                ))}
                              </div>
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

          {/* Step 4: Confirm */}
          {currentStep === 'confirm' && previewData && (
            <div className="space-y-6">
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">
                  Ready to Import
                </h4>
                <p className="text-sm text-blue-700 dark:text-blue-500">
                  Review the summary below and click "Confirm Import" to proceed.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 border border-gray-200 dark:border-gray-700">
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">
                    {previewData.consolidatedPeople.length}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">People to Import</div>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 border border-gray-200 dark:border-gray-700">
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">
                    {previewData.validation.normalizedData.length}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Valid Records</div>
                </div>
              </div>

              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-yellow-900 dark:text-yellow-300 mb-1">
                      Important Notes
                    </h4>
                    <ul className="text-sm text-yellow-700 dark:text-yellow-400 list-disc list-inside space-y-1">
                      <li>Existing people will be matched by NMLS ID and updated</li>
                      <li>Fields not in the NMLS report will be preserved (social media, contact info, etc.)</li>
                      <li>New people will be created if their NMLS ID doesn't exist</li>
                      <li>A gap analysis report will be generated after import</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 5: Results */}
          {currentStep === 'results' && importResult && (
            <div className="space-y-6">
              {importResult.success ? (
                <>
                  <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                      <h4 className="font-semibold text-green-900 dark:text-green-300">
                        Import Completed Successfully!
                      </h4>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-green-50 dark:bg-green-900/20 rounded-lg shadow p-4 border border-green-200 dark:border-green-800">
                      <div className="text-2xl font-bold text-green-900 dark:text-green-300">
                        {importResult.created}
                      </div>
                      <div className="text-sm text-green-700 dark:text-green-400">People Created</div>
                    </div>
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg shadow p-4 border border-blue-200 dark:border-blue-800">
                      <div className="text-2xl font-bold text-blue-900 dark:text-blue-300">
                        {importResult.updated}
                      </div>
                      <div className="text-sm text-blue-700 dark:text-blue-400">People Updated</div>
                    </div>
                    {(importResult as any).licensesCreated !== undefined && (
                      <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg shadow p-4 border border-purple-200 dark:border-purple-800">
                        <div className="text-2xl font-bold text-purple-900 dark:text-purple-300">
                          {(importResult as any).licensesCreated || 0}
                        </div>
                        <div className="text-sm text-purple-700 dark:text-purple-400">Licenses Created</div>
                      </div>
                    )}
                    {(importResult as any).licensesUpdated !== undefined && (
                      <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-lg shadow p-4 border border-indigo-200 dark:border-indigo-800">
                        <div className="text-2xl font-bold text-indigo-900 dark:text-indigo-300">
                          {(importResult as any).licensesUpdated || 0}
                        </div>
                        <div className="text-sm text-indigo-700 dark:text-indigo-400">Licenses Updated</div>
                      </div>
                    )}
                  </div>

                  {importResult.gapAnalysis && (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="font-semibold text-gray-900 dark:text-white">
                          Gap Analysis
                        </h4>
                        <button
                          onClick={exportGapReport}
                          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-2"
                        >
                          <Download className="w-4 h-4" />
                          Export Gap Report
                        </button>
                      </div>
                      <div className="space-y-2 text-sm">
                        <p className="text-gray-600 dark:text-gray-400">
                          Total People: {importResult.gapAnalysis.totalPeople}
                        </p>
                        <p className="text-gray-600 dark:text-gray-400">
                          People with Gaps: {importResult.gapAnalysis.peopleWithGaps}
                        </p>
                        <div className="mt-4 space-y-1">
                          <p className="font-medium text-gray-900 dark:text-white">Missing Fields Summary:</p>
                          <ul className="list-disc list-inside text-gray-600 dark:text-gray-400 space-y-1">
                            <li>Email: {importResult.gapAnalysis.fieldGaps.email}</li>
                            <li>Phone: {importResult.gapAnalysis.fieldGaps.phone}</li>
                            <li>Social Media: {importResult.gapAnalysis.fieldGaps.socialMedia}</li>
                            <li>State Licenses: {importResult.gapAnalysis.fieldGaps.stateLicenses}</li>
                            <li>Role: {importResult.gapAnalysis.fieldGaps.role}</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {importResult.errors.length > 0 && (
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                      <h4 className="font-semibold text-yellow-900 dark:text-yellow-300 mb-2">
                        Warnings ({importResult.errors.length})
                      </h4>
                      <div className="space-y-1 max-h-40 overflow-y-auto">
                        {importResult.errors.map((error, idx) => (
                          <p key={idx} className="text-sm text-yellow-700 dark:text-yellow-400">
                            {error}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                    <h4 className="font-semibold text-red-900 dark:text-red-300">
                      Import Failed
                    </h4>
                  </div>
                  <div className="mt-2 space-y-1">
                    {importResult.errors.map((error, idx) => (
                      <p key={idx} className="text-sm text-red-700 dark:text-red-400">
                        {error}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            {currentStep !== 'upload' && currentStep !== 'results' && (
              <button
                onClick={handleBack}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors flex items-center gap-2"
                disabled={isImporting}
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              disabled={isImporting}
            >
              {currentStep === 'results' ? 'Close' : 'Cancel'}
            </button>
            {currentStep === 'confirm' && (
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
            {currentStep !== 'upload' && currentStep !== 'confirm' && currentStep !== 'results' && (
              <button
                onClick={handleNext}
                className="px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-2"
                disabled={isImporting}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            {currentStep === 'results' && importResult?.success && (
              <button
                onClick={() => {
                  onSuccess()
                  handleClose()
                }}
                className="px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

