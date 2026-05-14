/**
 * LMS Training Metrics Calculations
 * Functions to calculate various metrics from training data
 */

export interface TrainingProgressRecord {
  progress_percent: number
  completed: boolean
  time_spent: number // in seconds
  last_accessed?: Date | string | null
  completed_on?: Date | string | null
}

export interface TrainingUser {
  id: string
  email: string
  first_name?: string
  last_name?: string
}

export interface TrainingCourse {
  id: string
  name: string
}

export interface TrainingMetrics {
  totalUsers: number
  totalCourses: number
  totalProgressRecords: number
  completedCoursesCount: number
  inProgressCoursesCount: number
  overallCompletionRate: number // percentage (0-100)
  averageTimeSpent: number // in seconds
  usersWith100PercentCompletion: number
  recentActivity7Days: number
  recentActivity30Days: number
}

export interface CoursePopularity {
  courseId: string
  courseName: string
  enrollmentCount: number
  completionCount: number
  averageProgress: number
  averageTimeSpent: number
}

export interface UserEngagement {
  userId: string
  userEmail: string
  userName: string
  coursesEnrolled: number
  coursesCompleted: number
  totalTimeSpent: number
  lastActivityDate?: Date | string | null
  isActive: boolean
}

/**
 * Calculate overall completion rate from progress records
 */
export function calculateCompletionRate(
  progressRecords: TrainingProgressRecord[]
): number {
  if (progressRecords.length === 0) return 0

  const completedCount = progressRecords.filter(p => p.completed).length
  return Math.round((completedCount / progressRecords.length) * 100 * 100) / 100 // Round to 2 decimal places
}

/**
 * Calculate average time spent per course
 */
export function calculateAverageTimeSpent(
  progressRecords: TrainingProgressRecord[]
): number {
  if (progressRecords.length === 0) return 0

  const totalTime = progressRecords.reduce((sum, p) => sum + (p.time_spent || 0), 0)
  return Math.round(totalTime / progressRecords.length)
}

/**
 * Calculate comprehensive metrics from training data
 */
export function calculateMetrics(
  users: TrainingUser[],
  courses: TrainingCourse[],
  progressRecords: TrainingProgressRecord[]
): TrainingMetrics {
  const now = new Date()
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

  const completedCount = progressRecords.filter(p => p.completed).length
  const inProgressCount = progressRecords.filter(
    p => !p.completed && p.progress_percent > 0
  ).length

  // Count users with 100% completion (all their courses completed)
  const userCompletionMap = new Map<string, { total: number; completed: number }>()
  progressRecords.forEach(record => {
    // We need to track by user, but progress records don't have userId directly
    // This would need to be passed differently or calculated from grouped data
  })

  // Calculate recent activity (records with last_accessed in last 7/30 days)
  const recentActivity7Days = progressRecords.filter(p => {
    if (!p.last_accessed) return false
    const lastAccessed = new Date(p.last_accessed)
    return lastAccessed >= sevenDaysAgo
  }).length

  const recentActivity30Days = progressRecords.filter(p => {
    if (!p.last_accessed) return false
    const lastAccessed = new Date(p.last_accessed)
    return lastAccessed >= thirtyDaysAgo
  }).length

  return {
    totalUsers: users.length,
    totalCourses: courses.length,
    totalProgressRecords: progressRecords.length,
    completedCoursesCount: completedCount,
    inProgressCoursesCount: inProgressCount,
    overallCompletionRate: calculateCompletionRate(progressRecords),
    averageTimeSpent: calculateAverageTimeSpent(progressRecords),
    usersWith100PercentCompletion: 0, // Will be calculated from grouped data
    recentActivity7Days,
    recentActivity30Days,
  }
}

/**
 * Calculate course popularity metrics
 */
