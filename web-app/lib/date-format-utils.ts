/**
 * Date and time formatting utilities that respect user preferences
 */

type Language = 'en' | 'es' | 'fr' | 'de'
type DateFormat = 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD'
type TimeFormat = '12h' | '24h'

/**
 * Get locale string from language code
 */
function getLocale(language: Language): string {
  const localeMap: Record<Language, string> = {
    en: 'en-US',
    es: 'es-ES',
    fr: 'fr-FR',
    de: 'de-DE',
  }
  return localeMap[language] || 'en-US'
}

/**
 * Format date according to user's date format preference
 */
export function formatDateByPreference(
  date: Date | string | null | undefined,
  format: DateFormat,
  language: Language = 'en'
): string {
  if (!date) return ''

  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date
    if (isNaN(dateObj.getTime())) return 'Invalid date'

    const locale = getLocale(language)
    const day = dateObj.getDate()
    const month = dateObj.getMonth() + 1
    const year = dateObj.getFullYear()

    switch (format) {
      case 'MM/DD/YYYY':
        return `${month.toString().padStart(2, '0')}/${day.toString().padStart(2, '0')}/${year}`
      case 'DD/MM/YYYY':
        return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`
      case 'YYYY-MM-DD':
        return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
      default:
        return dateObj.toLocaleDateString(locale)
    }
  } catch (error) {
    console.error('Error formatting date:', error)
    return 'Invalid date'
  }
}

/**
 * Format time according to user's time format preference
 */
export function formatTimeByPreference(
  date: Date | string | null | undefined,
  format: TimeFormat,
  language: Language = 'en'
): string {
  if (!date) return ''

  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date
    if (isNaN(dateObj.getTime())) return 'Invalid time'

    const locale = getLocale(language)
    const hours = dateObj.getHours()
    const minutes = dateObj.getMinutes()

    if (format === '24h') {
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`
    } else {
      // 12-hour format
      const hour12 = hours % 12 || 12
      const ampm = hours >= 12 ? 'PM' : 'AM'
      return `${hour12}:${minutes.toString().padStart(2, '0')} ${ampm}`
    }
  } catch (error) {
    console.error('Error formatting time:', error)
    return 'Invalid time'
  }
}

/**
 * Format date and time according to user's preferences
 */
export function formatDateTimeByPreference(
  date: Date | string | null | undefined,
  dateFormat: DateFormat,
  timeFormat: TimeFormat,
  language: Language = 'en'
): string {
  if (!date) return ''

  const dateStr = formatDateByPreference(date, dateFormat, language)
  const timeStr = formatTimeByPreference(date, timeFormat, language)

  return `${dateStr} ${timeStr}`
}

/**
 * Parse date string in user's preferred format
 */
export function parseDateByPreference(
  dateString: string,
  format: DateFormat
): Date | null {
  if (!dateString) return null

  try {
    let day: number, month: number, year: number

    switch (format) {
      case 'MM/DD/YYYY': {
        const parts = dateString.split('/')
        if (parts.length !== 3) return null
        month = parseInt(parts[0] ?? '', 10)
        day = parseInt(parts[1] ?? '', 10)
        year = parseInt(parts[2] ?? '', 10)
        break
      }
      case 'DD/MM/YYYY': {
        const parts = dateString.split('/')
        if (parts.length !== 3) return null
        day = parseInt(parts[0] ?? '', 10)
        month = parseInt(parts[1] ?? '', 10)
        year = parseInt(parts[2] ?? '', 10)
        break
      }
      case 'YYYY-MM-DD': {
        const parts = dateString.split('-')
        if (parts.length !== 3) return null
        year = parseInt(parts[0] ?? '', 10)
        month = parseInt(parts[1] ?? '', 10)
        day = parseInt(parts[2] ?? '', 10)
        break
      }
      default:
        return new Date(dateString)
    }

    if (isNaN(day) || isNaN(month) || isNaN(year)) return null

    const date = new Date(year, month - 1, day)
    if (isNaN(date.getTime())) return null

    return date
  } catch (error) {
    console.error('Error parsing date:', error)
    return null
  }
}



