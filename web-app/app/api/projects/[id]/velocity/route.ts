export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/projects/[id]/velocity - Get velocity metrics for a project
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Fetch project with tasks from FastAPI
    const project = await serverApi.get(`/projects/${id}`)

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      )
    }

    const tasks = project.tasks || []
    const now = new Date()
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)

    // Tasks completed this week
    const tasksCompletedThisWeek = tasks.filter((t: any) => {
      if (t.status !== 'DONE' || !t.completedAt) return false
      const completed = new Date(t.completedAt)
      return completed >= oneWeekAgo
    }).length

    // Tasks completed last week
    const tasksCompletedLastWeek = tasks.filter((t: any) => {
      if (t.status !== 'DONE' || !t.completedAt) return false
      const completed = new Date(t.completedAt)
      return completed >= twoWeeksAgo && completed < oneWeekAgo
    }).length

    // Calculate average completion time
    const completedTasks = tasks.filter((t: any) =>
      t.status === 'DONE' && t.completedAt && t.createdAt
    )

    let totalCompletionTime = 0
    let completionCount = 0

    completedTasks.forEach((task: any) => {
      const created = new Date(task.createdAt)
      const completed = new Date(task.completedAt!)
      const days = (completed.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)
      if (days > 0 && days < 365) { // Filter out outliers
        totalCompletionTime += days
        completionCount++
      }
    })

    const averageCompletionTime = completionCount > 0
      ? totalCompletionTime / completionCount
      : 0

    // Calculate throughput (tasks per week)
    const allCompletedTasks = tasks.filter((t: any) => t.status === 'DONE' && t.completedAt)
    const oldestCompletion = allCompletedTasks.length > 0
      ? Math.min(...allCompletedTasks.map((t: any) => new Date(t.completedAt!).getTime()))
      : now.getTime()
    const weeksSinceStart = Math.max(1, (now.getTime() - oldestCompletion) / (1000 * 60 * 60 * 24 * 7))
    const throughput = allCompletedTasks.length / weeksSinceStart

    // Generate burndown data (last 7 days)
    const burndownData = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      const dateStart = new Date(date)
      dateStart.setHours(0, 0, 0, 0)
      const dateEnd = new Date(date)
      dateEnd.setHours(23, 59, 59, 999)

      // Count tasks that were not done by this date
      const remaining = tasks.filter((t: any) => {
        if (t.status === 'DONE' && t.completedAt) {
          const completed = new Date(t.completedAt)
          return completed > dateEnd
        }
        return t.status !== 'DONE'
      }).length

      burndownData.push({
        date: dateStart.toISOString(),
        remaining,
      })
    }

    return NextResponse.json({
      tasksCompletedThisWeek,
      tasksCompletedLastWeek,
      averageCompletionTime,
      throughput,
      burndownData,
    })
  } catch (error: any) {
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      )
    }
    console.error('Error fetching velocity metrics:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch velocity metrics' },
      { status: 500 }
    )
  }
}
