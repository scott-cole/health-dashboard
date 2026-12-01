"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { StepsChart } from "./Charts";
import {
  formatDay,
  formatMinutes,
  formatNumber,
  recoveryScore,
  sleepMinutes,
} from "@/lib/metrics";
import type { DayMetrics } from "@/lib/types";

const ranges = [7, 30, 90, 180] as const;

function average(values: number[]): number | undefined {
  const usable = values.filter((v) => Number.isFinite(v));
  return usable.length ? usable.reduce((sum, v) => sum + v, 0) / usable.length : undefined;
}

export default function HistoryView({ days }: { days: DayMetrics[] }) {
  const [range, setRange] = useState<(typeof ranges)[number]>(30);
  const visible = useMemo(() => days.slice(-range), [days, range]);

  if (!days.length) {
    return (
      <main className="page-content">
        <div className="empty-state">
          <h2>No history yet</h2>
          <p>Once your first JSON payload arrives, daily summaries will appear here.</p>
          <Link className="button" href="/setup">Set up a data source</Link>
        </div>
      </main>
    );
  }

  const stats = [
    { label: "Avg steps", value: formatNumber(average(visible.map((d) => d.steps ?? NaN))) },
    { label: "Avg sleep", value: formatMinutes(average(visible.map((d) => sleepMinutes(d) ?? NaN))) },
    { label: "Avg HRV", value: `${formatNumber(average(visible.map((d) => d.hrvMs ?? NaN)))} ms` },
    { label: "Avg recovery", value: `${formatNumber(average(visible.map((d) => recoveryScore(d) ?? NaN)))}` },
  ];

  return (
    <main className="page-content">
      <div className="page-heading">
        <div>
          <h1>History</h1>
          <p>Every day your watch has recorded, in one place.</p>
        </div>
        <div className="range-pills">
          {ranges.map((option) => (
            <button
              key={option}
              type="button"
              className={`range-pill${range === option ? " active" : ""}`}
              onClick={() => setRange(option)}
            >
              {option}D
            </button>
          ))}
        </div>
      </div>

      <section className="metric-grid" style={{ marginBottom: 16 }}>
        {stats.map((stat) => (
          <div className="card metric-card" key={stat.label}>
            <div className="metric-label">{stat.label}</div>
            <div className="metric-value" style={{ marginTop: 14 }}>{stat.value}</div>
          </div>
        ))}
      </section>

      <section className="card" style={{ marginBottom: 16 }}>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Movement trend</h2>
            <p className="panel-subtitle">{visible.length} days selected</p>
          </div>
        </div>
        <StepsChart days={visible} />
      </section>

      <section className="card table-panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Daily log</h2>
            <p className="panel-subtitle">Newest first</p>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th><th>Steps</th><th>Distance</th><th>Sleep</th>
                <th>Deep</th><th>REM</th><th>Resting HR</th><th>HRV</th><th>Energy</th><th>Workouts</th>
              </tr>
            </thead>
            <tbody>
              {[...visible].reverse().map((day) => (
                <tr key={day.date}>
                  <td>{formatDay(day.date)}</td>
                  <td>{formatNumber(day.steps)}</td>
                  <td>{formatNumber(day.distanceKm, 1)} km</td>
                  <td>{formatMinutes(sleepMinutes(day))}</td>
                  <td>{formatMinutes(day.sleep?.deep)}</td>
                  <td>{formatMinutes(day.sleep?.rem)}</td>
                  <td>{formatNumber(day.heartRate?.resting)} bpm</td>
                  <td>{formatNumber(day.hrvMs)} ms</td>
                  <td>{formatNumber(day.activeEnergyKcal)} kcal</td>
                  <td>{day.workouts?.map((w) => w.type).join(", ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
