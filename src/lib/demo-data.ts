import type { DayMetrics, Workout } from "./types";

function seeded(i: number, salt = 0): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function isoDate(daysAgo: number): string {
  const now = new Date();
  const d = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysAgo),
  );
  return d.toISOString().slice(0, 10);
}

const workoutTypes = ["Running", "Cycling", "Strength", "Walking", "Swimming"];

/** Deterministic sample data so the dashboard looks alive before Supabase is configured. */
export function createDemoDays(count = 120): DayMetrics[] {
  const days: DayMetrics[] = [];

  for (let i = count - 1; i >= 0; i--) {
    const n = count - i;
    const weekend = [0, 6].includes(new Date(`${isoDate(i)}T12:00:00Z`).getUTCDay());
    const steps = Math.max(
      1200,
      Math.round(7200 + Math.sin(n / 8) * 2400 + seeded(n, 1) * 2600 - (weekend ? 900 : 0)),
    );
    const inBed = Math.round(425 + seeded(n, 2) * 55);
    const deep = Math.round(72 + seeded(n, 3) * 42);
    const core = Math.round(185 + seeded(n, 4) * 55);
    const rem = Math.round(88 + seeded(n, 5) * 40);
    const awake = Math.max(4, inBed - deep - core - rem);

    let workouts: Workout[] = [];
    if (n % 3 === 0 || seeded(n, 6) > 0.82) {
      const type = workoutTypes[Math.floor(seeded(n, 7) * workoutTypes.length)];
      const minutes = Math.round(25 + seeded(n, 8) * 45);
      workouts = [
        {
          type,
          start: `${isoDate(i)}T07:15:00Z`,
          minutes,
          distanceKm:
            type === "Strength"
              ? undefined
              : Math.round((minutes / 60) * (type === "Running" ? 11 : 22) * 10) / 10,
          calories: Math.round(minutes * (type === "Strength" ? 7 : 10)),
        },
      ];
    }

    days.push({
      date: isoDate(i),
      steps,
      distanceKm: Math.round(steps * 0.00072 * 10) / 10,
      activeEnergyKcal: Math.round(210 + steps / 42 + seeded(n, 9) * 90),
      exerciseMinutes: Math.round(10 + seeded(n, 10) * 38),
      flightsClimbed: Math.round(4 + seeded(n, 11) * 14),
      sleep: {
        inBed,
        awake,
        deep,
        core,
        rem,
        total: deep + core + rem,
      },
      heartRate: {
        resting: Math.round(56 + Math.sin(n / 12) * 4 + seeded(n, 12) * 5),
        average: Math.round(68 + seeded(n, 13) * 12),
        min: Math.round(47 + seeded(n, 14) * 6),
        max: Math.round(132 + seeded(n, 15) * 48),
      },
      hrvMs: Math.round(42 + Math.sin(n / 10) * 8 + seeded(n, 16) * 12),
      weightKg: Math.round((78 - n * 0.008 + seeded(n, 17) * 0.7) * 10) / 10,
      bodyFatPercent: Math.round((19.5 - n * 0.006) * 10) / 10,
      respiratoryRate: Math.round((14 + seeded(n, 18) * 2) * 10) / 10,
      bloodOxygenPercent: Math.round(96 + seeded(n, 19) * 3),
      workouts,
      source: "demo",
    });
  }

  return days;
}
