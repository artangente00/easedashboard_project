# Frontend Auth Swap: Clerk → AWS Cognito

## Current State
- Uses @clerk/nextjs for auth
- ClerkProvider wraps the app in layout.tsx
- useUser(), useAuth(), useOrganization() hooks throughout
- Clerk middleware in middleware.ts
- API calls use Clerk JWT tokens

## Target
- AWS Cognito with amazon-cognito-identity-js or @aws-amplify/auth
- Cognito Pool ID: us-east-1_Viy84suk7
- Client ID: 1kqcci0kp7aui928t4peb2lghg
- Domain: https://ease-dashboard.auth.us-east-1.amazoncognito.com
- Groups: super_admin, admin, team_member, client_admin, client_viewer

## What to Do

### 1. Install deps
```bash
npm install amazon-cognito-identity-js @aws-amplify/auth @aws-amplify/core
npm uninstall @clerk/nextjs
```

### 2. Create lib/cognito.ts
- Configure Amplify with Cognito settings
- Export auth helpers: signIn, signOut, getCurrentUser, getSession, getIdToken

### 3. Create lib/auth-context.tsx (React Context)
- AuthProvider that wraps the app (replaces ClerkProvider)
- Provides: user, isAuthenticated, isLoading, signIn, signOut, userGroups
- Checks Cognito session on mount
- Handles token refresh

### 4. Create middleware.ts (Next.js middleware)
- Check for Cognito JWT in cookies
- Redirect unauthenticated users to /login
- Allow /login, /health, /_next, /favicon.ico without auth

### 5. Update layout.tsx
- Replace ClerkProvider with AuthProvider
- Remove @clerk/nextjs imports

### 6. Create app/login/page.tsx
- Cognito login form (email + password)
- Handle FORCE_CHANGE_PASSWORD for first login
- Handle MFA challenge (TOTP)
- Redirect to /dashboard on success

### 7. Find and replace all Clerk hooks
- `useUser()` → `useAuth()` from our context
- `useAuth()` → `useAuth()` from our context  
- `useOrganization()` → get org from user custom attributes
- `<SignedIn>` / `<SignedOut>` → conditional render on isAuthenticated
- `<UserButton>` → custom user menu component

### 8. Update API calls
- Replace Clerk token with Cognito JWT
- lib/api-auth.ts already exists — update to use Cognito tokens

### 9. Environment variables
Add to .env.local:
```
NEXT_PUBLIC_COGNITO_USER_POOL_ID=us-east-1_Viy84suk7
NEXT_PUBLIC_COGNITO_CLIENT_ID=1kqcci0kp7aui928t4peb2lghg
NEXT_PUBLIC_COGNITO_DOMAIN=https://ease-dashboard.auth.us-east-1.amazoncognito.com
NEXT_PUBLIC_API_BASE=https://easecompliance.ai/api/v1
```

## Files that reference Clerk (must update ALL):
Search for: @clerk/nextjs, useUser, useAuth, useOrganization, ClerkProvider, SignedIn, SignedOut, UserButton, currentUser, auth()
