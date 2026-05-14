# Design System Master File — EASE Dashboard

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** EASE Dashboard
**Style:** Data-Dense Dashboard (Linear / Stripe / Datadog aesthetic)
**Stack:** Next.js 15 + Tailwind CSS
**Icon Set:** Lucide React ONLY — no emojis, no heroicons
**Font:** Plus Jakarta Sans (300/400/500/600/700) — NOT Inter, NOT system fonts

---

## Brand Colors (NON-NEGOTIABLE)

| Role | Hex | Tailwind / CSS Var | Usage |
|------|-----|--------------------|-------|
| Primary blue | `#035F9E` | `--ease-primary` | Buttons, links, active states |
| Accent green | `#A3CF58` | `--ease-accent` | Success, onboarding, positive signals |
| Text primary | `#0F172A` | `--ease-text` | All body text, headings |
| Text secondary | `#475569` | `--ease-text-muted` | Labels, captions, meta |
| Background | `#F8FAFC` | `--ease-bg` | Page background (NOT pure white) |
| Surface | `#FFFFFF` | `--ease-surface` | Cards, panels |
| Border | `#E2E8F0` | `--ease-border` | All borders, dividers |
| Sidebar bg | `#0F172A` | `--ease-sidebar` | Sidebar (deep slate, not blue-tinted) |

## Semantic Colors

| State | Hex | Usage |
|-------|-----|-------|
| Active / Success | `#16A34A` | License active, task complete |
| Warning | `#D97706` | Expiring, at risk |
| Critical / Error | `#DC2626` | Expired, revoked, overdue |
| Pending / Info | `#2563EB` | In progress, pending review |

---

## Typography

**CSS Import:**
```css
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap');
```

**Scale:**
| Token | Size | Weight | Color | Usage |
|-------|------|--------|-------|-------|
| Page title | 20px | 600 | `#0F172A` | H1 per page |
| Section heading | 14px | 600 | `#0F172A` | Card titles |
| Label | 12px | 600 | `#475569` | Uppercase section labels (`tracking-wider uppercase`) |
| Body | 14px | 400 | `#0F172A` | All body copy |
| Table cell | 13px | 400 | `#0F172A` | Dense table rows |
| Caption | 12px | 400 | `#475569` | Meta, timestamps |
| Badge | 11px | 600 | varies | Status pills |

---

## Layout & Spacing

| Token | Value | Usage |
|-------|-------|-------|
| Header height | `56px` (h-14) | Top bar — NOT h-20 |
| Sidebar width | `240px` expanded / `56px` icon-only | |
| Card padding | `16px` (p-4) | Dense cards |
| Section padding | `24px` (p-6) | Page sections |
| Table row height | `40px` | Dense but readable |
| KPI card min-width | `160px` | 4-up grid |
| Grid gap | `16px` (gap-4) | Between cards |

---

## Component Specs

### Cards
```css
/* NO shadow-lg. Border only. */
background: white;
border: 1px solid #E2E8F0;
border-radius: 8px;   /* rounded-lg */
padding: 16px;        /* p-4 */
/* Hover: shadow-sm only */
```

### Sidebar nav items
```css
/* Default */
color: rgba(255,255,255,0.7);
padding: 6px 12px;
font-size: 13px;
font-weight: 500;
border-radius: 6px;

/* Active — left accent bar pattern */
color: white;
background: rgba(255,255,255,0.1);
border-left: 2px solid #035F9E;

/* Coming Soon badge */
font-size: 10px; padding: 1px 6px; background: #E2E8F0; color: #94A3B8;
border-radius: 4px; margin-left: 6px; font-weight: 600;
```

### Status badges (ALL badges — consistent shape)
```css
/* rounded-full px-2 py-0.5 text-[11px] font-semibold */
Active/Approved:   bg-green-100  text-green-700
Expired/Revoked:   bg-red-100    text-red-700
Pending/InProgress:bg-blue-100   text-blue-700
Warning/Expiring:  bg-amber-100  text-amber-700
Closed/Inactive:   bg-slate-100  text-slate-600
```

### KPI cards
```css
/* 4-column grid, each card: */
border: 1px solid #E2E8F0;
border-radius: 8px;
padding: 16px;
background: white;
/* Value: text-2xl font-bold #0F172A */
/* Label: text-xs font-medium text-slate-500 uppercase tracking-wide */
/* No icons in KPI cards unless they add meaning */
```

### Tables
```css
/* Header row */
background: #F8FAFC;
font-size: 12px; font-weight: 600; color: #475569;
text-transform: uppercase; letter-spacing: 0.05em;
padding: 10px 16px;

/* Data rows */
font-size: 13px; color: #0F172A;
padding: 10px 16px;
border-bottom: 1px solid #F1F5F9;
/* Hover: bg-slate-50 */
/* NO zebra striping — hover is enough */

/* Sticky header: position: sticky; top: 0; z-index: 10; */
```

### Buttons
```css
/* Primary */
background: #035F9E; color: white;
padding: 8px 16px; border-radius: 6px;
font-size: 14px; font-weight: 500;
transition: background 150ms;
hover: #024a7d

/* Secondary / Ghost */
background: transparent; color: #035F9E;
border: 1px solid #E2E8F0;
padding: 8px 16px; border-radius: 6px;
hover: bg-slate-50
```

---

## Patterns to Follow (Reference Products)

- **Linear** — tight sidebar, 13px nav text, border-only cards, no drop shadows
- **Stripe Dashboard** — clean header, dense tables, status badges
- **Datadog** — information density, minimal wasted space
- **Vercel** — typography hierarchy, slate color palette

## Anti-Patterns (FORBIDDEN)

- ❌ `shadow-lg` on cards — use `border border-slate-200` instead
- ❌ `h-20` header — use `h-14`
- ❌ System font stack — use Plus Jakarta Sans
- ❌ `text-xs` (12px) for nav items — use `text-[13px]`
- ❌ `bg-white/10` active sidebar state — use border-left accent
- ❌ Emojis anywhere
- ❌ `#3b82f6` or `#4ade80` — not EASE brand colors
- ❌ `rounded-full` on cards — use `rounded-lg`
- ❌ Inconsistent badge shapes — always `rounded-full px-2 py-0.5 text-[11px]`
- ❌ Heavy paddings (p-8, p-10) on data components

## Pre-Delivery Checklist

- [ ] Font: Plus Jakarta Sans loaded and applied to body
- [ ] Header: h-14 (56px)
- [ ] Cards: border-only, no shadow-lg
- [ ] Sidebar active: border-left #035F9E
- [ ] Status badges: all use shared pattern
- [ ] Tables: 13px cells, slate-50 header bg
- [ ] No emojis
- [ ] cursor-pointer on all clickable elements
- [ ] Hover transitions 150-300ms
- [ ] 4.5:1 contrast minimum
