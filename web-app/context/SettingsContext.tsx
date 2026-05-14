'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { formatDateByPreference, formatTimeByPreference, formatDateTimeByPreference } from '@/lib/date-format-utils'

type Language = 'en' | 'es' | 'fr' | 'de'
type DateFormat = 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD'
type TimeFormat = '12h' | '24h'

interface AppearanceSettings {
  language: Language
  dateFormat: DateFormat
  timeFormat: TimeFormat
}

interface SettingsContextType {
  appearance: AppearanceSettings
  setLanguage: (language: Language) => void
  setDateFormat: (format: DateFormat) => void
  setTimeFormat: (format: TimeFormat) => void
  updateAppearance: (settings: Partial<AppearanceSettings>) => void
  // Formatting utilities
  formatDate: (date: Date | string) => string
  formatTime: (date: Date | string) => string
  formatDateTime: (date: Date | string) => string
}

const defaultSettings: AppearanceSettings = {
  language: 'en',
  dateFormat: 'MM/DD/YYYY',
  timeFormat: '12h',
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearanceState] = useState<AppearanceSettings>(defaultSettings)
  const [mounted, setMounted] = useState(false)

  // Load settings from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return

    try {
      const stored = localStorage.getItem('app-settings')
      if (stored) {
        const parsed = JSON.parse(stored)
        if (parsed.appearance) {
          setAppearanceState({
            language: parsed.appearance.language || defaultSettings.language,
            dateFormat: parsed.appearance.dateFormat || defaultSettings.dateFormat,
            timeFormat: parsed.appearance.timeFormat || defaultSettings.timeFormat,
          })
        }
      }
    } catch (error) {
      console.error('Error loading settings from localStorage:', error)
    }
    setMounted(true)
  }, [])

  // Save settings to localStorage whenever they change
  useEffect(() => {
    if (!mounted || typeof window === 'undefined') return

    try {
      const existing = localStorage.getItem('app-settings')
      const allSettings = existing ? JSON.parse(existing) : {}
      allSettings.appearance = appearance
      localStorage.setItem('app-settings', JSON.stringify(allSettings))
    } catch (error) {
      console.error('Error saving settings to localStorage:', error)
    }
  }, [appearance, mounted])

  const setLanguage = (language: Language) => {
    setAppearanceState(prev => ({ ...prev, language }))
  }

  const setDateFormat = (dateFormat: DateFormat) => {
    setAppearanceState(prev => ({ ...prev, dateFormat }))
  }

  const setTimeFormat = (timeFormat: TimeFormat) => {
    setAppearanceState(prev => ({ ...prev, timeFormat }))
  }

  const updateAppearance = (settings: Partial<AppearanceSettings>) => {
    setAppearanceState(prev => ({ ...prev, ...settings }))
  }

  // Formatting utilities
  const formatDate = (date: Date | string): string => {
    return formatDateByPreference(date, appearance.dateFormat, appearance.language)
  }

  const formatTime = (date: Date | string): string => {
    return formatTimeByPreference(date, appearance.timeFormat, appearance.language)
  }

  const formatDateTime = (date: Date | string): string => {
    return formatDateTimeByPreference(
      date,
      appearance.dateFormat,
      appearance.timeFormat,
      appearance.language
    )
  }

  return (
    <SettingsContext.Provider
      value={{
        appearance,
        setLanguage,
        setDateFormat,
        setTimeFormat,
        updateAppearance,
        formatDate,
        formatTime,
        formatDateTime,
      }}
    >
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  const context = useContext(SettingsContext)
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider')
  }
  return context
}



