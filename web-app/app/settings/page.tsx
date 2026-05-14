'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import { useAuth } from '@/context/AuthContext'
import {
  User,
  Bell,
  Save,
  Lock,
  Image as ImageIcon,
  Shield,
  Plug,
  Palette,
  Building2,
} from 'lucide-react'

function ComingSoonStub({ title, description, items }: { title: string; description: string; items: string[] }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">{title}</h2>
        <p className="text-gray-600">{description}</p>
      </div>
      <div className="bg-white rounded-lg border border-gray-200 p-8">
        <div className="text-center py-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-blue-50 rounded-full mb-4">
            <Lock className="w-7 h-7 text-[#035F9E]" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Coming Soon</h3>
          <p className="text-gray-500 max-w-md mx-auto mb-6">
            This section is under development and will be available in an upcoming release.
          </p>
          <div className="max-w-sm mx-auto text-left space-y-2">
            {items.map((item) => (
              <div key={item} className="flex items-center gap-2 text-sm text-gray-600">
                <div className="w-1.5 h-1.5 bg-[#035F9E] rounded-full flex-shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('account')
  const { user } = useAuth()
  const isSuperAdmin = user?.role === 'super_admin'

  const tabs = [
    { id: 'account', name: 'Account', icon: User },
    { id: 'notifications', name: 'Notifications', icon: Bell },
    ...(isSuperAdmin ? [
      { id: 'security', name: 'Security', icon: Shield },
      { id: 'integrations', name: 'Integrations', icon: Plug },
      { id: 'appearance', name: 'Appearance', icon: Palette },
      { id: 'organization', name: 'Organization', icon: Building2 },
    ] : []),
  ]

  const renderTabContent = () => {
    switch (activeTab) {
      case 'account':
        return <AccountSettings />
      case 'notifications':
        return <NotificationSettings />
      case 'security':
        return (
          <ComingSoonStub
            title="Security"
            description="Manage authentication, sessions, and security policies"
            items={['Multi-factor authentication (MFA)', 'Active sessions management', 'Password policies', 'Login history & audit trail']}
          />
        )
      case 'integrations':
        return (
          <ComingSoonStub
            title="Integrations"
            description="Connect and manage third-party services"
            items={['Microsoft 365 calendar sync', 'Stripe billing connection', 'TalentLMS training link', 'Fireflies meeting transcripts']}
          />
        )
      case 'appearance':
        return (
          <ComingSoonStub
            title="Appearance"
            description="Customize the look and feel of the dashboard"
            items={['Light and dark theme', 'Accent color preferences', 'Dashboard layout options', 'Compact vs comfortable density']}
          />
        )
      case 'organization':
        return (
          <ComingSoonStub
            title="Organization Settings"
            description="Configure organization-wide policies and defaults"
            items={['Default notification preferences', 'Team role templates', 'Compliance workflow defaults', 'Data retention policies']}
          />
        )
      default:
        return <AccountSettings />
    }
  }

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Settings" subtitle="Manage your account and application settings" />
        <div className="flex-1 flex overflow-hidden">
          {/* Settings Sidebar */}
          <div className="w-64 bg-white border-r border-gray-200 p-4 overflow-y-auto">
            <nav className="space-y-1">
              {tabs.map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-[#035F9E] text-white'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{tab.name}</span>
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Settings Content */}
          <div className="flex-1 overflow-y-auto p-8 bg-[#FAFBFC]">
            <div className="max-w-4xl mx-auto">
              {renderTabContent()}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

// Account Settings Component
function AccountSettings() {
  const { user } = useAuth()
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    title: '',
    department: '',
  })
  const [isSaving, setIsSaving] = useState(false)
  const [isResettingPassword, setIsResettingPassword] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const [passwordResetMessage, setPasswordResetMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null)
  const [profilePicturePreview, setProfilePicturePreview] = useState<string | null>(null)
  const [isUploadingPicture, setIsUploadingPicture] = useState(false)
  const [hasInitializedPreview, setHasInitializedPreview] = useState(false)

  // Load user data on mount
  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        title: user.title || '',
        department: user.department || '',
      })
      // Set profile picture preview only on initial load, not when user object updates
      // This prevents overwriting a newly selected file
      if (!hasInitializedPreview && !profilePictureFile && user.profilePicture) {
        setProfilePicturePreview(user.profilePicture)
        setHasInitializedPreview(true)
      }
    }
  }, [user, hasInitializedPreview, profilePictureFile])

  const handleSave = async () => {
    if (!user?.id) {
      setSaveMessage({ type: 'error', text: 'User not found. Please refresh the page.' })
      return
    }

    // Validation
    if (!formData.firstName.trim()) {
      setSaveMessage({ type: 'error', text: 'First name is required' })
      return
    }

    if (!formData.lastName.trim()) {
      setSaveMessage({ type: 'error', text: 'Last name is required' })
      return
    }

    if (!formData.email.trim()) {
      setSaveMessage({ type: 'error', text: 'Email is required' })
      return
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) {
      setSaveMessage({ type: 'error', text: 'Please enter a valid email address' })
      return
    }

    setIsSaving(true)
    setSaveMessage(null)

    try {
      // Upload profile picture first if a new one was selected
      if (profilePictureFile) {
        setIsUploadingPicture(true)
        try {
          const uploadFormData = new FormData()
          uploadFormData.append('file', profilePictureFile)

          const uploadResponse = await fetch(`/api/users/${user.id}/profile-picture`, {
            method: 'POST',
            body: uploadFormData,
          })

          if (!uploadResponse.ok) {
            const uploadError = await uploadResponse.json()
            setSaveMessage({ type: 'error', text: uploadError.error || 'Failed to upload profile picture' })
            setIsUploadingPicture(false)
            setIsSaving(false)
            return
          }

          // Get the uploaded URL from response and update preview
          const uploadData = await uploadResponse.json()
          if (uploadData.url) {
            setProfilePicturePreview(uploadData.url)
          } else if (uploadData.error) {
            if (uploadData.url) {
              setProfilePicturePreview(uploadData.url)
            } else {
              throw new Error(uploadData.error || 'Failed to upload profile picture')
            }
          } else {
            throw new Error('Upload response missing URL')
          }
        } catch (uploadError) {
          console.error('Error uploading profile picture:', uploadError)
          setSaveMessage({ type: 'error', text: 'Failed to upload profile picture. Please try again.' })
          setIsUploadingPicture(false)
          setIsSaving(false)
          return
        } finally {
          setIsUploadingPicture(false)
        }

        // Small delay to ensure database update is complete
        await new Promise(resolve => setTimeout(resolve, 500))
      }

      // Save user data
      const response = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim() || undefined,
          title: formData.title.trim() || undefined,
          department: formData.department.trim() || undefined,
        }),
      })

      if (response.ok) {
        setSaveMessage({ type: 'success', text: 'Account settings saved successfully!' })
        // Clear profile picture file state
        setProfilePictureFile(null)
        // Reset initialization flag so preview can be updated on reload
        setHasInitializedPreview(false)
        // Wait then reload to ensure fresh user data
        setTimeout(() => {
          const url = new URL(window.location.href)
          url.searchParams.set('_refresh', Date.now().toString())
          window.location.href = url.toString()
        }, 2000)
      } else {
        const error = await response.json()
        setSaveMessage({ type: 'error', text: error.error || 'Failed to save account settings' })
      }
    } catch (error) {
      console.error('Error saving account settings:', error)
      setSaveMessage({ type: 'error', text: 'Failed to save account settings. Please try again.' })
    } finally {
      setIsSaving(false)
    }
  }

  const handlePasswordReset = async () => {
    setIsResettingPassword(true)
    setPasswordResetMessage(null)

    try {
      const response = await fetch('/api/account/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        setPasswordResetMessage({
          type: 'success',
          text: 'Password reset email sent! Please check your inbox for instructions.',
        })
      } else {
        const error = await response.json()
        setPasswordResetMessage({
          type: 'error',
          text: error.error || 'Failed to send password reset email. Please try again.',
        })
      }
    } catch (error) {
      console.error('Error requesting password reset:', error)
      setPasswordResetMessage({
        type: 'error',
        text: 'Failed to send password reset email. Please try again.',
      })
    } finally {
      setIsResettingPassword(false)
    }
  }

  if (!user) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Account Settings</h2>
          <p className="text-gray-600">Manage your personal information and account details</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="text-center py-8 text-gray-500">Loading user data...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Account Settings</h2>
        <p className="text-gray-600">Manage your personal information and account details</p>
      </div>

      {saveMessage && (
        <div className={`p-4 rounded-lg ${
          saveMessage.type === 'success'
            ? 'bg-green-50 text-green-800'
            : 'bg-red-50 text-red-800'
        }`}>
          {saveMessage.text}
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
        {/* Profile Picture Upload */}
        <div className="pb-6 border-b border-gray-200">
          <label className="block text-sm font-medium text-gray-700 mb-4">
            Profile Picture
          </label>
          <div className="flex items-start gap-6">
            <div className="relative w-32 h-32 rounded-full overflow-hidden border-2 border-gray-300 bg-gray-100 flex-shrink-0">
              {profilePicturePreview ? (
                <img
                  src={profilePicturePreview}
                  alt="Profile"
                  className="w-full h-full object-cover"
                  key={profilePicturePreview}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  <User className="w-16 h-16" />
                </div>
              )}
            </div>
            <div className="flex-1 space-y-3">
              <div>
                <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg cursor-pointer transition-colors">
                  <ImageIcon className="w-4 h-4" />
                  <span className="text-sm font-medium">Upload Photo</span>
                  <input
                    key={profilePictureFile ? 'has-file' : 'no-file'}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        // Validate file type
                        if (!file.type.startsWith('image/')) {
                          setSaveMessage({ type: 'error', text: 'Please select an image file' })
                          return
                        }
                        // Validate file size (max 5MB)
                        if (file.size > 5 * 1024 * 1024) {
                          setSaveMessage({ type: 'error', text: 'Image size must be less than 5MB' })
                          return
                        }
                        setProfilePictureFile(file)
                        const reader = new FileReader()
                        reader.onloadend = () => {
                          setProfilePicturePreview(reader.result as string)
                        }
                        reader.readAsDataURL(file)
                        // Clear any previous error messages
                        setSaveMessage(null)
                      }
                    }}
                    className="hidden"
                  />
                </label>
                <p className="text-xs text-gray-500 mt-2">
                  PNG, JPG up to 5MB
                </p>
              </div>
              {profilePictureFile && (
                <button
                  type="button"
                  onClick={() => {
                    setProfilePictureFile(null)
                    setProfilePicturePreview(user?.profilePicture || null)
                  }}
                  className="text-sm text-red-600 hover:underline"
                >
                  Remove selected image
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              First Name
            </label>
            <input
              type="text"
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Last Name
            </label>
            <input
              type="text"
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Email Address
          </label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Phone Number
          </label>
          <input
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Job Title
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Department
            </label>
            <input
              type="text"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="pt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Change Password</h3>

          {passwordResetMessage && (
            <div className={`p-4 rounded-lg mb-4 ${
              passwordResetMessage.type === 'success'
                ? 'bg-green-50 text-green-800'
                : 'bg-red-50 text-red-800'
            }`}>
              {passwordResetMessage.text}
            </div>
          )}

          <div className="flex items-center gap-4">
            <p className="text-sm text-gray-600 flex-1">
              Click the button below to receive a password reset link via email.
            </p>
            <button
              onClick={handlePasswordReset}
              disabled={isResettingPassword}
              className="flex items-center gap-2 bg-[#035F9E] hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg transition-colors"
            >
              <Lock className="w-4 h-4" />
              {isResettingPassword ? 'Sending...' : 'Send Password Reset Email'}
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-4 pt-4 border-t border-gray-200">
          <button
            onClick={handleSave}
            disabled={isSaving || isUploadingPicture}
            className="flex items-center gap-2 bg-[#035F9E] hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg transition-colors"
          >
            <Save className="w-5 h-5" />
            {isUploadingPicture ? 'Uploading picture...' : isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

// Notification Settings Component
function NotificationSettings() {
  const [settings, setSettings] = useState({
    emailNotifications: true,
    auditReminders: true,
    riskAlerts: true,
    reportReady: true,
    weeklyDigest: false,
  })
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  // Load notification settings from localStorage on mount
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const stored = localStorage.getItem('app-settings')
      if (stored) {
        const parsed = JSON.parse(stored)
        if (parsed.notifications) {
          setSettings(prev => ({ ...prev, ...parsed.notifications }))
        }
      }
    } catch (error) {
      console.error('Error loading notification settings:', error)
    }
  }, [])

  const toggleSetting = (key: string) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key as keyof typeof prev] }))
  }

  const handleSave = () => {
    try {
      const existing = localStorage.getItem('app-settings')
      const parsed = existing ? JSON.parse(existing) : {}
      parsed.notifications = settings
      localStorage.setItem('app-settings', JSON.stringify(parsed))
      setSaveMessage({ type: 'success', text: 'Notification settings saved!' })
      setTimeout(() => setSaveMessage(null), 3000)
    } catch (error) {
      console.error('Error saving notification settings:', error)
      setSaveMessage({ type: 'error', text: 'Failed to save notification settings.' })
    }
  }

  const notificationOptions = [
    { key: 'emailNotifications', title: 'Email Notifications', description: 'Receive notifications via email' },
    { key: 'auditReminders', title: 'Audit Reminders', description: 'Get notified about upcoming audits' },
    { key: 'riskAlerts', title: 'Risk Alerts', description: 'Alert when risk scores exceed thresholds' },
    { key: 'reportReady', title: 'Report Ready', description: 'Notify when reports are generated' },
    { key: 'weeklyDigest', title: 'Weekly Digest', description: 'Receive a weekly summary of activities' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Notification Settings</h2>
        <p className="text-gray-600">Configure how and when you receive notifications</p>
      </div>

      {saveMessage && (
        <div className={`p-4 rounded-lg ${
          saveMessage.type === 'success'
            ? 'bg-green-50 text-green-800'
            : 'bg-red-50 text-red-800'
        }`}>
          {saveMessage.text}
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
        {notificationOptions.map((option, index) => (
          <div key={option.key} className={index > 0 ? 'pt-4 border-t border-gray-200' : ''}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">{option.title}</h3>
                <p className="text-sm text-gray-600">{option.description}</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings[option.key as keyof typeof settings]}
                  onChange={() => toggleSetting(option.key)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#035F9E]"></div>
              </label>
            </div>
          </div>
        ))}

        <div className="flex justify-end gap-4 pt-4 border-t border-gray-200">
          <button
            onClick={handleSave}
            className="flex items-center gap-2 bg-[#035F9E] hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors"
          >
            <Save className="w-5 h-5" />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  )
}
