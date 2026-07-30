# MasterChef Fantasy

Fantasy draft tracker for MasterChef seasons — snake draft, per-episode scoring, finale bonuses, and full multi-season support (create a new season from scratch and toggle between it and past ones without losing any history).

**Live:** https://masterchef-fantasy.vercel.app

## Stack

Next.js 16 (App Router) + React 19 + Tailwind v4, data persisted in Supabase (Postgres). No login — shared-link access model.

## Local development

```bash
npm install
npm run dev
```

Requires `.env.local` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` pointing at a Supabase project that has run `supabase/schema.sql`.

## Deployment

Connected to Vercel — pushes to `main` deploy automatically.
