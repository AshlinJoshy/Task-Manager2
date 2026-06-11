# TaskFlow — personal task manager

React + TypeScript + Vite. Tasks sync across devices via Supabase. No login — opens straight into the app.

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

## Single-user mode

This app is configured for a single user — there's no authentication, and the database tables are open to any client that has the publishable key. The key is bundled with the frontend, so technically anyone who finds the deployed URL and inspects the bundle could read/write tasks. For a personal task manager that isn't publicly linked, this is fine. If that changes, add Supabase auth back and reintroduce RLS policies scoped to `auth.uid()`.

## Keep-alive

`.github/workflows/supabase-keepalive.yml` pings the REST API every 3 days so the free-tier project never hits the 7-day inactivity pause. Requires two GitHub repo secrets: `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
