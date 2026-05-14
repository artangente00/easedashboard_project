import { auth } from '@/lib/auth-helpers'
import { TokenRefreshProvider } from '@/components/TokenRefreshProvider'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth()

  // If not signed in, let middleware handle redirect.
  if (!userId) return children

  // Client-portal redirect is handled client-side in DashboardPage (useEffect)
  // to avoid blocking HTML delivery with a server-side API call.

  return <TokenRefreshProvider>{children}</TokenRefreshProvider>
}
