export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { TalentLMSClient } from '@/lib/talentlms/client'
import { calculateMetrics } from '@/lib/lms-training/metrics'

/**
 * GET /api/cron/sync-talentlms
 * Background sync job: Syncs TalentLMS data for all clients
 *
 * This endpoint can be called:
 * - Manually via GET request
 * - Scheduled via cron job (every 15 minutes)
 * - Via webhook/trigger from external scheduler
 *
 * Rate limiting: Respects TalentLMS 200 req/5sec limit
 */
export async function GET(request: NextRequest) {
  // Optional: Add authentication/authorization check here
  // For now, allow unauthenticated access (can be secured with API key in headers)
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  try {
    // Get system-level TalentLMS credentials from environment
    const domain = process.env.TALENTLMS_DOMAIN
    const apiKey = process.env.TALENTLMS_API_KEY

    if (!domain || !apiKey) {
      return NextResponse.json({
        success: false,
        message: 'TalentLMS not configured at system level',
        synced: 0,
        failed: 0,
      })
    }

    // Find all clients (we'll sync all, using their branch_id if set)
    const clients: any[] = await serverApi.get('/clients', {
      fields: 'id,name,talentlms_branch_id',
    })

    if (clients.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No clients found',
        synced: 0,
        failed: 0,
      })
    }

    const results = {
      synced: 0,
      failed: 0,
      errors: [] as Array<{ clientId: string; error: string }>,
    }

    // Sync each client (one at a time to respect rate limits)
    for (const client of clients) {
      const clientId = client.id
      try {
        const branchId = client.talentlms_branch_id || null

        // Create sync log entry
        const syncLog = await serverApi.post('/lms-training-sync-log', {
          client_id: clientId,
          sync_status: 'in_progress',
          started_at: new Date().toISOString(),
        })

        try {
          // Initialize TalentLMS client with system credentials
          const talentLMSClient = new TalentLMSClient({ domain, apiKey })

          // Fetch all data from TalentLMS - use branch filtering if available
          let talentUsers: any[]
          let talentCourses: any[]

          if (branchId) {
            // Fetch only users/courses from this branch
            [talentUsers, talentCourses] = await Promise.all([
              talentLMSClient.getUsersByBranch(branchId),
              talentLMSClient.getCoursesByBranch(branchId),
            ])
          } else {
            // Fallback: get all (for existing clients without branches)
            [talentUsers, talentCourses] = await Promise.all([
              talentLMSClient.getAllUsers(),
              talentLMSClient.getAllCourses(),
            ])
          }

          // Fetch progress for all users
          const allProgress: any[] = []
          for (const user of talentUsers) {
            try {
              const userProgress = await talentLMSClient.getUserProgress(user.id)
              allProgress.push(...userProgress.map(p => ({
                ...p,
                user_id: user.id,
              })))
            } catch (error) {
              console.error(`Error fetching progress for user ${user.id} (client ${clientId}):`, error)
            }
          }

          // Upsert users via FastAPI
          // TODO: Replace with appropriate FastAPI endpoint - bulk upsert would be more efficient
          for (const user of talentUsers) {
            await serverApi.post('/lms-training-users/upsert', {
              client_id: clientId,
              talentlms_user_id: user.id,
              login: user.login,
              first_name: user.first_name || null,
              last_name: user.last_name || null,
              email: user.email || null,
              status: user.status || null,
              level: user.level || null,
              points: user.points || 0,
              created_on: user.created_on ? new Date(user.created_on).toISOString() : null,
              last_updated: user.last_updated ? new Date(user.last_updated).toISOString() : null,
              synced_at: new Date().toISOString(),
            })
          }

          // Upsert courses via FastAPI
          // TODO: Replace with appropriate FastAPI endpoint - bulk upsert would be more efficient
          for (const course of talentCourses) {
            await serverApi.post('/lms-training-courses/upsert', {
              client_id: clientId,
              talentlms_course_id: course.id,
              name: course.name,
              code: course.code || null,
              description: course.description || null,
              category_id: course.category_id || null,
              price: course.price ? Number(course.price) : 0,
              status: course.status || null,
              created_on: course.created_on ? new Date(course.created_on).toISOString() : null,
              last_updated: course.last_updated ? new Date(course.last_updated).toISOString() : null,
              synced_at: new Date().toISOString(),
            })
          }

          // Upsert progress records via FastAPI
          // TODO: Replace with appropriate FastAPI endpoint - bulk upsert would be more efficient
          for (const progress of allProgress) {
            await serverApi.post('/lms-training-progress/upsert', {
              client_id: clientId,
              talentlms_user_id: progress.user_id,
              talentlms_course_id: progress.course_id,
              course_name: progress.course_name || '',
              progress_percent: progress.progress || 0,
              completed: progress.completed || false,
              completed_on: progress.completed_on ? new Date(progress.completed_on).toISOString() : null,
              last_accessed: progress.last_accessed ? new Date(progress.last_accessed).toISOString() : null,
              time_spent: progress.time_spent || 0,
              synced_at: new Date().toISOString(),
            })
          }

          // Recalculate metrics - fetch cached data from FastAPI
          const cachedUsers: any[] = await serverApi.get('/lms-training-users', { client_id: clientId })
          const cachedCourses: any[] = await serverApi.get('/lms-training-courses', { client_id: clientId })
          const cachedProgress: any[] = await serverApi.get('/lms-training-progress', { client_id: clientId })

          const metrics = calculateMetrics(
            cachedUsers.map(u => ({
              id: u.talentlms_user_id,
              email: u.email || '',
              first_name: u.first_name || undefined,
              last_name: u.last_name || undefined,
            })),
            cachedCourses.map(c => ({
              id: c.talentlms_course_id,
              name: c.name,
            })),
            cachedProgress.map(p => ({
              progress_percent: p.progress_percent,
              completed: p.completed,
              time_spent: p.time_spent,
              last_accessed: p.last_accessed,
              completed_on: p.completed_on,
            }))
          )

          // Calculate users with 100% completion
          const userCompletionMap = new Map<string, { total: number; completed: number }>()
          cachedProgress.forEach(p => {
            const key = p.talentlms_user_id
            if (!userCompletionMap.has(key)) {
              userCompletionMap.set(key, { total: 0, completed: 0 })
            }
            const userData = userCompletionMap.get(key)!
            userData.total++
            if (p.completed) {
              userData.completed++
            }
          })

          const usersWith100Percent = Array.from(userCompletionMap.values()).filter(
            u => u.total > 0 && u.completed === u.total
          ).length

          // Upsert metrics via FastAPI
          await serverApi.post('/lms-training-metrics/upsert', {
            client_id: clientId,
            total_users: metrics.totalUsers,
            total_courses: metrics.totalCourses,
            total_progress_records: metrics.totalProgressRecords,
            completed_courses_count: metrics.completedCoursesCount,
            in_progress_courses_count: metrics.inProgressCoursesCount,
            overall_completion_rate: metrics.overallCompletionRate,
            average_time_spent: metrics.averageTimeSpent,
            users_with_100_percent_completion: usersWith100Percent,
            recent_activity_7_days: metrics.recentActivity7Days,
            recent_activity_30_days: metrics.recentActivity30Days,
            calculated_at: new Date().toISOString(),
          })

          // Update sync log as successful
          await serverApi.patch(`/lms-training-sync-log/${syncLog.id}`, {
            sync_status: 'success',
            users_synced: talentUsers.length,
            courses_synced: talentCourses.length,
            progress_records_synced: allProgress.length,
            completed_at: new Date().toISOString(),
          })

          results.synced++
        } catch (error: any) {
          // Update sync log as failed
          await serverApi.patch(`/lms-training-sync-log/${syncLog.id}`, {
            sync_status: 'failed',
            error_message: error.message || 'Unknown error',
            completed_at: new Date().toISOString(),
          })

          results.failed++
          results.errors.push({
            clientId: clientId,
            error: error.message || 'Unknown error',
          })
          console.error(`Error syncing TalentLMS for client ${clientId}:`, error)
        }
      } catch (error: any) {
        results.failed++
        results.errors.push({
          clientId: clientId,
          error: error.message || 'Unknown error',
        })
        console.error(`Error processing client ${clientId}:`, error)
      }
    }

    return NextResponse.json({
      success: true,
      message: `Sync completed: ${results.synced} succeeded, ${results.failed} failed`,
      ...results,
    })
  } catch (error: any) {
    console.error('TalentLMS background sync error:', error)
    return NextResponse.json(
      {
        error: 'Failed to run background sync',
        details: error.message,
      },
      { status: 500 }
    )
  }
}
