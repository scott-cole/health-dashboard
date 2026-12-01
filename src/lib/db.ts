import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createDemoDays } from "./demo-data";
import type { DashboardData, DayMetrics, HealthSample, NormalisedPayload } from "./types";

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const isLive = Boolean(url && serviceKey);

let client: SupabaseClient | null = null;
function getClient(): SupabaseClient | null {
  if (!isLive || !url || !serviceKey) return null;
  client ??= createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

const memory: {
  days: Map<string, DayMetrics>;
  samples: HealthSample[];
  lastIngestAt: string | null;
} = {
  days: new Map(createDemoDays(120).map((day) => [day.date, day])),
  samples: [],
  lastIngestAt: null,
};

function dayToRow(day: DayMetrics): Record<string, unknown> {
  const row: Record<string, unknown> = {
    date: day.date,
    updated_at: new Date().toISOString(),
  };
  const fields: Array<[keyof DayMetrics, string]> = [
    ["steps", "steps"],
    ["distanceKm", "distance_km"],
    ["activeEnergyKcal", "active_energy_kcal"],
    ["exerciseMinutes", "exercise_minutes"],
    ["flightsClimbed", "flights_climbed"],
    ["sleep", "sleep"],
    ["heartRate", "heart_rate"],
    ["hrvMs", "hrv_ms"],
    ["weightKg", "weight_kg"],
    ["bodyFatPercent", "body_fat_percent"],
    ["respiratoryRate", "respiratory_rate"],
    ["bloodOxygenPercent", "blood_oxygen_percent"],
    ["workouts", "workouts"],
    ["source", "source"],
  ];
  for (const [from, to] of fields) {
    const value = day[from];
    if (value !== undefined) row[to] = value;
  }
  return row;
}

function rowToDay(row: Record<string, unknown>): DayMetrics {
  return {
    date: String(row.date).slice(0, 10),
    steps: row.steps == null ? undefined : Number(row.steps),
    distanceKm: row.distance_km == null ? undefined : Number(row.distance_km),
    activeEnergyKcal: row.active_energy_kcal == null ? undefined : Number(row.active_energy_kcal),
    exerciseMinutes: row.exercise_minutes == null ? undefined : Number(row.exercise_minutes),
    flightsClimbed: row.flights_climbed == null ? undefined : Number(row.flights_climbed),
    sleep: (row.sleep as DayMetrics["sleep"]) ?? undefined,
    heartRate: (row.heart_rate as DayMetrics["heartRate"]) ?? undefined,
    hrvMs: row.hrv_ms == null ? undefined : Number(row.hrv_ms),
    weightKg: row.weight_kg == null ? undefined : Number(row.weight_kg),
    bodyFatPercent: row.body_fat_percent == null ? undefined : Number(row.body_fat_percent),
    respiratoryRate: row.respiratory_rate == null ? undefined : Number(row.respiratory_rate),
    bloodOxygenPercent:
      row.blood_oxygen_percent == null ? undefined : Number(row.blood_oxygen_percent),
    workouts: (row.workouts as DayMetrics["workouts"]) ?? undefined,
    source: typeof row.source === "string" ? row.source : undefined,
  };
}

function sampleToRow(sample: HealthSample, fallbackSource: string): Record<string, unknown> {
  return {
    date: sample.date ?? sample.startAt.slice(0, 10),
    type: sample.type,
    value: sample.value ?? null,
    text_value: sample.textValue ?? null,
    unit: sample.unit ?? null,
    start_at: sample.startAt,
    end_at: sample.endAt,
    source: sample.source ?? fallbackSource,
    metadata: sample.metadata ?? null,
  };
}

export async function getDashboardData(limit = 180): Promise<DashboardData> {
  const supabase = getClient();
  if (!supabase) {
    return {
      days: [...memory.days.values()]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-limit),
      mode: "demo",
      lastIngestAt: memory.lastIngestAt,
    };
  }

  const [{ data, error }, last] = await Promise.all([
    supabase
      .from("daily_metrics")
      .select("*")
      .order("date", { ascending: false })
      .limit(limit),
    supabase
      .from("ingest_events")
      .select("received_at")
      .order("received_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (error) throw new Error(`Failed to read daily metrics: ${error.message}`);

  return {
    days: ((data ?? []) as Record<string, unknown>[]).map(rowToDay).reverse(),
    mode: "live",
    lastIngestAt: last.data?.received_at ? String(last.data.received_at) : null,
  };
}

export async function storeIngest(payload: NormalisedPayload): Promise<{
  daysWritten: number;
  samplesWritten: number;
}> {
  const supabase = getClient();
  const receivedAt = new Date().toISOString();

  if (!supabase) {
    for (const day of payload.days) {
      const previous = memory.days.get(day.date);
      memory.days.set(
        day.date,
        previous
          ? { ...previous, ...Object.fromEntries(Object.entries(day).filter(([, v]) => v !== undefined)) }
          : day,
      );
    }
    memory.samples.push(...payload.samples);
    memory.lastIngestAt = receivedAt;
    return { daysWritten: payload.days.length, samplesWritten: payload.samples.length };
  }

  let daysWritten = 0;
  if (payload.days.length) {
    const dates = payload.days.map((day) => day.date);
    const { data: existing } = await supabase
      .from("daily_metrics")
      .select("*")
      .in("date", dates);

    const byDate = new Map(
      ((existing ?? []) as Record<string, unknown>[]).map((row) => [String(row.date).slice(0, 10), row]),
    );
    const rows = payload.days.map((day) => {
      const incoming = dayToRow(day);
      const previous = byDate.get(day.date) ?? { date: day.date };
      return { ...previous, ...incoming };
    });

    const { error } = await supabase.from("daily_metrics").upsert(rows, { onConflict: "date" });
    if (error) throw new Error(`Failed to store daily metrics: ${error.message}`);
    daysWritten = rows.length;
  }

  let samplesWritten = 0;
  if (payload.samples.length) {
    const rows = payload.samples.map((sample) => sampleToRow(sample, payload.source));
    const { error } = await supabase
      .from("health_samples")
      .upsert(rows, {
        onConflict: "type,start_at,end_at,source",
        ignoreDuplicates: true,
      });
    if (error) throw new Error(`Failed to store samples: ${error.message}`);
    samplesWritten = rows.length;
  }

  await supabase.from("ingest_events").insert({
    source: payload.source,
    days_received: payload.days.length,
    days_written: daysWritten,
    samples_received: payload.samples.length,
    samples_written: samplesWritten,
    status: "ok",
  });

  return { daysWritten, samplesWritten };
}
