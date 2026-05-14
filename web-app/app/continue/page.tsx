import { auth } from '@/lib/auth-helpers'
import { redirect } from 'next/navigation'
import { serverApi } from '@/lib/api-client'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

type ContinuePageProps = {
  searchParams?: Promise<{ returnTo?: string }>
}

function toSafeRelativePath(returnTo?: string): string | null {
  if (!returnTo) return null
  try {
    if (returnTo.startsWith('http://') || returnTo.startsWith('https://')) {
      const u = new URL(returnTo)
      return `${u.pathname}${u.search}${u.hash}`
    }
    if (returnTo.startsWith('/')) return returnTo
    return null
  } catch {
    return null
  }
}

export default async function ContinuePage({ searchParams }: ContinuePageProps) {
  const { userId } = await auth()

  if (!userId) {
    redirect('/login')
  }

  // Try to get user role from FastAPI — determines whether to redirect to
  // client page (external users) or dashboard (internal EASE team)
  const params = await searchParams
  const returnTo = params?.returnTo

  let user: any = null
  try {
    user = await serverApi.get('/auth/me')
  } catch {
    // API call failed — fall through to default redirect
  }

  if (user?.client_id && user?.is_ease_team !== true) {
    redirect(`/clients/${user.client_id}`)
  }

  const safeReturnTo = toSafeRelativePath(returnTo)
  redirect(safeReturnTo || '/dashboard')
}
