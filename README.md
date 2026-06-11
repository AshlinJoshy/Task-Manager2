# TaskFlow — personal task manager

React + TypeScript + Vite. Tasks sync across devices via Supabase, with magic-link email auth.

## Local development

```bash
npm install
cp .env.example .env   # then fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```

## Required env vars

| Name | Where | Value |
|---|---|---|
| `VITE_SUPABASE_URL` | `.env` locally + Vercel project settings | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `.env` locally + Vercel project settings | publishable key from Supabase dashboard |

## One-time Supabase Auth config

In the Supabase dashboard → **Authentication → URL Configuration**, add the Vercel production + preview URLs to **Site URL** and **Redirect URLs** so magic-link emails return to the right place.

## Keep-alive

`.github/workflows/supabase-keepalive.yml` pings the REST API every 3 days so the free-tier project never hits the 7-day inactivity pause. Requires two GitHub repo secrets matching the env vars: `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
