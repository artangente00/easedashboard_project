'use client'

import { useState, useEffect, useRef } from 'react'
import { Plus, Edit, X, Trash2, ChevronRight, Loader2, Upload, Image as ImageIcon } from 'lucide-react'
import FileTypeIcon from '@/components/shared/FileTypeIcon'
import { useAuth } from '@/context/AuthContext'
import ClientTabHeader from './ClientTabHeader'

interface BrandingDBAsViewProps {
  clientId: string
}

interface BrandingData {
  id: string
  legalName: string | null
  primaryDba: string | null
  primaryWebsite: string | null
  primaryLogoUrl: string | null
  dbas: DBA[]
}

interface DBA {
  id: string
  dbaName: string
  nmlsId: string | null
  logoUrl: string | null
  stateJurisdictions: string[]
  isPrimary: boolean
  isActive: boolean
  notes: string | null
  brandingAssets: BrandingAssets | null
}

interface BrandingAssets {
  styleGuideUrl: string | null
  letterheadUrl: string | null
  brandFolderUrl: string | null
  notes: string | null
}

// US States for jurisdiction selection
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

export default function BrandingDBAsView({ clientId }: BrandingDBAsViewProps) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  const [branding, setBranding] = useState<BrandingData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  
  // Primary branding modal
  const [showEditBrandingModal, setShowEditBrandingModal] = useState(false)
  const [brandingFormData, setBrandingFormData] = useState({
    legalName: '',
    primaryDba: '',
    primaryWebsite: '',
    primaryLogoUrl: '',
  })
  
  // DBA modal
  const [showAddDBAModal, setShowAddDBAModal] = useState(false)
  const [editingDBA, setEditingDBA] = useState<DBA | null>(null)
  const [dbaFormData, setDbaFormData] = useState({
    dbaName: '',
    nmlsId: '',
    logoUrl: '',
    stateJurisdictions: [] as string[],
    isPrimary: false,
    isActive: true,
    notes: '',
  })
  
  const [uploadingDbaLogo, setUploadingDbaLogo] = useState(false)
  const dbaLogoFileInputRef = useRef<HTMLInputElement>(null)
  
  // Branding assets modal
  const [showAssetsModal, setShowAssetsModal] = useState(false)
  const [selectedDBAForAssets, setSelectedDBAForAssets] = useState<DBA | null>(null)
  const [assetsFormData, setAssetsFormData] = useState({
    styleGuideUrl: '',
    letterheadUrl: '',
    brandFolderUrl: '',
    notes: '',
  })
  const [assetFileNames, setAssetFileNames] = useState({
    styleGuide: '',
    letterhead: '',
    brandFolder: '',
  })
  
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const logoFileInputRef = useRef<HTMLInputElement>(null)
  
  // Branding assets file upload refs and state
  const styleGuideFileInputRef = useRef<HTMLInputElement>(null)
  const letterheadFileInputRef = useRef<HTMLInputElement>(null)
  const brandFolderFileInputRef = useRef<HTMLInputElement>(null)
  const [uploadingStyleGuide, setUploadingStyleGuide] = useState(false)
  const [uploadingLetterhead, setUploadingLetterhead] = useState(false)
  const [uploadingBrandFolder, setUploadingBrandFolder] = useState(false)

  useEffect(() => {
    fetchBranding()
  }, [clientId])

  const fetchBranding = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch(`/api/clients/${clientId}/branding`)
      if (response.ok) {
        const data = await response.json()
        setBranding(data)
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('Failed to fetch branding:', errorData)

        if (response.status === 503 || errorData.error?.includes('migration')) {
          setBranding({
            id: '',
            legalName: null,
            primaryDba: null,
            primaryWebsite: null,
            primaryLogoUrl: null,
            dbas: [],
          })
        } else {
          setError('Unable to load branding data')
          setBranding(null)
        }
      }
    } catch (error) {
      console.error('Error fetching branding:', error)
      setError('Unable to load branding data')
      setBranding({
        id: '',
        legalName: null,
        primaryDba: null,
        primaryWebsite: null,
        primaryLogoUrl: null,
        dbas: [],
      })
    } finally {
      setLoading(false)
    }
  }

  const handleEditBranding = () => {
    if (branding) {
      setBrandingFormData({
        legalName: branding.legalName || '',
        primaryDba: branding.primaryDba || '',
        primaryWebsite: branding.primaryWebsite || '',
        primaryLogoUrl: branding.primaryLogoUrl || '',
      })
      setShowEditBrandingModal(true)
    }
  }

  const handleSaveBranding = async () => {
    try {
      setSaving(true)
      const response = await fetch(`/api/clients/${clientId}/branding`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(brandingFormData),
      })
      if (response.ok) {
        await fetchBranding()
        setShowEditBrandingModal(false)
        // Reset form data to current branding after save
        if (branding) {
          setBrandingFormData({
            legalName: branding.legalName || '',
            primaryDba: branding.primaryDba || '',
            primaryWebsite: branding.primaryWebsite || '',
            primaryLogoUrl: branding.primaryLogoUrl || '',
          })
        }
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to save branding')
      }
    } catch (error) {
      console.error('Error saving branding:', error)
      alert('Failed to save branding')
    } finally {
      setSaving(false)
    }
  }

  const handleAddDBA = () => {
    setEditingDBA(null)
    setDbaFormData({
      dbaName: '',
      nmlsId: '',
      logoUrl: '',
      stateJurisdictions: [],
      isPrimary: false,
      isActive: true,
      notes: '',
    })
    setShowAddDBAModal(true)
  }

  const handleEditDBA = (dba: DBA) => {
    setEditingDBA(dba)
    setDbaFormData({
      dbaName: dba.dbaName,
      nmlsId: dba.nmlsId || '',
      logoUrl: dba.logoUrl || '',
      stateJurisdictions: dba.stateJurisdictions || [],
      isPrimary: dba.isPrimary,
      isActive: dba.isActive,
      notes: dba.notes || '',
    })
    setShowAddDBAModal(true)
  }

  const handleSaveDBA = async () => {
    if (!dbaFormData.dbaName.trim()) {
      alert('DBA Name is required')
      return
    }

    try {
      setSaving(true)
      if (editingDBA) {
        const response = await fetch(`/api/clients/${clientId}/dbas/${editingDBA.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(dbaFormData),
        })
        if (response.ok) {
          await fetchBranding()
          setShowAddDBAModal(false)
          setEditingDBA(null)
        } else {
          const error = await response.json()
          alert(error.error || 'Failed to update DBA')
        }
      } else {
        const response = await fetch(`/api/clients/${clientId}/dbas`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(dbaFormData),
        })
        if (response.ok) {
          await fetchBranding()
          setShowAddDBAModal(false)
        } else {
          const error = await response.json()
          alert(error.error || 'Failed to create DBA')
        }
      }
    } catch (error) {
      console.error('Error saving DBA:', error)
      alert('Failed to save DBA')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteDBA = async (dbaId: string) => {
    if (!confirm('Are you sure you want to delete this DBA?')) return

    try {
      const response = await fetch(`/api/clients/${clientId}/dbas/${dbaId}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        await fetchBranding()
      } else {
        alert('Failed to delete DBA')
      }
    } catch (error) {
      console.error('Error deleting DBA:', error)
      alert('Failed to delete DBA')
    }
  }

  const handleEditAssets = (dba: DBA) => {
    setSelectedDBAForAssets(dba)
    setAssetsFormData({
      styleGuideUrl: dba.brandingAssets?.styleGuideUrl || '',
      letterheadUrl: dba.brandingAssets?.letterheadUrl || '',
      brandFolderUrl: dba.brandingAssets?.brandFolderUrl || '',
      notes: dba.brandingAssets?.notes || '',
    })
    // Extract filenames from URLs
    setAssetFileNames({
      styleGuide: getFileNameFromUrl(dba.brandingAssets?.styleGuideUrl || '') || '',
      letterhead: getFileNameFromUrl(dba.brandingAssets?.letterheadUrl || '') || '',
      brandFolder: getFileNameFromUrl(dba.brandingAssets?.brandFolderUrl || '') || '',
    })
    setShowAssetsModal(true)
  }

  const handleSaveAssets = async () => {
    if (!selectedDBAForAssets) return

    try {
      setSaving(true)
      const response = await fetch(`/api/clients/${clientId}/dbas/${selectedDBAForAssets.id}/assets`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          styleGuideUrl: assetsFormData.styleGuideUrl,
          letterheadUrl: assetsFormData.letterheadUrl,
          brandFolderUrl: assetsFormData.brandFolderUrl,
          notes: assetsFormData.notes,
        }),
      })
      if (response.ok) {
        await fetchBranding()
        setShowAssetsModal(false)
        setSelectedDBAForAssets(null)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to save branding assets')
      }
    } catch (error) {
      console.error('Error saving assets:', error)
      alert('Failed to save branding assets')
    } finally {
      setSaving(false)
    }
  }

  const handleAssetFileSelect = (assetType: 'styleGuide' | 'letterhead' | 'brandFolder') => {
    if (assetType === 'styleGuide') {
      styleGuideFileInputRef.current?.click()
    } else if (assetType === 'letterhead') {
      letterheadFileInputRef.current?.click()
    } else if (assetType === 'brandFolder') {
      brandFolderFileInputRef.current?.click()
    }
  }

  const handleAssetFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    assetType: 'styleGuide' | 'letterhead' | 'brandFolder'
  ) => {
    const file = e.target.files?.[0]
    if (!file || !selectedDBAForAssets) return

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      alert('File size too large. Maximum size is 10MB.')
      e.target.value = ''
      return
    }

    const setUploading = (value: boolean) => {
      if (assetType === 'styleGuide') {
        setUploadingStyleGuide(value)
      } else if (assetType === 'letterhead') {
        setUploadingLetterhead(value)
      } else if (assetType === 'brandFolder') {
        setUploadingBrandFolder(value)
      }
    }

    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('assetType', assetType)

      const response = await fetch(`/api/clients/${clientId}/dbas/${selectedDBAForAssets.id}/assets/upload`, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        // Update the form data with the new URL
        const urlField = assetType === 'styleGuide' ? 'styleGuideUrl' : assetType === 'letterhead' ? 'letterheadUrl' : 'brandFolderUrl'
        const fileNameField = assetType === 'styleGuide' ? 'styleGuide' : assetType === 'letterhead' ? 'letterhead' : 'brandFolder'
        setAssetsFormData({
          ...assetsFormData,
          [urlField]: data.url,
        })
        setAssetFileNames({
          ...assetFileNames,
          [fileNameField]: data.fileName || file.name,
        })
        // Refresh branding data
        await fetchBranding()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to upload file')
      }
    } catch (error) {
      console.error('Error uploading asset:', error)
      alert('Failed to upload file')
    } finally {
      setUploading(false)
      // Reset file input
      e.target.value = ''
    }
  }

  const toggleStateJurisdiction = (stateCode: string) => {
    const current = dbaFormData.stateJurisdictions
    if (current.includes(stateCode)) {
      setDbaFormData({
        ...dbaFormData,
        stateJurisdictions: current.filter(s => s !== stateCode),
      })
    } else {
      setDbaFormData({
        ...dbaFormData,
        stateJurisdictions: [...current, stateCode],
      })
    }
  }

  // Helper function to extract filename from URL
  const getFileNameFromUrl = (url: string | null | undefined): string | null => {
    if (!url) return null
    try {
      const urlObj = new URL(url)
      const pathname = urlObj.pathname
      const fileName = pathname.split('/').pop() || pathname
      return fileName.includes('.') ? fileName : null
    } catch {
      // If URL parsing fails, try to extract from path
      const parts = url.split('/')
      const fileName = parts[parts.length - 1] ?? ''
      return fileName.includes('.') ? fileName : null
    }
  }

  const handleLogoFileSelect = () => {
    logoFileInputRef.current?.click()
  }

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
    if (!allowedTypes.includes(file.type)) {
      alert('Invalid file type. Only image files (JPEG, PNG, GIF, WebP, SVG) are allowed.')
      return
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024 // 5MB
    if (file.size > maxSize) {
      alert('File size too large. Maximum size is 5MB.')
      return
    }

    try {
      setUploadingLogo(true)
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch(`/api/clients/${clientId}/branding/logo`, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        // Update the branding form data with the new logo URL
        setBrandingFormData({
          ...brandingFormData,
          primaryLogoUrl: data.logoUrl,
        })
        // Refresh branding data
        await fetchBranding()
        // If edit modal is open, update the form there too
        if (showEditBrandingModal) {
          setBrandingFormData(prev => ({
            ...prev,
            primaryLogoUrl: data.logoUrl,
          }))
        }
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to upload logo')
      }
    } catch (error) {
      console.error('Error uploading logo:', error)
      alert('Failed to upload logo')
    } finally {
      setUploadingLogo(false)
      // Reset file input
      if (logoFileInputRef.current) {
        logoFileInputRef.current.value = ''
      }
    }
  }

  const handleDbaLogoFileSelect = () => {
    dbaLogoFileInputRef.current?.click()
  }

  const handleDbaLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
    if (!allowedTypes.includes(file.type)) {
      alert('Invalid file type. Only image files (JPEG, PNG, GIF, WebP, SVG) are allowed.')
      return
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024 // 5MB
    if (file.size > maxSize) {
      alert('File size too large. Maximum size is 5MB.')
      return
    }

    // Need a DBA ID to upload - if editing, use that, otherwise we'll need to create DBA first
    if (!editingDBA) {
      alert('Please save the DBA first, then you can upload a logo.')
      return
    }

    try {
      setUploadingDbaLogo(true)
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch(`/api/clients/${clientId}/dbas/${editingDBA.id}/logo`, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        // Update the DBA form data with the new logo URL
        setDbaFormData({
          ...dbaFormData,
          logoUrl: data.logoUrl,
        })
        // Refresh branding data
        await fetchBranding()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to upload logo')
      }
    } catch (error) {
      console.error('Error uploading DBA logo:', error)
      alert('Failed to upload logo')
    } finally {
      setUploadingDbaLogo(false)
      // Reset file input
      if (dbaLogoFileInputRef.current) {
        dbaLogoFileInputRef.current.value = ''
      }
    }
  }

  if (loading) {
    return (
      <div className="w-full">
        <ClientTabHeader
          title="Branding & DBAs"
          subtitle="Manage branding and DBA information for this client"
        />
        <div style={{ padding: 24 }}>
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-12 h-12 animate-spin text-[#035F9E] mb-4" />
            <p className="text-gray-600 dark:text-gray-400">Loading branding data...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error || !branding) {
    return (
      <div className="w-full">
        <ClientTabHeader
          title="Branding & DBAs"
          subtitle="Manage branding and DBA information for this client"
        />
        <div style={{ padding: 24 }}>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8">
            <div className="flex flex-col items-center justify-center">
              <ImageIcon className="w-12 h-12 text-gray-400 mb-4" />
              <p className="text-gray-600 dark:text-gray-400 mb-4">{error || 'Unable to load branding data'}</p>
              <button
                onClick={fetchBranding}
                className="px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      <ClientTabHeader
        title="Branding & DBAs"
        subtitle="Manage branding and DBA information for this client"
      />
      <div style={{ padding: 24 }} className="space-y-6">

      {/* Primary Branding Card */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Primary Branding</h3>
          {!isClientViewer && (
            <button
              onClick={handleEditBranding}
              className="flex items-center gap-1 text-[#3b82f6] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
            >
              <span>Edit Branding</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Legal Name</label>
            <p className="text-sm font-semibold text-gray-900 dark:text-white mt-1">
              {branding.legalName || '-'}
            </p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Primary DBA</label>
            <p className="text-sm font-semibold text-gray-900 dark:text-white mt-1">
              {branding.primaryDba || '-'}
            </p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Primary Website</label>
            <p className="text-sm font-semibold text-gray-900 dark:text-white mt-1">
              {branding.primaryWebsite ? (
                <a href={branding.primaryWebsite} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                  {branding.primaryWebsite}
                </a>
              ) : '-'}
            </p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Primary Logo</label>
            <div className="mt-1">
              {branding.primaryLogoUrl ? (
                <div className="flex items-center gap-3">
                  <img src={branding.primaryLogoUrl} alt="Logo" className="h-12 w-auto object-contain border border-gray-200 dark:border-gray-700 rounded" />
                  {!isClientViewer && (
                    <button
                      onClick={handleLogoFileSelect}
                      disabled={uploadingLogo}
                      className="flex items-center gap-2 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {uploadingLogo ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4" />
                          <span>Replace</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              ) : (
                !isClientViewer && (
                  <button
                    onClick={handleLogoFileSelect}
                    disabled={uploadingLogo}
                    className="flex items-center gap-2 px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploadingLogo ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <ImageIcon className="w-4 h-4" />
                        <span>Upload Logo</span>
                      </>
                    )}
                  </button>
                )
              )}
              {!isClientViewer && (
                <input
                  ref={logoFileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/svg+xml"
                  onChange={handleLogoFileChange}
                  className="hidden"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* DBAs / Trade Names Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">DBAs / Trade Names</h3>
            {!isClientViewer && (
              <button
                onClick={handleAddDBA}
                className="flex items-center gap-2 bg-[#3b82f6] hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <Plus className="w-5 h-5" />
                <span>Add DBA</span>
              </button>
            )}
          </div>
        </div>
        <div className="overflow-x-auto">
          {branding.dbas.length === 0 ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              No DBAs found. Click "Add DBA" to create one.
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Logo</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">DBA Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">NMLS ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">State / Jurisdiction</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Primary?</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Active?</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Notes</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {branding.dbas.map((dba) => (
                  <tr key={dba.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      {dba.logoUrl ? (
                        <img src={dba.logoUrl} alt={`${dba.dbaName} logo`} className="h-10 w-auto object-contain" />
                      ) : (
                        <span className="text-xs text-gray-400 dark:text-gray-500">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {dba.dbaName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {dba.nmlsId || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                      {dba.stateJurisdictions.length > 0 ? dba.stateJurisdictions.join(', ') : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        dba.isPrimary 
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400' 
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                      }`}>
                        {dba.isPrimary ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        dba.isActive 
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400' 
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                      }`}>
                        {dba.isActive ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                      {dba.notes || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {!isClientViewer && (
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleEditDBA(dba)}
                            className="flex items-center gap-1 text-[#3b82f6] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                          >
                            <span>Edit</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEditAssets(dba)}
                            className="text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                          >
                            Assets
                          </button>
                          <button
                            onClick={() => handleDeleteDBA(dba.id)}
                            className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Edit Branding Modal */}
      {showEditBrandingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Edit Branding</h3>
                <button
                  onClick={() => setShowEditBrandingModal(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Legal Name
                </label>
                <input
                  type="text"
                  value={brandingFormData.legalName}
                  onChange={(e) => setBrandingFormData({ ...brandingFormData, legalName: e.target.value })}
                  readOnly={isClientViewer}
                  disabled={isClientViewer}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Primary DBA
                </label>
                <input
                  type="text"
                  value={brandingFormData.primaryDba}
                  onChange={(e) => setBrandingFormData({ ...brandingFormData, primaryDba: e.target.value })}
                  readOnly={isClientViewer}
                  disabled={isClientViewer}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Primary Website
                </label>
                <input
                  type="url"
                  value={brandingFormData.primaryWebsite}
                  onChange={(e) => setBrandingFormData({ ...brandingFormData, primaryWebsite: e.target.value })}
                  readOnly={isClientViewer}
                  disabled={isClientViewer}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="https://example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Primary Logo
                </label>
                <div className="space-y-2">
                  {brandingFormData.primaryLogoUrl ? (
                    <div className="flex items-center gap-3">
                      <img src={brandingFormData.primaryLogoUrl} alt="Logo" className="h-16 w-auto object-contain border border-gray-200 dark:border-gray-700 rounded" />
                      {!isClientViewer && (
                        <button
                          onClick={handleLogoFileSelect}
                          disabled={uploadingLogo}
                          className="flex items-center gap-2 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {uploadingLogo ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-4 h-4" />
                              <span>Replace Logo</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  ) : (
                    !isClientViewer && (
                      <button
                        type="button"
                        onClick={handleLogoFileSelect}
                        disabled={uploadingLogo}
                        className="flex items-center gap-2 px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {uploadingLogo ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <ImageIcon className="w-4 h-4" />
                            <span>Upload Logo</span>
                          </>
                        )}
                      </button>
                    )
                  )}
                  {!isClientViewer && (
                    <input
                      ref={logoFileInputRef}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/svg+xml"
                      onChange={handleLogoFileChange}
                      className="hidden"
                    />
                  )}
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Supported formats: JPEG, PNG, GIF, WebP, SVG. Max size: 5MB
                  </p>
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
              <button
                onClick={() => setShowEditBrandingModal(false)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                {isClientViewer ? 'Close' : 'Cancel'}
              </button>
              {!isClientViewer && (
                <button
                  onClick={handleSaveBranding}
                  disabled={saving}
                  className="px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Branding
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit DBA Modal */}
      {showAddDBAModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {editingDBA ? 'Edit DBA' : 'Add DBA'}
                </h3>
                <button
                  onClick={() => setShowAddDBAModal(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  DBA Name *
                </label>
                <input
                  type="text"
                  value={dbaFormData.dbaName}
                  onChange={(e) => setDbaFormData({ ...dbaFormData, dbaName: e.target.value })}
                  readOnly={isClientViewer}
                  disabled={isClientViewer}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  NMLS ID
                </label>
                <input
                  type="text"
                  value={dbaFormData.nmlsId}
                  onChange={(e) => setDbaFormData({ ...dbaFormData, nmlsId: e.target.value })}
                  readOnly={isClientViewer}
                  disabled={isClientViewer}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  DBA Logo
                </label>
                <div className="space-y-2">
                  {dbaFormData.logoUrl ? (
                    <div className="flex items-center gap-3">
                      <img src={dbaFormData.logoUrl} alt="DBA Logo" className="h-16 w-auto object-contain border border-gray-200 dark:border-gray-700 rounded" />
                      {!isClientViewer && (
                        <button
                          type="button"
                          onClick={handleDbaLogoFileSelect}
                          disabled={uploadingDbaLogo || !editingDBA}
                          className="flex items-center gap-2 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {uploadingDbaLogo ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-4 h-4" />
                              <span>Replace Logo</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  ) : (
                    !isClientViewer && (
                      <button
                        type="button"
                        onClick={handleDbaLogoFileSelect}
                        disabled={uploadingDbaLogo || !editingDBA}
                        className="flex items-center gap-2 px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {uploadingDbaLogo ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <ImageIcon className="w-4 h-4" />
                            <span>{editingDBA ? 'Upload Logo' : 'Save DBA first to upload logo'}</span>
                          </>
                        )}
                      </button>
                    )
                  )}
                  {!isClientViewer && (
                    <input
                      ref={dbaLogoFileInputRef}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/svg+xml"
                      onChange={handleDbaLogoFileChange}
                      className="hidden"
                    />
                  )}
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Supported formats: JPEG, PNG, GIF, WebP, SVG. Max size: 5MB
                  </p>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  State / Jurisdiction
                </label>
                <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-3 max-h-48 overflow-y-auto">
                  <div className="grid grid-cols-3 gap-2">
                    {US_STATES.map((state) => (
                      <label key={state.code} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={dbaFormData.stateJurisdictions.includes(state.code)}
                          onChange={() => toggleStateJurisdiction(state.code)}
                          disabled={isClientViewer}
                          className="rounded border-gray-300 text-[#3b82f6] focus:ring-[#3b82f6]"
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          {state.code} - {state.name}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dbaFormData.isPrimary}
                    onChange={(e) => setDbaFormData({ ...dbaFormData, isPrimary: e.target.checked })}
                    disabled={isClientViewer}
                    className="rounded border-gray-300 text-[#3b82f6] focus:ring-[#3b82f6]"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Primary?</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dbaFormData.isActive}
                    onChange={(e) => setDbaFormData({ ...dbaFormData, isActive: e.target.checked })}
                    disabled={isClientViewer}
                    className="rounded border-gray-300 text-[#3b82f6] focus:ring-[#3b82f6]"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Active?</span>
                </label>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Notes
                </label>
                <textarea
                  value={dbaFormData.notes}
                  onChange={(e) => setDbaFormData({ ...dbaFormData, notes: e.target.value })}
                  readOnly={isClientViewer}
                  disabled={isClientViewer}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
              <button
                onClick={() => setShowAddDBAModal(false)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                {isClientViewer ? 'Close' : 'Cancel'}
              </button>
              {!isClientViewer && (
                <button
                  onClick={handleSaveDBA}
                  disabled={saving}
                  className="px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingDBA ? 'Update DBA' : 'Add DBA'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Branding Assets Modal */}
      {showAssetsModal && selectedDBAForAssets && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  Branding Assets - {selectedDBAForAssets.dbaName}
                </h3>
                <button
                  onClick={() => setShowAssetsModal(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Style Guide
                </label>
                <div className="space-y-2">
                  {assetsFormData.styleGuideUrl ? (
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="flex-shrink-0">
                          <FileTypeIcon 
                            fileName={assetFileNames.styleGuide || getFileNameFromUrl(assetsFormData.styleGuideUrl)} 
                            className="w-10 h-10"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <a
                            href={assetsFormData.styleGuideUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gray-900 dark:text-white font-medium text-sm hover:text-blue-600 dark:hover:text-blue-400 transition-colors block truncate"
                            title={assetFileNames.styleGuide || getFileNameFromUrl(assetsFormData.styleGuideUrl) || 'Style Guide'}
                          >
                            {assetFileNames.styleGuide || getFileNameFromUrl(assetsFormData.styleGuideUrl) || 'Style Guide'}
                          </a>
                        </div>
                        {!isClientViewer && (
                          <button
                            type="button"
                            onClick={() => handleAssetFileSelect('styleGuide')}
                            disabled={uploadingStyleGuide}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                          >
                          {uploadingStyleGuide ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>Replace</span>
                            </>
                          )}
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    !isClientViewer && (
                      <button
                        type="button"
                        onClick={() => handleAssetFileSelect('styleGuide')}
                        disabled={uploadingStyleGuide}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                      {uploadingStyleGuide ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4" />
                          <span>Upload Style Guide</span>
                        </>
                      )}
                      </button>
                    )
                  )}
                  {!isClientViewer && (
                    <input
                      ref={styleGuideFileInputRef}
                      type="file"
                      onChange={(e) => handleAssetFileChange(e, 'styleGuide')}
                      className="hidden"
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                    />
                  )}
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Supported formats: PDF, DOC, DOCX, PNG, JPG, JPEG. Max size: 10MB
                  </p>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Letterhead
                </label>
                <div className="space-y-2">
                  {assetsFormData.letterheadUrl ? (
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="flex-shrink-0">
                          <FileTypeIcon 
                            fileName={assetFileNames.letterhead || getFileNameFromUrl(assetsFormData.letterheadUrl)} 
                            className="w-10 h-10"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <a
                            href={assetsFormData.letterheadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gray-900 dark:text-white font-medium text-sm hover:text-blue-600 dark:hover:text-blue-400 transition-colors block truncate"
                            title={assetFileNames.letterhead || getFileNameFromUrl(assetsFormData.letterheadUrl) || 'Letterhead'}
                          >
                            {assetFileNames.letterhead || getFileNameFromUrl(assetsFormData.letterheadUrl) || 'Letterhead'}
                          </a>
                        </div>
                        {!isClientViewer && (
                          <button
                            type="button"
                            onClick={() => handleAssetFileSelect('letterhead')}
                            disabled={uploadingLetterhead}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                          >
                          {uploadingLetterhead ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>Replace</span>
                            </>
                          )}
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    !isClientViewer && (
                      <button
                        type="button"
                        onClick={() => handleAssetFileSelect('letterhead')}
                        disabled={uploadingLetterhead}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                      {uploadingLetterhead ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4" />
                          <span>Upload Letterhead</span>
                        </>
                      )}
                      </button>
                    )
                  )}
                  {!isClientViewer && (
                    <input
                      ref={letterheadFileInputRef}
                      type="file"
                      onChange={(e) => handleAssetFileChange(e, 'letterhead')}
                      className="hidden"
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                    />
                  )}
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Supported formats: PDF, DOC, DOCX, PNG, JPG, JPEG. Max size: 10MB
                  </p>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Brand Folder
                </label>
                <div className="space-y-2">
                  {assetsFormData.brandFolderUrl ? (
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="flex-shrink-0">
                          <FileTypeIcon 
                            fileName={assetFileNames.brandFolder || getFileNameFromUrl(assetsFormData.brandFolderUrl)} 
                            className="w-10 h-10"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <a
                            href={assetsFormData.brandFolderUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gray-900 dark:text-white font-medium text-sm hover:text-blue-600 dark:hover:text-blue-400 transition-colors block truncate"
                            title={assetFileNames.brandFolder || getFileNameFromUrl(assetsFormData.brandFolderUrl) || 'Brand Folder'}
                          >
                            {assetFileNames.brandFolder || getFileNameFromUrl(assetsFormData.brandFolderUrl) || 'Brand Folder'}
                          </a>
                        </div>
                        {!isClientViewer && (
                          <button
                            type="button"
                            onClick={() => handleAssetFileSelect('brandFolder')}
                            disabled={uploadingBrandFolder}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                          >
                          {uploadingBrandFolder ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>Replace</span>
                            </>
                          )}
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    !isClientViewer && (
                      <button
                        type="button"
                        onClick={() => handleAssetFileSelect('brandFolder')}
                        disabled={uploadingBrandFolder}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                      {uploadingBrandFolder ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4" />
                          <span>Upload Brand Folder</span>
                        </>
                      )}
                      </button>
                    )
                  )}
                  {!isClientViewer && (
                    <input
                      ref={brandFolderFileInputRef}
                      type="file"
                      onChange={(e) => handleAssetFileChange(e, 'brandFolder')}
                      className="hidden"
                      accept=".pdf,.doc,.docx,.zip,.rar,.7z"
                    />
                  )}
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Supported formats: PDF, DOC, DOCX, ZIP, RAR, 7Z. Max size: 10MB
                  </p>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Notes
                </label>
                <textarea
                  value={assetsFormData.notes}
                  onChange={(e) => setAssetsFormData({ ...assetsFormData, notes: e.target.value })}
                  readOnly={isClientViewer}
                  disabled={isClientViewer}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
              <button
                onClick={() => setShowAssetsModal(false)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                {isClientViewer ? 'Close' : 'Cancel'}
              </button>
              {!isClientViewer && (
                <button
                  onClick={handleSaveAssets}
                  disabled={saving}
                  className="px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Branding Assets
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  )
}
