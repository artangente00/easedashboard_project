/**
 * Department Normalization Script
 * 
 * This script normalizes all department names in the employees table
 * to match the standardized department list.
 * 
 * Run with: npx tsx scripts/normalize-departments.ts
 * Or: ts-node scripts/normalize-departments.ts
 */

import { PrismaClient } from '@prisma/client'
import { normalizeDepartmentName } from '../lib/hr/department-utils'

const prisma = new PrismaClient()

interface NormalizationResult {
  employeeId: string
  employeeName: string
  oldDepartment: string | null
  newDepartment: string | null
  changed: boolean
}

async function normalizeDepartments() {
  console.log('🔄 Starting department normalization...\n')

  try {
    // Fetch all employees with departments
    const employees = await prisma.employees.findMany({
      where: {
        department: { not: null },
      },
      select: {
        id: true,
        first_name: true,
        last_name: true,
        employee_id: true,
        department: true,
      },
      orderBy: {
        department: 'asc',
      },
    })

    console.log(`📊 Found ${employees.length} employees with departments\n`)

    const results: NormalizationResult[] = []
    let updateCount = 0
    let unchangedCount = 0

    // Normalize each employee's department
    for (const employee of employees) {
      const oldDepartment = employee.department
      const newDepartment = normalizeDepartmentName(oldDepartment)
      const changed = oldDepartment !== newDepartment

      results.push({
        employeeId: employee.employee_id,
        employeeName: `${employee.first_name} ${employee.last_name}`,
        oldDepartment,
        newDepartment,
        changed,
      })

      if (changed) {
        await prisma.employees.update({
          where: { id: employee.id },
          data: { department: newDepartment },
        })
        updateCount++
        console.log(
          `✅ Updated ${employee.employee_id} (${employee.first_name} ${employee.last_name}):\n   "${oldDepartment}" → "${newDepartment}"`
        )
      } else {
        unchangedCount++
      }
    }

    // Summary statistics
    console.log('\n' + '='.repeat(60))
    console.log('📈 Normalization Summary')
    console.log('='.repeat(60))
    console.log(`Total employees processed: ${employees.length}`)
    console.log(`✅ Updated: ${updateCount}`)
    console.log(`➖ Unchanged: ${unchangedCount}`)
    console.log('='.repeat(60) + '\n')

    // Show department distribution
    const departmentCounts = new Map<string, number>()
    results.forEach((result) => {
      const dept = result.newDepartment || 'No Department'
      departmentCounts.set(dept, (departmentCounts.get(dept) || 0) + 1)
    })

    console.log('📊 Department Distribution (after normalization):')
    console.log('-'.repeat(60))
    const sortedDepartments = Array.from(departmentCounts.entries()).sort(
      (a, b) => b[1] - a[1]
    )
    sortedDepartments.forEach(([dept, count]) => {
      console.log(`  ${dept.padEnd(40)} ${count} employee(s)`)
    })
    console.log('-'.repeat(60) + '\n')

    // Show changes made
    if (updateCount > 0) {
      console.log('🔄 Changes Made:')
      console.log('-'.repeat(60))
      results
        .filter((r) => r.changed)
        .forEach((result) => {
          console.log(
            `  ${result.employeeName} (${result.employeeId}):\n    "${result.oldDepartment}" → "${result.newDepartment}"`
          )
        })
      console.log('-'.repeat(60) + '\n')
    }

    console.log('✅ Department normalization complete!')
  } catch (error) {
    console.error('❌ Error during normalization:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
normalizeDepartments()
  .then(() => {
    console.log('\n✨ Script completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n💥 Script failed:', error)
    process.exit(1)
  })


