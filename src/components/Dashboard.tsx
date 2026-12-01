"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Activity,
  Flame,
  Footprints,
  HeartPulse,
  Moon,
  Timer,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { HrvChart, SleepChart, StepsChart } from "./Charts";
import {
  changePercent,
  formatDay,
  formatMinutes,
  formatNumber,
  recoveryLabel,
  recoveryScore,
  sleepMinutes,
  strainScore,
} from "@/lib/metrics";
import type { DayMetrics } from "@/lib/types";

type Props = {
  days: DayMetrics[];
  mode: "demo" | "live";
  lastIngestAt: string | null;
};

const ranges = [7, 30, 90] as const;

function average(values: number[]): number | undefined {
  const usable = values.filter((value) => Number.isFinite(value));
  return usable.length ? usable.reduce((sum, value) => sum + value, 0) / usable.length : undefined;
}

function Delta({ value }: { value: number | null }) {
  if (value === null) return <div className="metric-delta">No comparison yet</div>;
  const positive = value >= 0;
  return (
    <div className={`metric-delta ${positive ? "up" : "down"}`}>
      {positive ? <TrendingUp size={12} /> : <TrendingDown size={12} />} {Math.abs(value)}% vs yesterday
    </div>
  );
}

export default function Dashboard({ days, mode, lastIngestAt }: Props) {
  const [range, setRange] = useState<(typeof ranges)[number]>(30);
  const visible = useMemo(() => days.slice(-range), [days, range]);
  const latest = days.at(-1);
  const previous = days.at(-2);

  if (!days.length || !latest) {
    return (
      <main className="page-content">
        <div className="empty-state">
          <h2>No health data yet</h2>
          <p>Connect a data source to start sending Apple Watch metrics to your dashboard.</p>
          <Link className="button" href="/setup">
            Set up a data source
          </Link>
        </div>
      </main>
    );
  }

  const score = recoveryScore(latest);
  const scoreColor =
    score === null ? "#8b9792" : score >= 67 ? "#b6ff3d" : score >= 45 ? "#4fd6ff" : "#ffb84d";
  const strain = strainScore(latest);
  const sleep = sleepMinutes(latest);
  const cards = [
    {
      label: "Steps",
      icon: Footprints,
      value: formatNumber(latest.steps),
      unit: "steps",
      delta: changePercent(latest.steps, previous?.steps),
      footnote: `avg ${formatNumber(average(visible.map((d) => d.steps ?? NaN)))}`,
    },
    {
      label: "Sleep",
      icon: Moon,
      value: formatMinutes(sleep),
      unit: "",
      delta: changePercent(sleep, previous ? sleepMinutes(previous) : undefined),
      footnote: `${formatMinutes(latest.sleep?.deep)} deep`,
    },
    {
      label: "Active energy",
      icon: Flame,
      value: formatNumber(latest.activeEnergyKcal),
      unit: "kcal",
      delta: changePercent(latest.activeEnergyKcal, previous?.activeEnergyKcal),
      footnote: `avg ${formatNumber(average(visible.map((d) => d.activeEnergyKcal ?? NaN)))}`,
    },
    {
      label: "Resting HR",
      icon: HeartPulse,
      value: formatNumber(latest.heartRate?.resting),
      unit: "bpm",
      delta: changePercent(latest.heartRate?.resting, previous?.heartRate?.resting),
      footnote: `avg ${formatNumber(average(visible.map((d) => d.heartRate?.resting ?? NaN)))}`,
    },
    {
      label: "HRV",
      icon: Activity,
      value: formatNumber(latest.hrvMs),
      unit: "ms",
      delta: changePercent(latest.hrvMs, previous?.hrvMs),
      footnote: `avg ${formatNumber(average(visible.map((d) => d.hrvMs ?? NaN)))}`,
    },
    {
      label: "Exercise",
      icon: Timer,
      value: formatNumber(latest.exerciseMinutes),
      unit: "min",
      delta: changePercent(latest.exerciseMinutes, previous?.exerciseMinutes),
      footnote: `${latest.workouts?.length ?? 0} workout${latest.workouts?.length === 1 ? "" : "s"}`,
    },
  ];

  return (
    <main className="page-content">
      <div className="page-heading">
        <div>
          <h1>Good to see you.</h1>
          <p>Your Apple Watch metrics, distilled into the signals that matter.</p>
        </div>
        <span className={`badge ${mode}`}>
          <span className="badge-dot" />
          {mode === "demo" ? "Demo data" : "Live data"}
        </span>
      </div>

      <section className="hero-grid">
        <div className="card recovery-card">
          <div className="ring-wrap">
            <svg viewBox="0 0 120 120" width="100%" height="100%">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#1d252b" strokeWidth="9" />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={scoreColor}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 52}
                strokeDashoffset={2 * Math.PI * 52 * (1 - (score ?? 0) / 100)}
                transform="rotate(-90 60 60)"
                style={{ filter: `drop-shadow(0 0 6px ${scoreColor}55)` }}
              />
            </svg>
            <div className="ring-value">
              <strong>{score ?? "—"}</strong>
              <span>Recovery</span>
            </div>
          </div>
          <div>
            <p className="eyebrow">Today&apos;s readiness</p>
            <h2 className="hero-title">{recoveryLabel(score)}</h2>
            <p className="hero-copy">
              Recovery blends HRV, sleep duration and resting heart rate so you can see whether to
              push or recover.
            </p>
            <div className="hero-stats">
              <div className="hero-stat">
                <span>Sleep</span>
                <strong>{formatMinutes(sleep)}</strong>
              </div>
              <div className="hero-stat">
                <span>HRV</span>
                <strong>{formatNumber(latest.hrvMs)} ms</strong>
              </div>
              <div className="hero-stat">
                <span>Resting HR</span>
                <strong>{formatNumber(latest.heartRate?.resting)} bpm</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <p className="eyebrow">Today&apos;s strain</p>
          <h2 className="hero-title">{strain.toFixed(1)}<span style={{ fontSize: 14, color: "#8b9792" }}> / 21</span></h2>
          <p className="hero-copy">
            Built from active energy, exercise time and logged workouts.
          </p>
          <div className="strain-track">
            <div className="strain-fill" style={{ width: `${Math.min(100, (strain / 21) * 100)}%` }} />
          </div>
          <div className="hero-stats">
            <div className="hero-stat">
              <span>Active energy</span>
              <strong>{formatNumber(latest.activeEnergyKcal)} kcal</strong>
            </div>
            <div className="hero-stat">
              <span>Exercise</span>
              <strong>{formatNumber(latest.exerciseMinutes)} min</strong>
            </div>
            <div className="hero-stat">
              <span>Last sync</span>
              <strong>
                {lastIngestAt
                  ? new Date(lastIngestAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })
                  : "Just now"}
              </strong>
            </div>
          </div>
        </div>
      </section>

      <section className="metric-grid">
        {cards.map(({ label, icon: Icon, value, unit, delta, footnote }) => (
          <div className="card metric-card" key={label}>
            <div className="metric-top">
              <span className="metric-icon"><Icon /></span>
              <span className="metric-label">{label}</span>
            </div>
            <div className="metric-value">
              {value}
              {unit && <span className="metric-unit">{unit}</span>}
            </div>
            <Delta value={delta} />
            <div className="metric-delta" style={{ opacity: 0.6 }}>{footnote}</div>
          </div>
        ))}
      </section>

      <section className="chart-grid">
        <div className="card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Daily movement</h2>
              <p className="panel-subtitle">Steps across the selected period</p>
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
          <StepsChart days={visible} />
          <div className="chart-legend">
            <span className="legend-item"><i className="legend-swatch" style={{ background: "#b6ff3d" }} /> Steps</span>
          </div>
        </div>

        <div className="card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Sleep architecture</h2>
              <p className="panel-subtitle">Last 14 nights, minutes per stage</p>
            </div>
          </div>
          <SleepChart days={days.slice(-14)} />
          <div className="chart-legend">
            <span className="legend-item"><i className="legend-swatch" style={{ background: "#4fd6ff" }} /> Deep</span>
            <span className="legend-item"><i className="legend-swatch" style={{ background: "#6f8dff" }} /> Core</span>
            <span className="legend-item"><i className="legend-swatch" style={{ background: "#a78bfa" }} /> REM</span>
            <span className="legend-item"><i className="legend-swatch" style={{ background: "#ffb84d" }} /> Awake</span>
          </div>
        </div>
      </section>

      <section className="chart-grid">
        <div className="card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Recovery signals</h2>
              <p className="panel-subtitle">HRV and resting heart rate over time</p>
            </div>
          </div>
          <HrvChart days={visible} />
          <div className="chart-legend">
            <span className="legend-item"><i className="legend-swatch" style={{ background: "#b6ff3d" }} /> HRV (ms)</span>
            <span className="legend-item"><i className="legend-swatch" style={{ background: "#ffb84d" }} /> Resting HR</span>
          </div>
        </div>

        <div className="card table-panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Recent days</h2>
              <p className="panel-subtitle">Latest 8 daily summaries</p>
            </div>
            <Link className="button secondary" href="/history">View all</Link>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th><th>Steps</th><th>Sleep</th><th>HRV</th>
                </tr>
              </thead>
              <tbody>
                {days.slice(-8).reverse().map((day) => (
                  <tr key={day.date}>
                    <td>{formatDay(day.date)}</td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span>{formatNumber(day.steps)}</span>
                        <span className="mini-bar">
                          <span style={{ width: `${Math.min(100, ((day.steps ?? 0) / 14000) * 100)}%` }} />
                        </span>
                      </div>
                    </td>
                    <td>{formatMinutes(sleepMinutes(day))}</td>
                    <td>{formatNumber(day.hrvMs)} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
