import type { Metadata } from 'next'
import './globals.css'
import AmplifyProvider from '@/components/AmplifyProvider'
import { ClientProvider } from '@/context/ClientContext'
import { AuthProvider } from '@/context/AuthContext'
import { ThemeProvider } from '@/context/ThemeContext'
import { SettingsProvider } from '@/context/SettingsContext'
import ErrorBoundary from '@/components/ErrorBoundary'
import ConditionalAnalytics from '@/components/ConditionalAnalytics'
import ToastContainer from '@/components/ui/Toast'
import { QueryProvider } from '@/lib/query-provider'

export const metadata: Metadata = {
  title: 'EASE Dashboard',
  description: 'Centralized compliance management platform',
  icons: {
    icon: '/favicon.png',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AmplifyProvider>
          <ErrorBoundary>
            <ThemeProvider>
              <SettingsProvider>
                <AuthProvider>
                  <QueryProvider>
                    <ClientProvider>{children}</ClientProvider>
                  </QueryProvider>
                </AuthProvider>
              </SettingsProvider>
            </ThemeProvider>
          </ErrorBoundary>
          <ToastContainer />
          <ConditionalAnalytics />
        </AmplifyProvider>
      </body>
    </html>
  )
}
