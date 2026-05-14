# CRITICAL: Fix Frontend Build and Deploy

## The Problem
The Next.js frontend fails to build with these errors:
1. `Module not found: Can't resolve 'aws-amplify/auth'` — Amplify not installed
2. Prisma postinstall tries to run `prisma generate` — no schema file in Docker
3. Possible other import errors from the Clerk→Cognito and Supabase→FastAPI swaps

## Step 1: Fix Dependencies
```bash
npm install @aws-amplify/auth @aws-amplify/core amazon-cognito-identity-js --legacy-peer-deps
```

Also check if api-client.ts uses `aws-amplify/auth` or `@aws-amplify/auth` — the import path matters. Fix to use `@aws-amplify/auth`.

## Step 2: Fix All Build Errors
Run `npm run build` and fix EVERY error. Common issues:
- Wrong import paths (aws-amplify vs @aws-amplify)
- Missing type exports from removed Clerk/Supabase packages
- References to deleted files (supabase.ts, clerk utils)
- Prisma client imports that no longer work without schema

For Prisma: since we're migrating away, either:
- Keep @prisma/client but create a minimal prisma/schema.prisma with just the datasource
- OR remove all Prisma imports and replace with API client calls

## Step 3: Ensure next.config.js has `output: 'standalone'`
Already added — verify it's there.

## Step 4: Verify Clean Build
```bash
npm run build
```
Must succeed with zero errors.

## Step 5: Build Docker Image
```bash
docker build --platform linux/arm64 -t 038329057502.dkr.ecr.us-east-1.amazonaws.com/ease-dashboard-frontend:latest --no-cache .
```

## Step 6: Push to ECR
```bash
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 038329057502.dkr.ecr.us-east-1.amazonaws.com
docker push 038329057502.dkr.ecr.us-east-1.amazonaws.com/ease-dashboard-frontend:latest
```

## Step 7: Deploy to ECS
```bash
aws ecs update-service --cluster ease-dashboard --service ease-dashboard-frontend --force-new-deployment --region us-east-1
```

## Step 8: Verify
Wait 2 minutes, then:
```bash
curl -s https://easecompliance.ai
```
Should return HTML (the Next.js app).

## Environment
- ECR: 038329057502.dkr.ecr.us-east-1.amazonaws.com/ease-dashboard-frontend
- ECS Cluster: ease-dashboard
- ECS Service: ease-dashboard-frontend
- ALB: routes default traffic (non /api/*) to frontend on port 3000
- Domain: easecompliance.ai

## IMPORTANT
- Use --legacy-peer-deps for all npm installs
- Build for linux/arm64 platform
- Use --no-cache on docker build
- If a file has too many errors to fix quickly, comment out the broken imports and add TODO comments
- The goal is a WORKING build that loads in the browser, not perfection

When completely finished, run: openclaw system event --text "Done: Frontend built, pushed to ECR, deployed to ECS — easecompliance.ai is live" --mode now
