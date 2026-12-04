# gow-clock

Personal billable-hours logger — log a day in under ten seconds, see how the month is going at a glance. Three screens (Log / Reports / Manage) plus email/password auth. Built from the "Hours" design handoff: React + TypeScript + plain CSS (design tokens as custom properties), Supabase for auth and data, Vercel for hosting.

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Run `supabase/migrations/0001_init.sql` in the SQL editor (Dashboard → SQL Editor → paste → Run). It creates `clients`, `projects`, `entries` with row-level security scoped to the signed-in user.
3. Auth → Providers: Email is enabled by default. Optionally disable "Confirm email" for instant sign-in during development.

### 2. Environment

```sh
cp .env.example .env
```

Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from Dashboard → Project Settings → API. Until these are set, the app shows a setup notice instead of the sign-in screen.

### 3. Run locally

```sh
npm install
npm run dev
```

The app runs at http://localhost:5566 (fixed in `vite.config.ts`; it fails rather than picking another port if 5566 is taken). Add `http://localhost:5566` to Supabase → Authentication → URL Configuration → Redirect URLs so password-reset links work locally.

### 4. Deploy to Vercel

Import the repo in Vercel (framework preset: Vite — auto-detected) and add the two `VITE_SUPABASE_*` environment variables in Project Settings → Environment Variables. `vercel.json` already rewrites all routes to `index.html`.

Then add your Vercel URL to Supabase → Authentication → URL Configuration → Site URL (and redirect URLs) so email confirmation links land correctly.

## Structure

- `src/styles/tokens.css` — every design token from the handoff (light on `:root`, dark under `[data-theme="dark"]`)
- `src/components/` — shared components, one plain `.css` file each
- `src/screens/` — Auth, Log, Reports, Manage
- `src/lib/` — Supabase client, data store hook, date/format/CSV helpers
- `supabase/migrations/` — database schema + RLS policies

## Notes

- Dates are plain `YYYY-MM-DD` strings throughout — no timezone handling by design.
- Hours snap to quarter-hour steps on blur; free typing accepts any decimal.
- Deleting an entry is immediate with a 6-second Undo toast; only "Delete everything" (Manage) asks for confirmation.
- Theme follows the system with a manual override (avatar menu), persisted in `localStorage`.
- English and Latin American Spanish: copy lives in `src/i18n/en.ts` / `es.ts` (same keys, type-checked). Language follows the browser, with a manual switch in the avatar menu and on the sign-in screen, persisted in `localStorage`.
- Amounts are US dollars (`$`, shown as `US$` in Spanish) — see `src/lib/format.ts`. A per-user currency setting is planned.
