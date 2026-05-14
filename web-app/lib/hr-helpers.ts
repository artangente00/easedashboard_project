/**
 * HR Helper Functions
 * Utility functions for HR & Team Management system
 */

import { serverApi } from './api-client'
// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null

/**
 * Generate next available employee ID
 * Format: EMP-001, EMP-002, etc.
 */
export async function generateEmployeeId(): Promise<string> {
  try {
    // Get the highest existing employee ID
    const employees = await prisma.employees.findMany({
      where: {
        employee_id: {
          startsWith: 'EMP-',
        },
      },
      orderBy: {
        employee_id: 'desc',
      },
      take: 1,
    })

    if (employees.length === 0) {
      return 'EMP-001'
    }

    // Extract number from last ID (e.g., "EMP-042" -> 42)
    const lastId = employees[0].employee_id
    const match = lastId.match(/EMP-(\d+)/)
    
    if (match) {
      const lastNumber = parseInt(match[1], 10)
      const nextNumber = lastNumber + 1
      return `EMP-${nextNumber.toString().padStart(3, '0')}`
    }

    // Fallback if format doesn't match
    return 'EMP-001'
  } catch (error) {
    console.error('Error generating employee ID:', error)
    // Fallback to timestamp-based ID
    return `EMP-${Date.now().toString().slice(-6)}`
  }
}

/**
 * Validate employee email based on classification
 * EASE employees must use @easeca.com domain
 */
export function validateEmployeeEmail(
  email: string,
  workerClassification: 'EMPLOYEE' | 'INDEPENDENT_CONTRACTOR'
): { valid: boolean; error?: string } {
  if (!email) {
    return { valid: false, error: 'Email is required' }
  }

  // Basic email format validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return { valid: false, error: 'Invalid email format' }
  }

  // For EASE employees, must use @easeca.com
  if (workerClassification === 'EMPLOYEE') {
    const emailDomain = email.split('@')[1]?.toLowerCase()
    if (emailDomain !== 'easeca.com') {
      return {
        valid: false,
        error: 'EASE employees must use @easeca.com email address',
      }
    }
  }

  return { valid: true }
}

/**
 * Link employee to existing Clerk user
 */
export async function linkEmployeeToUser(
  employeeId: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Verify employee exists
    const employee = await prisma.employees.findUnique({
      where: { id: employeeId },
    })

    if (!employee) {
      return { success: false, error: 'Employee not found' }
    }

    // Verify user exists
    const user = await prisma.public_users.findUnique({
      where: { id: userId },
    })

    if (!user) {
      return { success: false, error: 'User not found' }
    }

    // Check if employee is already linked
    if (employee.user_id && employee.user_id !== userId) {
      return {
        success: false,
        error: 'Employee is already linked to a different user',
      }
    }

    // Link employee to user
    await prisma.employees.update({
      where: { id: employeeId },
      data: { user_id: userId },
    })

    return { success: true }
  } catch (error: any) {
    console.error('Error linking employee to user:', error)
    return { success: false, error: error.message || 'Failed to link employee to user' }
  }
}

/**
 * Send invitation for employee
 */
export async function sendEmployeeInvitation(
  employeeId: string,
  role: string
): Promise<{ success: boolean; invitation?: any; error?: string }> {
  try {
    const employee = await prisma.employees.findUnique({
      where: { id: employeeId },
    })

    if (!employee) {
      return { success: false, error: 'Employee not found' }
    }

    if (!employee.email) {
      return { success: false, error: 'Employee email is required' }
    }

    // Check if user already exists
    const existingUser = await prisma.public_users.findFirst({
      where: { email: employee.email.toLowerCase() },
    })

    if (existingUser) {
      // Link to existing user instead
      await linkEmployeeToUser(employeeId, existingUser.id)
      return {
        success: true,
        invitation: { message: 'Linked to existing user', user_id: existingUser.id },
      }
    }

    // Create invitation via API
    // Note: This would typically be called from the API route, not directly
    // This is a helper that can be used by API routes
    return {
      success: true,
      invitation: {
        email: employee.email,
        role,
        employee_id: employeeId,
      },
    }
  } catch (error: any) {
    console.error('Error sending employee invitation:', error)
    return { success: false, error: error.message || 'Failed to send invitation' }
  }
}

/**
 * Find employee by email
 */
export async function findEmployeeByEmail(
  email: string
): Promise<{ employee: any | null; error?: string }> {
  try {
    const employee = await prisma.employees.findFirst({
      where: {
        email: email.toLowerCase(),
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            first_name: true,
            last_name: true,
            cognito_sub: true,
          },
        },
      },
    })

    return { employee }
  } catch (error: any) {
    console.error('Error finding employee by email:', error)
    return { employee: null, error: error.message || 'Failed to find employee' }
  }
}

/**
 * Get active employees for manager selection
 */
export async function getActiveEmployeesForManager(): Promise<any[]> {
  try {
    const employees = await prisma.employees.findMany({
      where: {
        employment_status: 'ACTIVE',
      },
      select: {
        id: true,
        employee_id: true,
        first_name: true,
        last_name: true,
        email: true,
        position: true,
        department: true,
      },
      orderBy: [
        { last_name: 'asc' },
        { first_name: 'asc' },
      ],
    })

    return employees
  } catch (error) {
    console.error('Error fetching active employees:', error)
    return []
  }
}


