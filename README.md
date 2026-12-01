# Pulse — Apple Health dashboard

A single-user Next.js dashboard for daily Apple Watch health metrics. A collector (iOS Shortcuts, Health Auto Export, or a one-off Health export) sends JSON to `POST /api/ingest`; the app stores it in Supabase and renders reports.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no Supabase credentials the app uses deterministic **demo data**, so the UI is immediately usable.

## Connect real data

1. Create a Supabase project.
2. Run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL editor.
3. Copy `.env.example` to `.env.local` and fill in:
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - `INGEST_API_KEY` (generate with `openssl rand -hex 32`)
   - optional `DASHBOARD_USERNAME` / `DASHBOARD_PASSWORD` for HTTP Basic auth
   - `NEXT_PUBLIC_APP_URL` (local URL now, deployed URL later)
4. Restart the dev server. The badge on the overview page changes to **Live data**.

## Ingest API

`POST /api/ingest` with `Authorization: Bearer <INGEST_API_KEY>` (or `x-api-key`). Accepted shapes:

- `{ "days": [{ "date": "YYYY-MM-DD", "steps": 8000, ... }] }`
- `{ "samples": [{ "type": "stepCount", "value": 8000, "startAt": "...", "endAt": "..." }] }`
- `{ "data": { "Step Count": [{ "date": "...", "qty": 8000, "unit": "count" }] } }` (Health Auto Export)
- a single day object with a `date` field

Raw samples are rolled up into daily summaries. Sleep samples using `asleepDeep`, `asleepCore`, `asleepREM` and `awake` values are grouped into stages.

See `/setup` in the app for the full Shortcuts walkthrough and JSON templates.

## Backfill from an Apple Health export

In the Health app: Profile → **Export All Health Data**. Unzip it, then:

```bash
npm run import:health -- ~/Downloads/export/export.xml
```

## Deploy

Deploy to Vercel and add the same environment variables to the project. Set `NEXT_PUBLIC_APP_URL` to the deployed URL before configuring the Shortcut.

## Notes

- No Apple Developer account is required — the app receives data via JSON, it does not read HealthKit directly.
- Supabase tables have RLS enabled; all access goes through the server-side service role key.
- Workouts are stored and listed, but dedicated workout analysis is next on the roadmap.
