import Link from "next/link";
import { isLive } from "@/lib/db";

export const metadata = { title: "Data sources — Pulse" };

const shortcutJson = `{
  "source": "shortcuts",
  "samples": [
    { "type": "stepCount", "value": 8420, "unit": "count",
      "startAt": "2026-12-01T00:00:00", "endAt": "2026-12-01T23:59:59" },
    { "type": "sleepAnalysis", "textValue": "asleepDeep",
      "startAt": "2026-12-01T23:10:00", "endAt": "2026-12-02T00:25:00" }
  ]
}`;

const dayJson = `{
  "source": "shortcuts",
  "days": [{
    "date": "2026-12-01",
    "steps": 8420,
    "distanceKm": 6.1,
    "activeEnergyKcal": 412,
    "exerciseMinutes": 34,
    "sleep": { "deep": 85, "core": 210, "rem": 104, "awake": 18 },
    "heartRate": { "resting": 57, "average": 68 },
    "hrvMs": 52,
    "workouts": [{ "type": "Running", "minutes": 32, "distanceKm": 5.8 }]
  }]
}`;

const autoExportJson = `{
  "source": "health-auto-export",
  "data": {
    "Step Count": [{ "date": "2026-12-01 00:00:00 +0000", "qty": 8420, "unit": "count" }],
    "Active Energy": [{ "date": "2026-12-01 00:00:00 +0000", "qty": 412, "unit": "kcal" }]
  }
}`;

export default function SetupPage() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const endpoint = `${appUrl.replace(/\/$/, "")}/api/ingest`;

  return (
    <main className="page-content">
      <div className="page-heading">
        <div>
          <h1>Connect your data</h1>
          <p>Pulse accepts Apple Health data as JSON. Pick the route that suits you.</p>
        </div>
        <span className={`badge ${isLive ? "live" : "demo"}`}>
          <span className="badge-dot" />
          {isLive ? "Supabase connected" : "Local demo mode"}
        </span>
      </div>

      <section className="card" style={{ marginBottom: 16 }}>
        <p className="eyebrow">Ingestion endpoint</p>
        <pre>{endpoint}</pre>
        <p className="panel-subtitle" style={{ marginTop: 12 }}>
          Send a <code>POST</code> with <code>Authorization: Bearer &lt;INGEST_API_KEY&gt;</code> (or an
          <code> x-api-key</code> header). The key is set in <code>.env.local</code> — it is never shown here.
        </p>
      </section>

      <section className="card" style={{ marginBottom: 16 }}>
        <p className="eyebrow">Option 1 — iOS Shortcuts (free)</p>
        <h2 className="panel-title" style={{ fontSize: 17, marginBottom: 12 }}>Daily automatic sync</h2>
        <div className="steps-list">
          <div className="step"><span className="step-number">1</span><div>
            <h3>Create a personal automation</h3>
            <p>Open Shortcuts → Automation → New Automation → Time of Day, and set it to run every evening.</p>
          </div></div>
          <div className="step"><span className="step-number">2</span><div>
            <h3>Read Health samples</h3>
            <p>Add <strong>Find Health Samples</strong> actions for Step Count, Sleep Analysis, Heart Rate, HRV and Active Energy, filtered to today.</p>
          </div></div>
          <div className="step"><span className="step-number">3</span><div>
            <h3>Build a dictionary</h3>
            <p>Use <strong>Dictionary</strong> / <strong>Add Field</strong> actions to build the JSON shape below, then <strong>Get Contents of URL</strong> with method POST, URL <code>{endpoint}</code>, request body as JSON, and your API key in the Authorization header.</p>
          </div></div>
          <div className="step"><span className="step-number">4</span><div>
            <h3>Turn off confirmation</h3>
            <p>Enable “Run Immediately” so it syncs without asking each day.</p>
          </div></div>
        </div>
        <pre>{shortcutJson}</pre>
        <p className="panel-subtitle" style={{ marginTop: 12 }}>Simpler alternative: send one pre-aggregated day instead of raw samples.</p>
        <pre>{dayJson}</pre>
      </section>

      <section className="chart-grid">
        <div className="card">
          <p className="eyebrow">Option 2 — Health Auto Export</p>
          <h2 className="panel-title" style={{ fontSize: 17, marginBottom: 10 }}>Full history, automatic</h2>
          <p className="hero-copy">
            In the app, create an Automation that POSTs JSON to your endpoint. Pulse understands the
            <code> data</code> map that the app produces — no transformation needed.
          </p>
          <pre>{autoExportJson}</pre>
        </div>

        <div className="card">
          <p className="eyebrow">Option 3 — One-off export</p>
          <h2 className="panel-title" style={{ fontSize: 17, marginBottom: 10 }}>Backfill your history</h2>
          <p className="hero-copy">
            In the Health app: Profile → Export All Health Data. Unzip it, then run the import script
            with the path to <code>export.xml</code>.
          </p>
          <pre>{`npm run import:health -- ~/Downloads/export/export.xml`}</pre>
          <p className="panel-subtitle" style={{ marginTop: 12 }}>
            The script parses records, rolls them up by day and posts them to <code>/api/ingest</code>.
          </p>
        </div>
      </section>

      <div style={{ marginTop: 20 }}>
        <Link className="button secondary" href="/">Back to overview</Link>
      </div>
    </main>
  );
}
