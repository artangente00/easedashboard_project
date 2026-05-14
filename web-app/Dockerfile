# Stage 1: Dependencies
FROM node:20-slim AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps 2>/dev/null || npm install --legacy-peer-deps

# Stage 2: Build
FROM node:20-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

# Per-env NEXT_PUBLIC_* values. Defaults are prod so existing deploy.yml
# (which passes no build-args) keeps building prod images unchanged.
# deploy-staging.yml passes staging values as --build-arg to bake a
# staging-specific frontend bundle. Next.js inlines NEXT_PUBLIC_* into
# both client AND server bundles at build time — runtime env can't
# override a baked-in value.
# NEXT_PUBLIC_SERVICE_KEY removed — service keys must NEVER be in browser bundles.
# Browser auth uses Cognito JWT. Server-to-server uses FASTAPI_SERVICE_KEY (runtime env only).
ARG NEXT_PUBLIC_API_BASE=https://easecompliance.ai/api/v1
ARG NEXT_PUBLIC_API_URL=https://easecompliance.ai/api/v1
ARG NEXT_PUBLIC_COGNITO_USER_POOL_ID=us-east-1_Viy84suk7
ARG NEXT_PUBLIC_COGNITO_CLIENT_ID=1kqcci0kp7aui928t4peb2lghg
ARG NEXT_PUBLIC_COGNITO_DOMAIN=https://ease-dashboard.auth.us-east-1.amazoncognito.com
# Sentry DSN — public by design (Sentry docs confirm); baked at build time.
ARG NEXT_PUBLIC_SENTRY_DSN=https://ca3fa345321f4d0252655b808540555e@o4511266524692480.ingest.us.sentry.io/4511266528952320
ARG NEXT_PUBLIC_SENTRY_ENV=production
# Git SHA baked into both client and server bundles so Sentry can pin every
# error to the exact deploy. Empty default → release: "unknown" at runtime,
# which is no worse than the prior no-release state.
ARG NEXT_PUBLIC_GIT_SHA=

ENV NEXT_PUBLIC_API_BASE=$NEXT_PUBLIC_API_BASE
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_COGNITO_USER_POOL_ID=$NEXT_PUBLIC_COGNITO_USER_POOL_ID
ENV NEXT_PUBLIC_COGNITO_CLIENT_ID=$NEXT_PUBLIC_COGNITO_CLIENT_ID
ENV NEXT_PUBLIC_COGNITO_DOMAIN=$NEXT_PUBLIC_COGNITO_DOMAIN
ENV NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN
ENV NEXT_PUBLIC_SENTRY_ENV=$NEXT_PUBLIC_SENTRY_ENV
ENV NEXT_PUBLIC_GIT_SHA=$NEXT_PUBLIC_GIT_SHA
ENV GIT_SHA=$NEXT_PUBLIC_GIT_SHA

ENV NODE_OPTIONS=--max-old-space-size=4096
RUN npm run build

# Stage 3: Production
FROM node:20-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
