'use client'

import { useState, useCallback, useRef } from 'react'
import {
  Upload,
  FileText,
  CheckCircle,
  AlertCircle,
  Clock,
  RefreshCw,
} from 'lucide-react'

// ─── Types ──────────────────────────────────────────────────────────────────────

interface NMLSImportUploaderProps {
  clientId: string | null
}

interface PresignResponse {
  upload_url: string
  import_log_id: string
}

interface ConfirmResponse {
  status: string
  import_log_id: string
}

type ReportType =
  | 'company_branch_roster'
  | 'company_branch_license_items'
  | 'individual_roster'
  | 'individual_active_license_items'

interface ReportOption {
  value: ReportType
  label: string
  description: string
}

const REPORT_OPTIONS: ReportOption[] = [
  {
    value: 'company_branch_roster',
    label: 'Company/Branch Roster',
    description: 'Company and branch entity roster from NMLS',
  },
  {
    value: 'company_branch_license_items',
    label: 'Company/Branch License Items',
    description: 'License items for company and branch entities',
  },
  {
    value: 'individual_roster',
    label: 'Individual Roster',
    description: 'Individual MLO roster from NMLS',
  },
  {
    value: 'individual_active_license_items',
    label: 'Individual Active License Items',
    description: 'Active license items for individual MLOs',
  },
]

type UploadStep = 'select-type' | 'choose-file' | 'uploading' | 'result'

// ─── Component ──────────────────────────────────────────────────────────────────

