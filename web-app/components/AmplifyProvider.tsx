'use client'

/**
 * AmplifyProvider — must be imported in root layout.tsx
 *
 * Amplify v6 + Next.js App Router requires Amplify.configure() to be called
 * in a dedicated 'use client' module that is loaded during client hydration,
 * before any auth operations are attempted.
 *
 * Importing lib/cognito.ts alone is insufficient because App Router's module
 * cache can cause the configure call to be skipped during client-side hydration.
 */

import { Amplify } from '@aws-amplify/core'

Amplify.configure(
  {
    Auth: {
      Cognito: {
        userPoolId: process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || 'us-east-1_Viy84suk7',
        userPoolClientId: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || '1kqcci0kp7aui928t4peb2lghg',
      },
    },
  },
  { ssr: true }
)

export default function AmplifyProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
