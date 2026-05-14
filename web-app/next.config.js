/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'drive.google.com',
        pathname: '/uc/**',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/**',
      },
    ],
  },
  // Increase body size limit for file uploads (4.5MB default, increase to 10MB)
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
    // Tree-shake heavy icon/UI libs into per-icon imports at build time.
    // lucide-react has 323 imports across the app; without this flag,
    // Next bundles the whole module graph per route.
    // https://nextjs.org/docs/app/api-reference/next-config-js/optimizePackageImports
    optimizePackageImports: ['lucide-react'],
  },
}

// Wrap with Sentry's Next.js plugin when available. If @sentry/nextjs isn't
// installed or SENTRY_DSN isn't set, fall back to the plain config — this
// keeps the module safe during the transitional period before the package
// lands in the image + before Tim provides a DSN.
let exported = nextConfig
try {
  const { withSentryConfig } = require('@sentry/nextjs')
  exported = withSentryConfig(nextConfig, {
    silent: true,
    // Only upload source maps to Sentry when the auth token is present
    // (CI). Without it, sentry-cli skips the upload rather than failing.
    org: process.env.SENTRY_ORG,
    project: process.env.SENTRY_PROJECT,
    authToken: process.env.SENTRY_AUTH_TOKEN,
    widenClientFileUpload: true,
    hideSourceMaps: true,
    disableLogger: true,
  })
} catch (e) {
  // @sentry/nextjs not installed yet — use plain config. This branch goes
  // away once npm install runs in the Docker build.
}

module.exports = exported

