import Link from "next/link";
import { isLive } from "@/lib/db";

export const metadata = { title: "Settings — Pulse" };

const rows = [
  { label: "Supabase storage", value: isLive ? "Connected" : "Not configured (demo data)" },
  { label: "Ingest API key", value: process.env.INGEST_API_KEY ? "Configured" : "Not configured" },
  {
    label: "Dashboard password",
    value: process.env.DASHBOARD_PASSWORD ? "Configured" : "Not configured",
  },
  { label: "Public app URL", value: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000" },
];

export default function SettingsPage() {
  return (
    <main className="page-content">
      <div className="page-heading">
        <div>
          <h1>Settings</h1>
          <p>Server-side configuration is stored in <code>.env.local</code>.</p>
        </div>
      </div>

      <section className="card" style={{ marginBottom: 16 }}>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Configuration</h2>
            <p className="panel-subtitle">Secrets are never exposed to the browser.</p>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Setting</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label}><td>{row.label}</td><td>{row.value}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Link className="button secondary" href="/setup">Manage data sources</Link>
    </main>
  );
}
