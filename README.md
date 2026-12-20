# Aayama — Unified Productivity Workspace (V1)

Minimal, enterprise-grade productivity workspace combining project management,
calendar scheduling, email, notes, learning and personal/financial tracking —
built with Vite + React + TypeScript, deployable directly to Vercel.

## Stack

- **Frontend:** React 19 + TypeScript + Vite, Tailwind CSS v4, React Router
- **State:** Zustand (persisted to localStorage in demo mode)
- **Backend (optional):** Supabase (Postgres + Auth), schema in `supabase/migrations/0001_init.sql`
- **AI automation:** Vercel serverless function (`api/generate.ts`) calling the Claude API server-side
- **Deployment:** Vercel (`vercel.json` configured)

## Demo mode vs. connected mode

The app runs **fully functional out of the box with no setup** — data is seeded
and persisted to `localStorage` (see `src/data/store.ts` / `src/data/seed.ts`).
A banner in the app indicates demo mode.

To connect a real backend:

1. Create a Supabase project, then run `supabase/migrations/0001_init.sql` against it
   (Supabase dashboard → SQL Editor, or `supabase db push` with the CLI).
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.
3. For AI automations (Meeting Minutes, Daily Work Update, Reports), set
   `ANTHROPIC_API_KEY` as a server-side environment variable in your Vercel project
   (Project Settings → Environment Variables) — it is never exposed to the browser.

Until these are set, AI generation falls back to a clearly-labeled local
simulation, and Gmail/OneDrive/Google Drive/IMAP integrations show as
"Connect" placeholders in Settings → Integrations (simulated — see
`src/pages/SettingsPage.tsx`).

## Local development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deploy to Vercel

```bash
npx vercel
```

Or connect the repo in the Vercel dashboard — `vercel.json` already configures
the Vite framework preset, build command and SPA rewrites.

## What's implemented in this pass

- App shell: sidebar nav, workspace switcher, global search (Alt+S), quick
  create (Alt+T / Alt+M), keyboard shortcut customization
- Professional & Personal Dashboards (movable/resizable-order 4-section layout
  with Edit Layout + Restore Default)
- Calendar: Month / Week / Day views, drag-to-schedule, conflict prevention,
  linked notes
- Weekly Planner: full-screen diary-style Mon–Sun planner with drag-and-drop
- Projects: cards + Tasks / Emails / Notes / Files / Settings tabs
- Mails: three-column mailbox (Inbox/Sent/Drafts), compose, search
- Notes: block editor (text, headings, lists, checklist, code, table, image),
  folder collections, Meeting Minutes → Claude-drafted email automation
- Learning: YouTube Watch Later + Google-Drive-style document list, 60/40
  reading + notes layout
- Money: Income / Expenses / Reimbursement Claims with monthly summaries
- Settings: working hours/breaks/days, module visibility, integrations,
  AI automation & reports, keyboard shortcuts

Weekly/monthly report generation and the 5:55 PM daily work-update scheduler
need a persistent server-side job runner (e.g. a Vercel Cron Job calling
`api/generate.ts`) to fire unattended — the generation logic and UI hooks are
in place; wiring the actual cron trigger is a follow-up once Supabase is
connected (so there's a server-side place to write the generated drafts).