export function calculateCoursePopularity(
  courses: TrainingCourse[],
  progressRecords: Array<TrainingProgressRecord & { course_id: string }>
): CoursePopularity[] {
  const courseMap = new Map<string, {
    courseName: string
    enrollments: number
    completions: number
    totalProgress: number
    totalTimeSpent: number
  }>()

  // Initialize all courses
  courses.forEach(course => {
    courseMap.set(course.id, {
      courseName: course.name,
      enrollments: 0,
      completions: 0,
      totalProgress: 0,
      totalTimeSpent: 0,
    })
  })

  // Aggregate progress data
  progressRecords.forEach(record => {
    const course = courseMap.get(record.course_id)
    if (course) {
      course.enrollments++
      if (record.completed) {
        course.completions++
      }
      course.totalProgress += record.progress_percent
      course.totalTimeSpent += record.time_spent || 0
    }
  })

  // Convert to result format
  return Array.from(courseMap.entries()).map(([courseId, data]) => ({
    courseId,
    courseName: data.courseName,
    enrollmentCount: data.enrollments,
    completionCount: data.completions,
    averageProgress: data.enrollments > 0
      ? Math.round((data.totalProgress / data.enrollments) * 100) / 100
      : 0,
    averageTimeSpent: data.enrollments > 0
      ? Math.round(data.totalTimeSpent / data.enrollments)
      : 0,
  })).sort((a, b) => b.enrollmentCount - a.enrollmentCount) // Sort by enrollment count
}

/**
 * Calculate user engagement metrics
 */
export function calculateUserEngagement(
  users: TrainingUser[],
  progressRecords: Array<TrainingProgressRecord & { user_id: string }>
): UserEngagement[] {
  const userMap = new Map<string, {
    userEmail: string
    userName: string
    coursesEnrolled: Set<string>
    coursesCompleted: Set<string>
    totalTimeSpent: number
    lastActivityDate?: Date | string | null
  }>()

  // Initialize all users
  users.forEach(user => {
    userMap.set(user.id, {
      userEmail: user.email,
      userName: `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email,
      coursesEnrolled: new Set(),
      coursesCompleted: new Set(),
      totalTimeSpent: 0,
    })
  })

  // Aggregate progress data
  progressRecords.forEach(record => {
    const user = userMap.get(record.user_id)
    if (user) {
      // Extract course_id from record (assuming it's in the record)
      const courseId = (record as any).course_id
      if (courseId) {
        user.coursesEnrolled.add(courseId)
        if (record.completed) {
          user.coursesCompleted.add(courseId)
        }
      }
      user.totalTimeSpent += record.time_spent || 0
      
      // Update last activity date
      if (record.last_accessed) {
        const lastAccessed = new Date(record.last_accessed)
        if (!user.lastActivityDate || lastAccessed > new Date(user.lastActivityDate)) {
          user.lastActivityDate = lastAccessed
        }
      }
    }
  })

  const now = new Date()
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

  // Convert to result format
  return Array.from(userMap.entries()).map(([userId, data]) => {
    const lastActivity = data.lastActivityDate ? new Date(data.lastActivityDate) : null
    const isActive = lastActivity ? lastActivity >= thirtyDaysAgo : false

    return {
      userId,
      userEmail: data.userEmail,
      userName: data.userName,
      coursesEnrolled: data.coursesEnrolled.size,
      coursesCompleted: data.coursesCompleted.size,
      totalTimeSpent: data.totalTimeSpent,
      lastActivityDate: data.lastActivityDate,
      isActive,
    }
  }).sort((a, b) => {
    // Sort by last activity (most recent first)
    const aDate = a.lastActivityDate ? new Date(a.lastActivityDate).getTime() : 0
    const bDate = b.lastActivityDate ? new Date(b.lastActivityDate).getTime() : 0
    return bDate - aDate
  })
}

/**
 * Calculate trends over time (requires historical data)
 */
export function calculateTrends(
  currentMetrics: TrainingMetrics,
  previousMetrics?: TrainingMetrics
): {
  completionRateChange: number
  userGrowth: number
  courseGrowth: number
  activityChange: number
} {
  if (!previousMetrics) {
    return {
      completionRateChange: 0,
      userGrowth: 0,
      courseGrowth: 0,
      activityChange: 0,
    }
  }

  return {
    completionRateChange: currentMetrics.overallCompletionRate - previousMetrics.overallCompletionRate,
    userGrowth: currentMetrics.totalUsers - previousMetrics.totalUsers,
    courseGrowth: currentMetrics.totalCourses - previousMetrics.totalCourses,
    activityChange: currentMetrics.recentActivity7Days - previousMetrics.recentActivity7Days,
  }
}

/**
 * Format time in seconds to human-readable string
 */
export function formatTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  return `${minutes}m`
}

/**
 * Format percentage with 1 decimal place
 */
export function formatPercentage(value: number): string {
  return `${value.toFixed(1)}%`
}


