const { Document, Packer, Paragraph, Table, TableRow, TableCell, TextRun, PageBreak, AlignmentType, BorderStyle, VerticalAlign, Header, Footer, SectionProperties, PageSize, PageMargins, convertInchesToTwip } = require('docx');
const fs = require('fs');
const path = require('path');

const PRIMARY_COLOR = '035f9e';
const ACCENT_COLOR = 'a3cf58';

const doc = new Document({
  sections: [{
    properties: {
      page: {
        margins: {
          top: convertInchesToTwip(1),
          right: convertInchesToTwip(1),
          bottom: convertInchesToTwip(1),
          left: convertInchesToTwip(1),
        },
      },
    },
    headers: {
      default: new Header({
        children: [
          new Paragraph({
            text: 'EASE Compliance Advisors — Engineering Review',
            style: 'Normal',
            alignment: AlignmentType.CENTER,
            border: {
              bottom: {
                color: PRIMARY_COLOR,
                space: 6,
                style: BorderStyle.SINGLE,
                size: 3,
              },
            },
            spacing: { after: 200 },
          }),
        ],
      }),
    },
    footers: {
      default: new Footer({
        children: [
          new Paragraph({
            text: '',
            alignment: AlignmentType.CENTER,
            spacing: { before: 400 },
          }),
        ],
      }),
    },
    children: [
      // TITLE PAGE
      new Paragraph({
        text: '',
        spacing: { after: 600 },
      }),
      new Paragraph({
        text: '',
        spacing: { after: 600 },
      }),
      new Paragraph({
        text: 'EASE Compliance Advisors',
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        font: 'Arial',
        size: 48,
        bold: true,
        color: PRIMARY_COLOR,
      }),
      new Paragraph({
        text: 'Comprehensive Engineering Review',
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        font: 'Arial',
        size: 32,
        bold: true,
        color: PRIMARY_COLOR,
      }),
      new Paragraph({
        text: 'Architecture, Security, Scalability & Design Assessment',
        alignment: AlignmentType.CENTER,
        spacing: { after: 400 },
        font: 'Arial',
        size: 16,
        italics: true,
        color: ACCENT_COLOR,
      }),
      new Paragraph({
        text: '─────────────────────────────────',
        alignment: AlignmentType.CENTER,
        font: 'Arial',
        size: 12,
        color: PRIMARY_COLOR,
        spacing: { after: 400 },
      }),
      new Paragraph({
        text: '',
        spacing: { after: 400 },
      }),
      new Paragraph({
        text: 'Date: March 1, 2026',
        alignment: AlignmentType.CENTER,
        font: 'Arial',
        size: 12,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'Prepared for: Chloe Brown, CTO',
        alignment: AlignmentType.CENTER,
        font: 'Arial',
        size: 12,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'By: Senior Engineering Review Team',
        alignment: AlignmentType.CENTER,
        font: 'Arial',
        size: 12,
        spacing: { after: 600 },
      }),

      new PageBreak(),

      // TABLE OF CONTENTS
      new Paragraph({
        text: 'Table of Contents',
        style: 'Heading1',
        font: 'Arial',
        size: 24,
        bold: true,
        color: PRIMARY_COLOR,
        spacing: { after: 400 },
      }),
      new Paragraph({
        text: '1. Executive Summary',
        font: 'Arial',
        size: 11,
        spacing: { after: 120 },
      }),
      new Paragraph({
        text: '2. Grading Summary Table',
        font: 'Arial',
        size: 11,
        spacing: { after: 120 },
      }),
      new Paragraph({
        text: '3. What\'s Working Well',
        font: 'Arial',
        size: 11,
        spacing: { after: 120 },
      }),
      new Paragraph({
        text: '4. Critical Issues (Fix Immediately)',
        font: 'Arial',
        size: 11,
        spacing: { after: 120 },
      }),
      new Paragraph({
        text: '5. Architecture Deep Dive',
        font: 'Arial',
        size: 11,
        spacing: { after: 120 },
      }),
      new Paragraph({
        text: '6. Scalability Assessment',
        font: 'Arial',
        size: 11,
        spacing: { after: 120 },
      }),
      new Paragraph({
        text: '7. API Design & Optimization',
        font: 'Arial',
        size: 11,
        spacing: { after: 120 },
      }),
      new Paragraph({
        text: '8. What You Don\'t Know You Don\'t Know',
        font: 'Arial',
        size: 11,
        spacing: { after: 120 },
      }),
      new Paragraph({
        text: '9. Recommended Action Plan',
        font: 'Arial',
        size: 11,
        spacing: { after: 120 },
      }),
      new Paragraph({
        text: '10. Final Assessment',
        font: 'Arial',
        size: 11,
        spacing: { after: 400 },
      }),

      new PageBreak(),

      // SECTION 1: EXECUTIVE SUMMARY
      new Paragraph({
        text: '1. Executive Summary',
        style: 'Heading1',
        font: 'Arial',
        size: 24,
        bold: true,
        color: PRIMARY_COLOR,
        spacing: { after: 400 },
      }),
      new Paragraph({
        text: 'Overall Grade: C+ (2.3/4.0 GPA Equivalent)',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 300 },
      }),
      new Paragraph({
        text: 'The EASE platform demonstrates strong product-market fit and solid authentication architecture, but carries significant technical debt across security, frontend architecture, and scalability. Several issues are critical and should be addressed before scaling beyond current customer count. The platform is functional for current scale (~50 clients) but will face serious challenges at 200+ clients without intervention.',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      new PageBreak(),

      // SECTION 2: GRADING SUMMARY TABLE
      new Paragraph({
        text: '2. Grading Summary Table',
        style: 'Heading1',
        font: 'Arial',
        size: 24,
        bold: true,
        color: PRIMARY_COLOR,
        spacing: { after: 300 },
      }),
      createGradingTable(),
      new Paragraph({
        text: '',
        spacing: { after: 400 },
      }),

      new PageBreak(),

      // SECTION 3: WHAT'S WORKING WELL
      new Paragraph({
        text: '3. What\'s Working Well',
        style: 'Heading1',
        font: 'Arial',
        size: 24,
        bold: true,
        color: PRIMARY_COLOR,
        spacing: { after: 300 },
      }),
      new Paragraph({
        text: 'Cognito/JWT Authentication (B+)',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 150 },
      }),
      new Paragraph({
        text: 'Well-implemented edge middleware verification in Next.js, proper token refresh flows, session management. This is the strongest part of the stack.',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: 'Multi-Tenant Data Model',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 150 },
      }),
      new Paragraph({
        text: 'PostgreSQL RLS approach is architecturally sound. Session variable pattern (app.current_client_id, app.is_ease_team) is a good design.',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: 'Product-Market Fit',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 150 },
      }),
      new Paragraph({
        text: '$104K MRR, 33 active subscriptions, growing. The product solves a real problem for mortgage compliance.',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: 'Tech Stack Choices',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 150 },
      }),
      new Paragraph({
        text: 'Next.js 14 + FastAPI + PostgreSQL + AWS is a solid, modern stack for a SaaS platform.',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: 'Domain Knowledge Encoding',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 150 },
      }),
      new Paragraph({
        text: 'The compliance domain logic (NMLS integration, state licensing, Harbor Compliance mapping) is well-thought-out.',
        font: 'Arial',
        size: 11,
        spacing: { after: 400 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      new PageBreak(),

      // SECTION 4: CRITICAL ISSUES
      new Paragraph({
        text: '4. Critical Issues (Fix Immediately)',
        style: 'Heading1',
        font: 'Arial',
        size: 24,
        bold: true,
        color: PRIMARY_COLOR,
        spacing: { after: 300 },
      }),

      // 4.1
      new Paragraph({
        text: '4.1 SQL Injection Vulnerability — 46 Instances (Grade: F)',
        font: 'Arial',
        size: 12,
        bold: true,
        color: 'cc0000',
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'The backend uses Python f-strings for SQL query construction with "# noqa: S608" suppression comments. This is the most dangerous pattern in the codebase.',
        font: 'Arial',
        size: 11,
        spacing: { after: 200 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      createCodeBlock('query = f"SELECT * FROM clients WHERE id = \'{client_id}\'"  # noqa: S608'),
      new Paragraph({
        text: 'This bypasses Bandit security linting AND creates direct SQL injection vectors. Every one of these 46 instances is a potential data breach.',
        font: 'Arial',
        size: 11,
        spacing: { after: 200 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: 'FIX: Replace ALL f-string SQL with parameterized queries using psycopg2\'s %s placeholders or SQLAlchemy.',
        font: 'Arial',
        size: 11,
        bold: true,
        color: 'cc0000',
        spacing: { after: 400 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      // 4.2
      new Paragraph({
        text: '4.2 Database Credentials in Repository (.env exposed)',
        font: 'Arial',
        size: 12,
        bold: true,
        color: 'cc0000',
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'The .env file with production database credentials appears to be in the repository. This means anyone with repo access has direct database access.',
        font: 'Arial',
        size: 11,
        spacing: { after: 200 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: 'FIX: Remove .env from repo, rotate ALL credentials immediately, use AWS Secrets Manager or Parameter Store.',
        font: 'Arial',
        size: 11,
        bold: true,
        color: 'cc0000',
        spacing: { after: 400 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      // 4.3
      new Paragraph({
        text: '4.3 Authentication Tokens in JS-Accessible Cookies',
        font: 'Arial',
        size: 12,
        bold: true,
        color: 'cc0000',
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'Auth tokens are stored in cookies without the HttpOnly flag, making them accessible to JavaScript and vulnerable to XSS attacks.',
        font: 'Arial',
        size: 11,
        spacing: { after: 200 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: 'FIX: Set HttpOnly, Secure, SameSite=Strict on all auth cookies.',
        font: 'Arial',
        size: 11,
        bold: true,
        color: 'cc0000',
        spacing: { after: 400 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      // 4.4
      new Paragraph({
        text: '4.4 Public Debug Endpoint (/api/debug)',
        font: 'Arial',
        size: 12,
        bold: true,
        color: 'cc0000',
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'A debug endpoint is exposed in production with no authentication. This leaks server configuration, environment variables, and internal state.',
        font: 'Arial',
        size: 11,
        spacing: { after: 200 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: 'FIX: Remove entirely or gate behind admin auth + IP allowlist.',
        font: 'Arial',
        size: 11,
        bold: true,
        color: 'cc0000',
        spacing: { after: 400 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      // 4.5
      new Paragraph({
        text: '4.5 No Content Security Policy (CSP)',
        font: 'Arial',
        size: 12,
        bold: true,
        color: 'cc0000',
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'Zero CSP headers means any injected script runs with full privileges. Combined with the XSS-vulnerable cookies, this is a compounding risk.',
        font: 'Arial',
        size: 11,
        spacing: { after: 200 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: 'FIX: Implement strict CSP headers in next.config.js and middleware.',
        font: 'Arial',
        size: 11,
        bold: true,
        color: 'cc0000',
        spacing: { after: 400 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      // 4.6
      new Paragraph({
        text: '4.6 TypeScript & ESLint Disabled in Builds',
        font: 'Arial',
        size: 12,
        bold: true,
        color: 'cc0000',
        spacing: { after: 200 },
      }),
      createCodeBlock('// next.config.js\ntypescript: { ignoreBuildErrors: true },\neslint: { ignoreDuringBuilds: true }'),
      new Paragraph({
        text: 'This means type errors and lint violations are silently deployed to production. You\'re flying blind.',
        font: 'Arial',
        size: 11,
        spacing: { after: 200 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: 'FIX: Enable both, fix errors incrementally (even if it takes weeks).',
        font: 'Arial',
        size: 11,
        bold: true,
        color: 'cc0000',
        spacing: { after: 400 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      new PageBreak(),

      // SECTION 5: ARCHITECTURE DEEP DIVE
      new Paragraph({
        text: '5. Architecture Deep Dive',
        style: 'Heading1',
        font: 'Arial',
        size: 24,
        bold: true,
        color: PRIMARY_COLOR,
        spacing: { after: 300 },
      }),

      new Paragraph({
        text: '5.1 Backend Architecture (Grade: B)',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'FastAPI backend is well-structured with clear separation of concerns. The router pattern is clean. However:',
        font: 'Arial',
        size: 11,
        spacing: { after: 150 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: '• Raw SQL everywhere instead of an ORM layer — makes migrations dangerous',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• No database migration tool (Alembic) detected',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• Connection pool limited to 5+5 per ECS task — will exhaust at 4+ concurrent tasks',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• No retry logic or circuit breaker patterns',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• No request/response validation schemas (Pydantic models underutilized)',
        font: 'Arial',
        size: 11,
        spacing: { after: 400 },
      }),

      new Paragraph({
        text: '5.2 Frontend Architecture (Grade: D+)',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'This is the weakest area:',
        font: 'Arial',
        size: 11,
        spacing: { after: 150 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: '• Layout.tsx is a 36KB monolith — should be decomposed into feature modules',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• 241 components with no code splitting — entire app loads on first paint',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• 1.3GB .next build directory indicates serious bundle size issues',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• No Server-Side Rendering (SSR) despite using Next.js 14 (App Router)',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• No React.lazy() or dynamic imports anywhere',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• TanStack React Query is present but inconsistently used',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• No error boundaries — one component crash takes down the page',
        font: 'Arial',
        size: 11,
        spacing: { after: 400 },
      }),

      new Paragraph({
        text: '5.3 Database Layer (Grade: B-)',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: '• PostgreSQL 15 with RLS is the right choice',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• BUT: RLS policies have gaps — not all tables are covered',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• No database migration tooling detected',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• Raw SQL with f-strings (see SQL injection above)',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• No read replicas configured — all queries hit primary',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• Missing indexes likely (no index audit in codebase)',
        font: 'Arial',
        size: 11,
        spacing: { after: 400 },
      }),

      new Paragraph({
        text: '5.4 Multi-Tenant Isolation (Grade: B-)',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'The RLS approach is architecturally sound but implementation has gaps:',
        font: 'Arial',
        size: 11,
        spacing: { after: 150 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: '• Session variables (app.current_client_id) set per-connection — race condition risk in connection pooling',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• Not all tables have RLS policies enabled',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• Some API routes bypass RLS by using admin connections',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• No tenant isolation testing framework',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• Cross-tenant data leakage is possible through uncovered tables',
        font: 'Arial',
        size: 11,
        spacing: { after: 400 },
      }),

      new PageBreak(),

      // SECTION 6: SCALABILITY
      new Paragraph({
        text: '6. Scalability Assessment (Grade: D+)',
        style: 'Heading1',
        font: 'Arial',
        size: 24,
        bold: true,
        color: PRIMARY_COLOR,
        spacing: { after: 300 },
      }),
      new Paragraph({
        text: 'Current architecture will hit walls at these thresholds:',
        font: 'Arial',
        size: 11,
        spacing: { after: 200 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: '• 50-100 clients: Current state, mostly functional',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• 100-200 clients: Connection pool exhaustion, API response time degradation',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• 200-500 clients: Frontend load times become unacceptable, need CDN + code splitting',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• 500+ clients: Need read replicas, caching layer, background job queue, horizontal scaling',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
      }),
      new Paragraph({
        text: 'Key Bottlenecks:',
        font: 'Arial',
        size: 11,
        bold: true,
        spacing: { after: 150 },
      }),
      new Paragraph({
        text: '1. Connection pool: 5+5 connections per ECS task is critically low',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '2. No caching layer: ElastiCache (Redis) is provisioned but barely used',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '3. No background job processing: Compliance checks run synchronously',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '4. No CDN for static assets',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '5. Single-region deployment',
        font: 'Arial',
        size: 11,
        spacing: { after: 400 },
      }),

      new PageBreak(),

      // SECTION 7: API DESIGN
      new Paragraph({
        text: '7. API Design & Optimization (Grade: B)',
        style: 'Heading1',
        font: 'Arial',
        size: 24,
        bold: true,
        color: PRIMARY_COLOR,
        spacing: { after: 300 },
      }),
      new Paragraph({
        text: 'Strengths:',
        font: 'Arial',
        size: 11,
        bold: true,
        spacing: { after: 150 },
      }),
      new Paragraph({
        text: '• RESTful patterns are mostly consistent',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• API routes in Next.js properly proxy to FastAPI',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• NMLS ID as cross-system identifier is elegant',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
      }),
      new Paragraph({
        text: 'Weaknesses:',
        font: 'Arial',
        size: 11,
        bold: true,
        spacing: { after: 150 },
      }),
      new Paragraph({
        text: '• No API versioning strategy',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• No rate limiting on any endpoint',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• No response pagination standards (some paginate, some don\'t)',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• No request validation middleware',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• API responses aren\'t typed (no OpenAPI schema generation from FastAPI, which supports it natively)',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• 369 API routes — many likely redundant or unused',
        font: 'Arial',
        size: 11,
        spacing: { after: 400 },
      }),

      new PageBreak(),

      // SECTION 8: WHAT YOU DON'T KNOW
      new Paragraph({
        text: '8. What You Don\'t Know You Don\'t Know',
        style: 'Heading1',
        font: 'Arial',
        size: 24,
        bold: true,
        color: PRIMARY_COLOR,
        spacing: { after: 300 },
      }),
      new Paragraph({
        text: 'This section covers blind spots — things that aren\'t broken yet but will cause problems:',
        font: 'Arial',
        size: 11,
        italics: true,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      new Paragraph({
        text: '8.1 You Have Zero Webhook Handling',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'Stripe integration has ZERO webhooks configured. This means:',
        font: 'Arial',
        size: 11,
        spacing: { after: 150 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: '• Failed payments aren\'t caught automatically',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• Subscription changes aren\'t synced',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• 9.4% failed payment rate ($6,708/month) is going unrecovered',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• Chargebacks could accumulate silently',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
      }),
      new Paragraph({
        text: 'This is leaving money on the table AND creating compliance risk.',
        font: 'Arial',
        size: 11,
        bold: true,
        color: 'cc0000',
        spacing: { after: 300 },
      }),

      new Paragraph({
        text: '8.2 Your RLS Has Race Conditions',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'The pattern of setting session variables per-connection in a connection pool means if two requests from different tenants share a connection pool, there\'s a window where tenant A could see tenant B\'s data. This is a ticking time bomb in a compliance platform.',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      new Paragraph({
        text: '8.3 Your Build Is Lying to You',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'With TypeScript errors ignored and ESLint disabled, your CI/CD pipeline gives you false confidence. You likely have runtime errors in production that TypeScript would catch at build time. Every deploy is Russian roulette.',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      new Paragraph({
        text: '8.4 You Don\'t Have Observability',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'No mention of: APM (Application Performance Monitoring), structured logging, error tracking (Sentry/Datadog), distributed tracing, or health check endpoints. When something breaks in production, you\'re finding out from customers, not dashboards.',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      new Paragraph({
        text: '8.5 You Don\'t Have a Disaster Recovery Plan',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'No evidence of: automated database backups verification, point-in-time recovery testing, multi-region failover, or runbooks. If RDS goes down, what\'s your RTO/RPO?',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      new Paragraph({
        text: '8.6 Your Frontend Has No Testing',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'No unit tests, no integration tests, no E2E tests detected in the frontend. With 241 components, you\'re relying entirely on manual QA.',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      new Paragraph({
        text: '8.7 Compliance Data Needs Audit Logging',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: 'For a compliance platform, there\'s no comprehensive audit trail. You need immutable logs of: who accessed what data, when records were modified, compliance status changes. Regulators may require this.',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),

      new Paragraph({
        text: '8.8 You\'re Not Using Half Your Stack',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: '• Redis/ElastiCache: Provisioned but underutilized',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• Next.js SSR: Not using server components despite App Router',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• FastAPI Pydantic: Not leveraging for request/response validation',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '• PostgreSQL features: No JSONB queries, no full-text search, no materialized views',
        font: 'Arial',
        size: 11,
        spacing: { after: 400 },
      }),

      new PageBreak(),

      // SECTION 9: RECOMMENDED ACTION PLAN
      new Paragraph({
        text: '9. Recommended Action Plan (Priority Order)',
        style: 'Heading1',
        font: 'Arial',
        size: 24,
        bold: true,
        color: PRIMARY_COLOR,
        spacing: { after: 300 },
      }),

      new Paragraph({
        text: 'Week 1-2: Security Emergency',
        font: 'Arial',
        size: 12,
        bold: true,
        color: 'cc0000',
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: '1. Replace all 46 f-string SQL queries with parameterized queries',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '2. Remove .env from repo, rotate ALL credentials',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '3. Add HttpOnly flag to auth cookies',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '4. Remove /api/debug endpoint',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '5. Implement basic CSP headers',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
      }),

      new Paragraph({
        text: 'Week 3-4: Stability',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: '6. Enable TypeScript strict mode (fix errors incrementally)',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '7. Enable ESLint in builds',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '8. Set up Sentry for error tracking',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '9. Implement Stripe webhooks (payment_intent.succeeded, payment_intent.payment_failed, customer.subscription.updated, customer.subscription.deleted)',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '10. Add database migration tooling (Alembic)',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
      }),

      new Paragraph({
        text: 'Month 2: Architecture',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: '11. Decompose Layout.tsx into feature modules',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '12. Implement code splitting with React.lazy/dynamic imports',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '13. Increase connection pool size, implement connection pooling with PgBouncer',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '14. Add rate limiting to all API endpoints',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '15. Implement proper audit logging',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
      }),

      new Paragraph({
        text: 'Month 3: Scale Preparation',
        font: 'Arial',
        size: 12,
        bold: true,
        color: ACCENT_COLOR,
        spacing: { after: 200 },
      }),
      new Paragraph({
        text: '16. Enable SSR for key pages',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '17. Set up read replicas',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '18. Implement comprehensive caching with Redis',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '19. Add E2E testing framework (Playwright)',
        font: 'Arial',
        size: 11,
        spacing: { after: 100 },
      }),
      new Paragraph({
        text: '20. Multi-region preparation',
        font: 'Arial',
        size: 11,
        spacing: { after: 400 },
      }),

      new PageBreak(),

      // SECTION 10: FINAL ASSESSMENT
      new Paragraph({
        text: '10. Final Assessment',
        style: 'Heading1',
        font: 'Arial',
        size: 24,
        bold: true,
        color: PRIMARY_COLOR,
        spacing: { after: 300 },
      }),
      new Paragraph({
        text: 'The EASE platform is at a critical inflection point. The product is strong — you have real customers paying real money for a real solution. But the technical foundation has accumulated significant debt that becomes increasingly dangerous as you scale.',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: 'The good news: none of these issues are architectural dead-ends. The stack choices (Next.js + FastAPI + PostgreSQL + AWS) are solid and can support 10x growth with the right improvements. The fixes are incremental — you don\'t need a rewrite.',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: 'The urgent message: the security issues (SQL injection, exposed credentials, XSS-vulnerable cookies) are not theoretical risks. They are active vulnerabilities in a platform that handles compliance data. In the mortgage compliance space, a data breach doesn\'t just cost money — it can cost licenses.',
        font: 'Arial',
        size: 11,
        spacing: { after: 300 },
        alignment: AlignmentType.JUSTIFIED,
      }),
      new Paragraph({
        text: 'Priority one is security. Everything else follows.',
        font: 'Arial',
        size: 12,
        bold: true,
        color: 'cc0000',
        spacing: { after: 400 },
        alignment: AlignmentType.CENTER,
      }),

      new Paragraph({
        text: '',
        spacing: { after: 600 },
      }),
      new Paragraph({
        text: '— End of Document —',
        alignment: AlignmentType.CENTER,
        font: 'Arial',
        size: 11,
        italics: true,
      }),
    ],
  }],
});

function createGradingTable() {
  const data = [
    ['Category', 'Grade', 'Score', 'Risk Level'],
    ['Authentication & Identity', 'B+', '3.3', 'Low'],
    ['Backend Architecture', 'B', '3.0', 'Medium'],
    ['Database & Data Layer', 'B-', '2.7', 'Medium-High'],
    ['Multi-Tenant Isolation', 'B-', '2.7', 'High'],
    ['API Design & Optimization', 'B', '3.0', 'Medium'],
    ['Security Posture', 'D', '1.0', 'CRITICAL'],
    ['Frontend Architecture', 'D+', '1.3', 'High'],
    ['Performance & Scalability', 'D+', '1.3', 'High'],
    ['Code Quality & DevOps', 'C+', '2.3', 'Medium'],
    ['UI/UX & Design System', 'C', '2.0', 'Medium'],
  ];

  const rows = data.map((row, idx) => {
    const isHeader = idx === 0;
    return new TableRow({
      children: row.map(cell => {
        return new TableCell({
          children: [new Paragraph({
            text: cell,
            font: 'Arial',
            size: 11,
            bold: isHeader,
            color: isHeader ? 'ffffff' : '000000',
            alignment: AlignmentType.CENTER,
          })],
          shading: {
            fill: isHeader ? PRIMARY_COLOR : (idx % 2 === 0 ? 'f5f5f5' : 'ffffff'),
          },
          margins: {
            top: 100,
            bottom: 100,
            left: 100,
            right: 100,
          },
        });
      }),
      borders: {
        top: { style: BorderStyle.SINGLE, size: 6, color: PRIMARY_COLOR },
        bottom: { style: BorderStyle.SINGLE, size: 6, color: PRIMARY_COLOR },
        left: { style: BorderStyle.SINGLE, size: 6, color: PRIMARY_COLOR },
        right: { style: BorderStyle.SINGLE, size: 6, color: PRIMARY_COLOR },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 6, color: 'cccccc' },
        insideVertical: { style: BorderStyle.SINGLE, size: 6, color: 'cccccc' },
      },
    });
  });

  return new Table({
    width: {
      size: 100,
      type: 'pct',
    },
    rows: rows,
  });
}

function createCodeBlock(code) {
  return new Table({
    width: {
      size: 100,
      type: 'pct',
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            children: [new Paragraph({
              text: code,
              font: 'Consolas',
              size: 10,
              color: '333333',
            })],
            shading: {
              fill: 'f5f5f5',
            },
            margins: {
              top: 120,
              bottom: 120,
              left: 120,
              right: 120,
            },
          }),
        ],
        borders: {
          top: { style: BorderStyle.SINGLE, size: 6, color: 'cccccc' },
          bottom: { style: BorderStyle.SINGLE, size: 6, color: 'cccccc' },
          left: { style: BorderStyle.SINGLE, size: 6, color: 'cccccc' },
          right: { style: BorderStyle.SINGLE, size: 6, color: 'cccccc' },
        },
      }),
    ],
  });
}

Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync('/sessions/magical-serene-franklin/mnt/Ease-Dashboard/EASE_Engineering_Review.docx', buffer);
  console.log('Document created successfully!');
});
