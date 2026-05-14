'use client'

import { useState, useEffect } from 'react'
import { Upload, CheckCircle2, XCircle, FileX } from 'lucide-react'

interface OnboardingStepDocumentsProps {
  clientId: string | null
  data?: any
  onChange: (data: any) => void
  onNext?: () => void
}

const REQUIRED_DOCUMENTS = [
  { type: 'OPERATING_AGREEMENT_OR_BYLAWS', label: 'Operating Agreement / Bylaws' },
  { type: 'EIN_LETTER_CP575', label: 'EIN Letter (CP 575)' },
  { type: 'POLICIES_AND_PROCEDURES', label: 'Policies & Procedures' },
  { type: 'COMPENSATION_PLAN', label: 'Compensation Plans' },
  { type: 'EMPLOYMENT_AGREEMENT_SAMPLE', label: 'Employment Agreement Sample' },
  { type: 'INDEPENDENT_CONTRACTOR_AGREEMENT_SAMPLE', label: 'Independent Contractor Agreement Sample' },
  { type: 'PAST_EXAM_REPORT', label: 'Past Reports of Examinations' },
]

export default function OnboardingStepDocuments({
  clientId,
  data,
  onChange,
}: OnboardingStepDocumentsProps) {
  const [documents, setDocuments] = useState<Record<string, any>>({})
  const [notAvailable, setNotAvailable] = useState<Record<string, boolean>>({})
  const [uploading, setUploading] = useState<Record<string, boolean>>({})

  // Track if we've loaded initial data to prevent overwriting user changes
  const [hasLoadedInitialData, setHasLoadedInitialData] = useState(false)

  useEffect(() => {
    if (data && !hasLoadedInitialData) {
      // Only use provided data for initial state if we haven't loaded yet
      if (data.documents) {
        // Ensure documents is always an object, not an array
        if (Array.isArray(data.documents)) {
          const docsByType: Record<string, any> = {}
          data.documents.forEach((doc: any) => {
            if (doc.category) {
              docsByType[doc.category] = doc
            }
          })
          setDocuments(docsByType)
        } else if (typeof data.documents === 'object' && data.documents !== null) {
          setDocuments(data.documents)
        } else {
          setDocuments({})
        }
      }
      if (data.notAvailable) {
        setNotAvailable(data.notAvailable)
      } else if (data.documentsNotAvailable) {
        setNotAvailable(data.documentsNotAvailable)
      }
      setHasLoadedInitialData(true)
    } else if (clientId && !hasLoadedInitialData) {
      // Load existing documents and not available status
      Promise.all([
        fetch(`/api/clients/${clientId}/documents`).then(res => res.json()),
        fetch(`/api/clients/${clientId}/onboarding`).then(res => res.json()),
      ])
        .then(([documentsJson, onboardingJson]) => {
          const docsByType: Record<string, any> = {}
          if (documentsJson.documents && Array.isArray(documentsJson.documents)) {
            documentsJson.documents.forEach((doc: any) => {
              if (!docsByType[doc.category]) {
                docsByType[doc.category] = doc
              }
            })
            setDocuments(docsByType)
          }
          
          // Load not available status from onboarding data
          const notAvailableStatus = onboardingJson.client?.documentsNotAvailable || {}
          setNotAvailable(notAvailableStatus)
          // Pass docsByType (object) instead of documentsJson.documents (array)
          onChange({ documents: docsByType, notAvailable: notAvailableStatus })
          setHasLoadedInitialData(true)
        })
        .catch(console.error)
    }
  }, [clientId]) // Removed 'data' from dependencies to prevent overwriting user changes

  const handleFileUpload = async (docType: string, file: File) => {
    if (!clientId) {
      alert('Please complete the Overview step first to create the client.')
      return
    }

    setUploading({ ...uploading, [docType]: true })
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('category', docType) // Send original onboarding category

      const response = await fetch(`/api/clients/${clientId}/documents`, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const responseData = await response.json()
        const document = responseData.document || responseData // Handle both formats
        // Ensure documents is always an object
        const currentDocs = documents && typeof documents === 'object' && !Array.isArray(documents)
          ? documents
          : {}
        const updatedDocs = { ...currentDocs, [docType]: document }
        const updatedNotAvailable = { ...notAvailable }
        // Clear "not available" status if uploading a file
        delete updatedNotAvailable[docType]
        setDocuments(updatedDocs)
        setNotAvailable(updatedNotAvailable)
        onChange({ documents: updatedDocs, notAvailable: updatedNotAvailable })
        console.log('✅ Document uploaded successfully:', document.file_name)
      } else {
        let errorMessage = 'Failed to upload document. Please try again.'
        try {
          const errorData = await response.json()
          console.error('❌ Upload failed:', errorData)
          
          // Show more specific error messages
          if (errorData.error) {
            errorMessage = errorData.error
            if (errorData.details) {
              errorMessage += `\n\n${errorData.details}`
            }
            if (errorData.hint) {
              errorMessage += `\n\nHint: ${errorData.hint}`
            }
          }
        } catch (parseError) {
          // If JSON parsing fails, get text response
          const textError = await response.text()
          console.error('❌ Upload error response (text):', textError)
          errorMessage = `Failed to upload document: ${response.status} ${response.statusText}`
        }
        alert(errorMessage)
      }
    } catch (error) {
      console.error('Error uploading document:', error)
      alert('Failed to upload document. Please try again.')
    } finally {
      setUploading({ ...uploading, [docType]: false })
    }
  }

  const handleFileSelect = (docType: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleFileUpload(docType, file)
    }
  }

  const handleNotAvailable = (docType: string) => {
    try {
      const updatedNotAvailable = { ...notAvailable, [docType]: true }
      // Ensure documents is always an object
      const updatedDocs = documents && typeof documents === 'object' && !Array.isArray(documents) 
        ? { ...documents } 
        : {}
      // Remove uploaded document if marking as not available
      delete updatedDocs[docType]
      setNotAvailable(updatedNotAvailable)
      setDocuments(updatedDocs)
      onChange({ documents: updatedDocs, notAvailable: updatedNotAvailable })
    } catch (error) {
      console.error('Error handling not available toggle:', error)
      alert('Failed to update document status. Please try again.')
    }
  }

  const handleClearNotAvailable = (docType: string) => {
    try {
      const updatedNotAvailable = { ...notAvailable }
      delete updatedNotAvailable[docType]
      setNotAvailable(updatedNotAvailable)
      // Ensure documents is always an object
      const safeDocuments = documents && typeof documents === 'object' && !Array.isArray(documents)
        ? documents
        : {}
      onChange({ documents: safeDocuments, notAvailable: updatedNotAvailable })
    } catch (error) {
      console.error('Error clearing not available status:', error)
      alert('Failed to update document status. Please try again.')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Required Documents
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Upload the following required documents. All documents are required to complete onboarding.
        </p>
      </div>

      <div className="space-y-4">
        {REQUIRED_DOCUMENTS.map((doc) => {
          const isUploaded = !!documents[doc.type]
          const isNotAvailable = !!notAvailable[doc.type]
          const isUploading = uploading[doc.type]
          const isComplete = isUploaded || isNotAvailable

          return (
            <div
              key={doc.type}
              className={`p-4 border-2 rounded-lg ${
                isComplete
                  ? isUploaded
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                    : 'border-orange-500 bg-orange-50 dark:bg-orange-900/20'
                  : 'border-gray-200 dark:border-gray-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {isUploaded ? (
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                  ) : isNotAvailable ? (
                    <FileX className="w-5 h-5 text-orange-500" />
                  ) : (
                    <XCircle className="w-5 h-5 text-gray-400" />
                  )}
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white">
                      {doc.label}
                    </div>
                    {isUploaded && (
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {documents[doc.type].file_name}
                      </div>
                    )}
                    {isNotAvailable && (
                      <div className="text-sm text-orange-600 dark:text-orange-400">
                        Marked as "Do Not Have"
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {!isUploaded && (
                    <label className="flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                      <Upload className="w-4 h-4" />
                      <span>Upload</span>
                      <input
                        type="file"
                        onChange={(e) => handleFileSelect(doc.type, e)}
                        disabled={isUploading}
                        className="hidden"
                        accept=".pdf,.doc,.docx,.xls,.xlsx"
                      />
                    </label>
                  )}
                  {isUploaded && (
                    <label className="flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                      <Upload className="w-4 h-4" />
                      <span>Replace</span>
                      <input
                        type="file"
                        onChange={(e) => handleFileSelect(doc.type, e)}
                        disabled={isUploading}
                        className="hidden"
                        accept=".pdf,.doc,.docx,.xls,.xlsx"
                      />
                    </label>
                  )}
                  {!isUploaded && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">Not Available</span>
                      <button
                        onClick={() => {
                          if (isNotAvailable) {
                            handleClearNotAvailable(doc.type)
                          } else {
                            handleNotAvailable(doc.type)
                          }
                        }}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 ${
                          isNotAvailable
                            ? 'bg-orange-500'
                            : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                        aria-label="Toggle not available"
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            isNotAvailable ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                  )}
                </div>
              </div>
              {isUploading && (
                <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                  Uploading...
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

