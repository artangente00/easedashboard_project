# Compliance Hub - Web Application

A modern web-based compliance management platform built with Next.js, React, and TypeScript.

## Features

- **BSA Risk Assessment** - Bank Secrecy Act risk assessment and compliance tracking
- **Policy Management** - Manage and track compliance policies and procedures
- **Audit Tracker** - Track audits, findings, and remediation activities
- **Training Management** - Compliance training schedules and completion tracking
- **Incident Reporting** - Report and track compliance incidents and violations
- **Vendor Management** - Third-party vendor risk assessment and due diligence
- **Document Control** - Version control and management of compliance documents
- **Reports & Analytics** - Generate compliance reports and analytics dashboards
- **Simple Browser** - Browse the web for compliance research and resources

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Installation

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

## Project Structure

```
web-app/
├── app/                 # Next.js app directory
│   ├── layout.tsx      # Root layout
│   ├── page.tsx        # Home page
│   └── globals.css     # Global styles
├── components/         # React components
│   ├── tools/         # Individual tool components
│   └── ...
└── package.json       # Dependencies and scripts
```

## Technologies

- **Next.js 14** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Lucide React** - Icons
- **Supabase** - Backend (PostgreSQL database, Storage, Auth)
- **Prisma** - Type-safe database ORM

## Environment Variables

Before running the application, you need to set up environment variables. Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

Required environment variables:
- `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Your Supabase anonymous key
- `DATABASE_URL` - PostgreSQL connection string (for Prisma)
- `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` - Mapbox access token for interactive maps (get one at https://account.mapbox.com/)

See `.env.example` for all required variables.

## Deploying to Vercel (Supabase + Prisma)

Follow these steps to deploy your application to Vercel:

### Prerequisites

1. **Supabase Project**: Ensure your Supabase project is set up and database migrations are applied
2. **GitHub Account**: You'll need a GitHub repository
3. **Vercel Account**: Sign up at [vercel.com](https://vercel.com) (Pro plan recommended)

### Step 1: Prepare Your Local Environment

1. **Install dependencies** (if not already done):
   ```bash
   npm install
   ```

2. **Generate Prisma Client**:
   ```bash
   npx prisma generate
   ```

3. **Apply database migrations** (if you have migrations):
   ```bash
   npx prisma migrate deploy
   ```
   
   Or if you're using `db push`:
   ```bash
   npx prisma db push
   ```

### Step 2: Initialize Git and Push to GitHub

1. **Initialize git repository** (if not already initialized):
   ```bash
   git init
   ```

2. **Add all files**:
   ```bash
   git add .
   ```

3. **Create initial commit**:
   ```bash
   git commit -m "Initial commit - ready for Vercel deployment"
   ```

4. **Add your GitHub repository as remote**:
   ```bash
   git remote add origin https://github.com/your-username/your-repo-name.git
   ```

5. **Push to GitHub**:
   ```bash
   git branch -M main
   git push -u origin main
   ```

### Step 3: Deploy to Vercel

1. **Import your GitHub repository**:
   - Go to [vercel.com/dashboard](https://vercel.com/dashboard)
   - Click "Add New..." → "Project"
   - Import your GitHub repository
   - Vercel will auto-detect Next.js

2. **Configure project settings**:
   - **Framework Preset**: Next.js (should be auto-detected)
   - **Root Directory**: `web-app` (if your project is in a subdirectory)
   - **Build Command**: `npm run build` (should be auto-detected)
   - **Output Directory**: `.next` (should be auto-detected)
   - **Install Command**: `npm install` (should be auto-detected)

3. **Set environment variables**:
   - In the "Environment Variables" section, add all variables from `.env.example`:
     - `NEXT_PUBLIC_SUPABASE_URL` → Your Supabase project URL
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → Your Supabase anonymous key
     - `DATABASE_URL` → Your Supabase PostgreSQL connection string (use **Connection Pooling** mode)
     - `SUPABASE_SERVICE_ROLE_KEY` (optional) → Your service role key (if needed)
   
   **Important**: 
   - Set these for **Production**, **Preview**, and **Development** environments
   - For `DATABASE_URL`, use the **Connection Pooling** connection string from Supabase (port 6543 with `?pgbouncer=true`)
   - Never commit `.env.local` to git

4. **Deploy**:
   - Click "Deploy"
   - Vercel will build and deploy your application
   - The first deployment may take a few minutes

### Step 4: Post-Deployment

1. **Verify Prisma Client generation**:
   - Check the build logs to ensure `prisma generate` ran successfully
   - If you see Prisma errors, ensure `DATABASE_URL` is set correctly

2. **Test your application**:
   - Visit your Vercel deployment URL
   - Test database connections and Supabase features

3. **Set up custom domain** (optional):
   - In Vercel project settings → Domains
   - Add your custom domain

### Important Notes

- **Database Migrations**: If you have Prisma migrations, run `npx prisma migrate deploy` against your production Supabase database before or immediately after the first deployment
- **Connection Pooling**: Always use Supabase's connection pooling mode (`?pgbouncer=true`) for serverless environments like Vercel
- **Environment Variables**: Never commit `.env.local` to git. Always use Vercel's environment variable settings
- **Build Time**: The build script includes `prisma generate` to ensure Prisma Client is generated during build
- **Postinstall Hook**: Added `postinstall` script to generate Prisma Client automatically after `npm install`

### Troubleshooting

**Build fails with Prisma errors**:
- Ensure `DATABASE_URL` is set correctly in Vercel environment variables
- Check that you're using the connection pooling URL (port 6543)

**Database connection errors**:
- Verify your Supabase project is active (not paused)
- Check that your IP is allowed in Supabase (if IP restrictions are enabled)
- Ensure you're using the connection pooling URL format

**Missing environment variables**:
- Double-check all variables from `.env.example` are set in Vercel
- Ensure variables are set for the correct environment (Production/Preview/Development)

