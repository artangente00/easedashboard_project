/**
 * Service Helper Utilities
 * Functions for working with service IDs and names in the ticket system
 */

import { allServicesList } from '@/components/client/servicesData'

const SPECIAL_CATEGORIES: Record<string, string> = {
  'BILLING': 'Billing'
}

/**
 * Get display name for a service ID or special category
 * @param serviceId - Service ID (e.g., 'bsa-risk') or special category (e.g., 'BILLING')
 * @returns Display name for the service/category
 */
export function getServiceName(serviceId: string): string {
  // Check special categories first
  if (SPECIAL_CATEGORIES[serviceId]) {
    return SPECIAL_CATEGORIES[serviceId]
  }
  // Then check services
  const service = allServicesList.find(s => s.id === serviceId)
  return service?.name || serviceId
}

/**
 * Check if a service ID is valid (exists in services list or is a special category)
 * @param serviceId - Service ID to validate
 * @returns True if valid service ID or special category
 */
export function isValidServiceId(serviceId: string): boolean {
  // Check if it's a special category
  if (SPECIAL_CATEGORIES[serviceId]) {
    return true
  }
  // Check if it's a valid service ID
  return allServicesList.some(s => s.id === serviceId)
}

/**
 * Check if a service ID is a special category (like BILLING)
 * @param serviceId - Service ID to check
 * @returns True if it's a special category
 */
export function isSpecialCategory(serviceId: string): boolean {
  return serviceId in SPECIAL_CATEGORIES
}

/**
 * Get all available service IDs (for filtering, etc.)
 * @returns Array of all service IDs plus special categories
 */
export function getAllServiceIds(): string[] {
  const serviceIds = allServicesList.map(s => s.id)
  const specialCategories = Object.keys(SPECIAL_CATEGORIES)
  return [...serviceIds, ...specialCategories]
}

/**
 * Map service order type to service ID for category
 * @param serviceOrderType - Type of service order ('SERVICE', 'COMPANY_LICENSE', 'MLO_LICENSE')
 * @param serviceId - Service ID (for 'SERVICE' type)
 * @returns Service ID to use as ticket category
 */
export function mapServiceOrderToCategory(
  serviceOrderType: 'SERVICE' | 'COMPANY_LICENSE' | 'MLO_LICENSE',
  serviceId?: string
): string {
  if (serviceOrderType === 'SERVICE' && serviceId) {
    return serviceId
  } else if (serviceOrderType === 'COMPANY_LICENSE') {
    return 'company-licensing'
  } else if (serviceOrderType === 'MLO_LICENSE') {
    return 'mlo-licensing'
  }
  // Fallback
  return 'additional-services'
}