export default function NMLSImportUploader({ clientId }: NMLSImportUploaderProps) {
  const [step, setStep] = useState<UploadStep>('select-type')
  const [reportType, setReportType] = useState<ReportType | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [fileHash, setFileHash] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<string>('')
  const [importLogId, setImportLogId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragOver, setIsDragOver] = useState(false)

  const computeHash = useCallback(async (f: File): Promise<string> => {
    const buffer = await f.arrayBuffer()
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
  }, [])

  const handleFileSelect = useCallback(
    async (selectedFile: File) => {
      if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
        setError('Only .csv files are accepted')
        return
      }
      setError(null)
      setFile(selectedFile)
      const hash = await computeHash(selectedFile)
      setFileHash(hash)
      setStep('choose-file')
    },
    [computeHash]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(false)
      const droppedFile = e.dataTransfer.files[0]
      if (droppedFile) {
        handleFileSelect(droppedFile)
      }
    },
    [handleFileSelect]
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = e.target.files?.[0]
      if (selectedFile) {
        handleFileSelect(selectedFile)
      }
    },
    [handleFileSelect]
  )

  const handleUpload = useCallback(async () => {
    if (!file || !reportType || !clientId) return

    setUploading(true)
    setError(null)
    setStep('uploading')

    try {
      // Step 1: Get presigned URL
      setUploadProgress('Requesting upload URL...')
      const presignRes = await fetch('/api/nmls/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: clientId,
          filename: file.name,
          content_type: 'text/csv',
          report_type: reportType,
          file_hash: fileHash,
        }),
      })

      if (!presignRes.ok) {
        const errBody = await presignRes.json().catch(() => ({}))
        throw new Error(errBody.error || `Presign failed (${presignRes.status})`)
      }

      const presignData: PresignResponse = await presignRes.json()

      // Step 2: Upload file directly to S3
      setUploadProgress('Uploading file to storage...')
      const uploadRes = await fetch(presignData.upload_url, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': 'text/csv' },
      })

      if (!uploadRes.ok) {
        throw new Error(`S3 upload failed (${uploadRes.status})`)
      }

      // Step 3: Confirm upload
      setUploadProgress('Confirming upload...')
      const confirmRes = await fetch('/api/nmls/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ import_log_id: presignData.import_log_id }),
      })

      if (!confirmRes.ok) {
        const errBody = await confirmRes.json().catch(() => ({}))
        throw new Error(errBody.error || `Confirm failed (${confirmRes.status})`)
      }

      // Step 4: Success
      setImportLogId(presignData.import_log_id)
      setStep('result')
    } catch (err: any) {
      setError(err.message || 'Upload failed')
      setStep('choose-file')
    } finally {
      setUploading(false)
      setUploadProgress('')
    }
  }, [file, reportType, clientId, fileHash])

  const handleReset = useCallback(() => {
    setStep('select-type')
    setReportType(null)
    setFile(null)
    setFileHash(null)
    setImportLogId(null)
    setError(null)
    setUploading(false)
    setUploadProgress('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [])

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  if (!clientId) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 p-8">
        <div className="text-center text-slate-500">
          <Upload size={32} className="mx-auto mb-3 text-slate-300" />
          <p className="text-sm">Select a client above to upload NMLS reports.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#1B3A5C]">Upload NMLS Report</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Import CSV exports from the NMLS system
          </p>
        </div>
        {step !== 'select-type' && step !== 'uploading' && (
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
          >
            <RefreshCw size={14} />
            Start Over
          </button>
        )}
      </div>

      {/* Step Indicator */}
      <div className="px-6 pt-4 pb-2">
        <div className="flex items-center gap-2">
          {(['select-type', 'choose-file', 'uploading', 'result'] as UploadStep[]).map(
            (s, i) => {
              const labels = ['Report Type', 'Choose File', 'Upload', 'Result']
              const isActive = step === s
              const stepIndex = ['select-type', 'choose-file', 'uploading', 'result'].indexOf(step)
              const isPast = i < stepIndex

              return (
                <div key={s} className="flex items-center gap-2">
                  {i > 0 && (
                    <div
                      className={`w-8 h-px ${isPast || isActive ? 'bg-[#2563EB]' : 'bg-slate-200'}`}
                    />
                  )}
                  <div className="flex items-center gap-1.5">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                        isPast
                          ? 'bg-[#28A745] text-white'
                          : isActive
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isPast ? (
                        <CheckCircle size={14} />
                      ) : (
                        i + 1
                      )}
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        isActive ? 'text-[#2563EB]' : isPast ? 'text-[#28A745]' : 'text-slate-400'
                      }`}
                    >
                      {labels[i]}
                    </span>
                  </div>
                </div>
              )
            }
          )}
        </div>
      </div>

      {/* Content */}
      <div className="px-6 py-4">
        {/* Error Banner */}
        {error && (
          <div className="mb-4 flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-[#DC3545]">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {/* Step 1: Select Report Type */}
        {step === 'select-type' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {REPORT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  setReportType(opt.value)
                  setStep('choose-file')
                }}
                className={`text-left p-4 rounded-lg border-2 transition-all ${
                  reportType === opt.value
                    ? 'border-[#2563EB] bg-blue-50'
                    : 'border-slate-200 hover:border-[#4BACC6] hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                      reportType === opt.value ? 'border-[#2563EB]' : 'border-slate-300'
                    }`}
                  >
                    {reportType === opt.value && (
                      <div className="w-2 h-2 rounded-full bg-[#2563EB]" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">{opt.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{opt.description}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Step 2: Choose File */}
        {step === 'choose-file' && (
          <div>
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all ${
                isDragOver
                  ? 'border-[#2563EB] bg-blue-50'
                  : file
                    ? 'border-[#28A745] bg-green-50'
                    : 'border-slate-300 hover:border-[#4BACC6] hover:bg-slate-50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleInputChange}
                className="hidden"
              />
              {file ? (
                <div className="flex flex-col items-center gap-2">
                  <FileText size={32} className="text-[#28A745]" />
                  <p className="text-sm font-medium text-[#0F172A]">{file.name}</p>
                  <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
                  {fileHash && (
                    <p className="text-xs text-slate-400 font-mono">
                      SHA-256: {fileHash.substring(0, 16)}...
                    </p>
                  )}
                  <p className="text-xs text-[#4BACC6] mt-1">Click or drop to replace</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <Upload size={32} className="text-slate-400" />
                  <p className="text-sm font-medium text-slate-600">
                    Drop CSV file here or click to browse
                  </p>
                  <p className="text-xs text-slate-400">Only .csv files are accepted</p>
                </div>
              )}
            </div>

            {file && (
              <div className="mt-4 flex justify-end">
                <button
                  onClick={handleUpload}
                  disabled={uploading}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Upload size={16} />
                  Upload & Process
                </button>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Uploading */}
        {step === 'uploading' && (
          <div className="flex flex-col items-center gap-4 py-8">
            <div className="animate-spin">
              <RefreshCw size={32} className="text-[#2563EB]" />
            </div>
            <p className="text-sm font-medium text-[#0F172A]">{uploadProgress}</p>
            <p className="text-xs text-slate-500">Please do not close this page</p>
          </div>
        )}

        {/* Step 4: Result */}
        {step === 'result' && (
          <div className="flex flex-col items-center gap-4 py-8">
            <CheckCircle size={40} className="text-[#28A745]" />
            <div className="text-center">
              <p className="text-sm font-medium text-[#0F172A]">Upload Complete</p>
              <p className="text-xs text-slate-500 mt-1">
                Import ID:{' '}
                <span className="font-mono text-[#1B3A5C]">{importLogId}</span>
              </p>
            </div>
            <p className="text-sm text-slate-600 text-center max-w-md">
              Processing started. Results will appear in import history below.
            </p>
            <button
              onClick={handleReset}
              className="mt-2 flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <Upload size={14} />
              Upload Another Report
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
