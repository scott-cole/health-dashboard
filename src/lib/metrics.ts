import type { DayMetrics } from "./types";

const clamp = (n: number) => Math.max(0, Math.min(100, n));

export function sleepMinutes(day: DayMetrics): number | undefined {
  const stages =
    (day.sleep?.deep ?? 0) + (day.sleep?.core ?? 0) + (day.sleep?.rem ?? 0);
  return day.sleep?.total ?? (stages > 0 ? stages : undefined);
}

export function recoveryScore(day: DayMetrics): number | null {
  const hrv = day.hrvMs;
  const resting = day.heartRate?.resting;
  const sleep = sleepMinutes(day);
  if (hrv === undefined && resting === undefined && sleep === undefined) return null;

  const hrvScore = hrv === undefined ? 50 : clamp(((hrv - 25) / 45) * 100);
  const sleepScore = sleep === undefined ? 50 : clamp(((sleep - 300) / 180) * 100);
  const rhrScore = resting === undefined ? 50 : clamp(((78 - resting) / 30) * 100);
  return Math.round(hrvScore * 0.45 + sleepScore * 0.35 + rhrScore * 0.2);
}

export function recoveryLabel(score: number | null): string {
  if (score === null) return "No recovery data";
  if (score >= 67) return "Ready to push";
  if (score >= 45) return "Moderate recovery";
  return "Take it easy";
}

export function strainScore(day: DayMetrics): number {
  const energy = day.activeEnergyKcal ?? 0;
  const exercise = day.exerciseMinutes ?? 0;
  const workoutBoost = (day.workouts?.length ?? 0) * 1.5;
  return Math.round(Math.min(21, (energy / 45 + exercise / 12 + workoutBoost) * 0.55) * 10) / 10;
}

export function changePercent(current?: number, previous?: number): number | null {
  if (current === undefined || previous === undefined || previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function formatMinutes(minutes?: number): string {
  if (minutes === undefined) return "—";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}

export function formatNumber(value?: number, digits = 0): string {
  if (value === undefined) return "—";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatDay(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
