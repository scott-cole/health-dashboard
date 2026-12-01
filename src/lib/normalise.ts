import type {
  DayMetrics,
  HealthSample,
  HeartRateSummary,
  NormalisedPayload,
  SleepStages,
  Workout,
} from "./types";

type UnknownRecord = Record<string, unknown>;

const METRIC_KEYS: Record<string, keyof DayMetrics | `${keyof DayMetrics}.${string}`> = {
  stepcount: "steps",
  steps: "steps",
  step: "steps",
  distance: "distanceKm",
  distancewalkingrunning: "distanceKm",
  distancekm: "distanceKm",
  distancecycling: "distanceKm",
  activeenergy: "activeEnergyKcal",
  activeenergyburned: "activeEnergyKcal",
  energy: "activeEnergyKcal",
  calories: "activeEnergyKcal",
  kcal: "activeEnergyKcal",
  exercise: "exerciseMinutes",
  exerciseminutes: "exerciseMinutes",
  appleexercisetime: "exerciseMinutes",
  flightsclimbed: "flightsClimbed",
  flights: "flightsClimbed",
  sleep: "sleep",
  sleepanalysis: "sleep",
  restingheartrate: "heartRate.resting",
  restinghr: "heartRate.resting",
  heartrate: "heartRate.average",
  hr: "heartRate.average",
  hrv: "hrvMs",
  heartvariability: "hrvMs",
  weight: "weightKg",
  bodymass: "weightKg",
  bodyfat: "bodyFatPercent",
  bodyfatpercentage: "bodyFatPercent",
  respiratoryrate: "respiratoryRate",
  bloodoxygen: "bloodOxygenPercent",
  oxygensaturation: "bloodOxygenPercent",
  spo2: "bloodOxygenPercent",
};

const SLEEP_KEYS: Record<string, keyof SleepStages> = {
  total: "total",
  totalminutes: "total",
  duration: "total",
  inbed: "inBed",
  inbedminutes: "inBed",
  timeinbed: "inBed",
  awake: "awake",
  awakeminutes: "awake",
  deep: "deep",
  deepsleep: "deep",
  core: "core",
  coresleep: "core",
  light: "core",
  rem: "rem",
  remsleep: "rem",
};

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function key(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.replace(/,/g, ""));
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function toDate(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const trimmed = value.trim();
  const datePrefix = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (datePrefix) return datePrefix[1];
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString().slice(0, 10);
}

function toIso(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const trimmed = value.trim();
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  const date = toDate(trimmed);
  return date ? `${date}T00:00:00.000Z` : undefined;
}

function convert(value: number | undefined, unit: unknown, target: "km" | "kg"): number | undefined {
  if (value === undefined) return undefined;
  const u = typeof unit === "string" ? unit.toLowerCase() : "";
  if (target === "km") {
    if (u === "mi" || u === "mile" || u === "miles") return value * 1.609344;
    if (u === "m" || u === "meter" || u === "meters") return value / 1000;
    return value;
  }
  if (u === "lb" || u === "lbs" || u === "pound" || u === "pounds") return value * 0.45359237;
  return value;
}

function stageFromText(value: unknown): keyof SleepStages | undefined {
  if (typeof value !== "string") return undefined;
  const k = key(value);
  if (k.includes("deep")) return "deep";
  if (k.includes("rem")) return "rem";
  if (k.includes("core") || k.includes("light")) return "core";
  if (k.includes("awake")) return "awake";
  if (k.includes("inbed")) return "inBed";
  return undefined;
}

function setPath(target: UnknownRecord, path: string, value: unknown): void {
  const [root, child] = path.split(".");
  if (!child) {
    target[root] = value;
    return;
  }
  const existing = isRecord(target[root]) ? target[root] : {};
  (existing as UnknownRecord)[child] = value;
  target[root] = existing;
}

function parseSleepValue(value: unknown): SleepStages | undefined {
  if (typeof value === "number" || typeof value === "string") {
    const minutes = toNumber(value);
    if (minutes !== undefined) return { total: minutes };
    const stage = stageFromText(value);
    return stage ? { [stage]: 0 } : undefined;
  }
  if (!isRecord(value) && !Array.isArray(value)) return undefined;
  const entries = Array.isArray(value)
    ? value.map((item, index) => [String(index), item] as const)
    : Object.entries(value);
  const result: UnknownRecord = {};
  for (const [name, raw] of entries) {
    const stage = SLEEP_KEYS[key(name)];
    if (!stage) continue;
    const minutes = isRecord(raw) ? toNumber(raw.qty ?? raw.value ?? raw.minutes) : toNumber(raw);
    if (minutes !== undefined) result[stage] = minutes;
  }
  return Object.keys(result).length ? (result as SleepStages) : undefined;
}

export function parseDay(raw: unknown): DayMetrics | null {
  if (!isRecord(raw)) return null;
  const date = toDate(raw.date ?? raw.day ?? raw.Date);
  if (!date) return null;

  const out: UnknownRecord = { date };
  for (const [name, rawValue] of Object.entries(raw)) {
    const k = key(name);
    if (k === "date" || k === "day") continue;
    if (k === "workouts" || k === "workout") {
      if (Array.isArray(rawValue) || isRecord(rawValue)) {
        const list = Array.isArray(rawValue) ? rawValue : [rawValue];
        out.workouts = list
          .map((item) => {
            if (!isRecord(item)) return null;
            const workout: Workout = {
              type: String(item.type ?? item.name ?? item.workoutType ?? "Workout"),
              start: toIso(item.start ?? item.startDate ?? item.startAt),
              minutes: toNumber(item.minutes ?? item.duration ?? item.qty),
              distanceKm: convert(
                toNumber(item.distanceKm ?? item.distance ?? item.qty),
                item.unit,
                "km",
              ),
              calories: toNumber(item.calories ?? item.activeEnergy ?? item.energy),
            };
            return workout;
          })
          .filter((item): item is Workout => item !== null);
      }
      continue;
    }

    const path = METRIC_KEYS[k];
    if (!path) continue;

    if (path === "sleep") {
      const sleep = parseSleepValue(rawValue);
      if (sleep) out.sleep = { ...(isRecord(out.sleep) ? out.sleep : {}), ...sleep };
      continue;
    }

    if (path.startsWith("heartRate.")) {
      const hrPath = path.split(".")[1] as keyof HeartRateSummary;
      const value = isRecord(rawValue)
        ? toNumber(rawValue.qty ?? rawValue.value ?? rawValue[hrPath])
        : toNumber(rawValue);
      if (value !== undefined) setPath(out, path, value);
      continue;
    }

    const numeric = isRecord(rawValue)
      ? toNumber(rawValue.qty ?? rawValue.value ?? rawValue.minutes)
      : toNumber(rawValue);
    if (numeric === undefined) continue;
    const unit = isRecord(rawValue) ? rawValue.unit : undefined;
    const converted = path === "distanceKm" ? convert(numeric, unit, "km") : numeric;
    setPath(out, path, converted);
  }

  return out as DayMetrics;
}

export function parseSample(raw: unknown, defaultType?: string): HealthSample | null {
  if (!isRecord(raw)) return null;
  const type = String(raw.type ?? raw.name ?? raw.metric ?? defaultType ?? "unknown");
  const startAt = toIso(raw.startAt ?? raw.start ?? raw.startDate ?? raw.date ?? raw.timestamp);
  if (!startAt) return null;
  const endAt = toIso(raw.endAt ?? raw.end ?? raw.endDate) ?? startAt;
  const numeric = toNumber(raw.value ?? raw.qty ?? raw.quantity ?? raw.minutes ?? raw.count);
  const text = numeric === undefined ? raw.value ?? raw.qty ?? raw.textValue : undefined;

  return {
    date: toDate(raw.date ?? startAt.slice(0, 10)),
    type,
    value: numeric,
    textValue: typeof text === "string" ? text : undefined,
    unit: typeof raw.unit === "string" ? raw.unit : undefined,
    startAt,
    endAt,
    source: typeof raw.source === "string" ? raw.source : undefined,
    metadata: isRecord(raw.metadata) ? raw.metadata : undefined,
  };
}

function parseDataMap(data: unknown): HealthSample[] {
  if (!isRecord(data)) return [];
  const samples: HealthSample[] = [];
  for (const [name, entries] of Object.entries(data)) {
    if (!Array.isArray(entries)) continue;
    for (const entry of entries) {
      const sample = parseSample(entry, name);
      if (sample) samples.push(sample);
    }
  }
  return samples;
}

function mergeDays(a: DayMetrics, b: DayMetrics): DayMetrics {
  return {
    ...a,
    ...Object.fromEntries(
      Object.entries(b).filter(([, value]) => value !== undefined && value !== null),
    ),
    date: a.date,
  };
}

export function rollupSamples(samples: HealthSample[]): DayMetrics[] {
  const byDate = new Map<string, UnknownRecord>();

  const ensure = (date: string): UnknownRecord => {
    if (!byDate.has(date)) byDate.set(date, { date });
    return byDate.get(date)!;
  };
  const add = (date: string, field: string, amount: number): void => {
    const day = ensure(date);
    day[field] = ((day[field] as number | undefined) ?? 0) + amount;
  };
  const collect = (date: string, field: string, value: number): void => {
    const day = ensure(date);
    const list = (day[field] as number[] | undefined) ?? [];
    list.push(value);
    day[field] = list;
  };

  for (const sample of samples) {
    const date = sample.date ?? sample.startAt.slice(0, 10);
    const k = key(sample.type);
    const unit = sample.unit;

    if (k === "stepcount" || k === "steps") {
      if (sample.value !== undefined) add(date, "steps", sample.value);
    } else if (k.startsWith("distance")) {
      const km = convert(sample.value, unit, "km");
      if (km !== undefined) add(date, "distanceKm", km);
    } else if (k.includes("activeenergy") || k === "calories" || k === "energy") {
      if (sample.value !== undefined) add(date, "activeEnergyKcal", sample.value);
    } else if (k === "exercise" || k === "exerciseminutes" || k === "appleexercisetime") {
      if (sample.value !== undefined) add(date, "exerciseMinutes", sample.value);
    } else if (k === "flightsclimbed") {
      if (sample.value !== undefined) add(date, "flightsClimbed", sample.value);
    } else if (k === "sleep" || k === "sleepanalysis") {
      const stage =
        stageFromText(sample.textValue) ?? stageFromText(sample.value) ?? "total";
      const duration =
        (new Date(sample.endAt).getTime() - new Date(sample.startAt).getTime()) / 60000;
      const minutes = duration > 0 && duration < 1440 ? duration : sample.value;
      if (minutes !== undefined && minutes > 0) add(date, `sleep:${stage}`, minutes);
    } else if (k === "restingheartrate" || k === "restinghr") {
      if (sample.value !== undefined) collect(date, "restingHr", sample.value);
    } else if (k === "heartrate" || k === "hr") {
      if (sample.value !== undefined) collect(date, "hr", sample.value);
    } else if (k === "hrv" || k === "heartvariability") {
      if (sample.value !== undefined) collect(date, "hrv", sample.value);
    } else if (k === "weight" || k === "bodymass") {
      const kg = convert(sample.value, unit, "kg");
      if (kg !== undefined) collect(date, "weight", kg);
    } else if (k.includes("bodyfat")) {
      if (sample.value !== undefined) collect(date, "bodyFat", sample.value);
    } else if (k === "respiratoryrate") {
      if (sample.value !== undefined) collect(date, "respiratoryRate", sample.value);
    } else if (k.includes("oxygen") || k === "spo2") {
      if (sample.value !== undefined) collect(date, "bloodOxygen", sample.value);
    } else if (k === "workout") {
      const workout: Workout = {
        type: sample.textValue ?? "Workout",
        start: sample.startAt,
        minutes:
          (new Date(sample.endAt).getTime() - new Date(sample.startAt).getTime()) / 60000,
      };
      const day = ensure(date);
      const workouts = (day.workouts as Workout[] | undefined) ?? [];
      workouts.push(workout);
      day.workouts = workouts;
    }
  }

  const average = (values: number[] | undefined): number | undefined =>
    values?.length ? Math.round(values.reduce((sum, x) => sum + x, 0) / values.length) : undefined;

  return [...byDate.entries()]
    .map(([date, values]) => {
      const sleep: SleepStages = {};
      for (const [name, value] of Object.entries(values)) {
        if (!name.startsWith("sleep:")) continue;
        const stage = name.slice(6) as keyof SleepStages;
        sleep[stage] = Math.round((value as number) * 10) / 10;
      }
      const stageTotal = ["deep", "core", "rem"].reduce((sum, stage) => {
        const v = sleep[stage as keyof SleepStages] ?? 0;
        return sum + v;
      }, 0);
      if (stageTotal > 0) {
        sleep.total = Math.round(stageTotal);
        sleep.inBed = Math.round(stageTotal + (sleep.awake ?? 0));
      } else if (sleep.total) {
        sleep.total = Math.round(sleep.total);
      }

      const hrNumbers = values.hr as number[] | undefined;
      const heartRate: HeartRateSummary = {
        resting: average(values.restingHr as number[] | undefined),
        average: average(hrNumbers),
        min: hrNumbers?.length ? Math.round(Math.min(...hrNumbers)) : undefined,
        max: hrNumbers?.length ? Math.round(Math.max(...hrNumbers)) : undefined,
      };

      return {
        date,
        steps: values.steps ? Math.round(values.steps as number) : undefined,
        distanceKm:
          values.distanceKm !== undefined
            ? Math.round((values.distanceKm as number) * 10) / 10
            : undefined,
        activeEnergyKcal:
          values.activeEnergyKcal !== undefined
            ? Math.round(values.activeEnergyKcal as number)
            : undefined,
        exerciseMinutes:
          values.exerciseMinutes !== undefined
            ? Math.round(values.exerciseMinutes as number)
            : undefined,
        flightsClimbed:
          values.flightsClimbed !== undefined
            ? Math.round(values.flightsClimbed as number)
            : undefined,
        sleep: Object.keys(sleep).length ? sleep : undefined,
        heartRate: Object.values(heartRate).some((v) => v !== undefined) ? heartRate : undefined,
        hrvMs: average(values.hrv as number[] | undefined),
        weightKg:
          values.weight !== undefined
            ? Math.round((values.weight as number) * 10) / 10
            : undefined,
        bodyFatPercent:
          values.bodyFat !== undefined
            ? Math.round((values.bodyFat as number) * 10) / 10
            : undefined,
        respiratoryRate:
          values.respiratoryRate !== undefined
            ? Math.round((values.respiratoryRate as number) * 10) / 10
            : undefined,
        bloodOxygenPercent: average(values.bloodOxygen as number[] | undefined),
        workouts: (values.workouts as Workout[] | undefined) ?? undefined,
      } satisfies DayMetrics;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function normaliseIngest(payload: unknown): NormalisedPayload {
  if (!isRecord(payload)) throw new Error("Payload must be a JSON object");

  const source = typeof payload.source === "string" ? payload.source : "unknown";
  const days: DayMetrics[] = [];
  const samples: HealthSample[] = [];

  const addDays = (value: unknown): void => {
    if (!Array.isArray(value)) return;
    for (const item of value) {
      const day = parseDay(item);
      if (day) days.push(day);
    }
  };
  const addSamples = (value: unknown): void => {
    if (!Array.isArray(value)) return;
    for (const item of value) {
      const sample = parseSample(item);
      if (sample) samples.push(sample);
    }
  };

  addDays(payload.days ?? payload.metrics ?? payload.records);
  addSamples(payload.samples);
  samples.push(...parseDataMap(payload.data));

  if (!days.length && !samples.length) {
    const single = parseDay(payload);
    if (single) days.push(single);
  }
  if (!days.length && samples.length) days.push(...rollupSamples(samples));

  const merged = new Map<string, DayMetrics>();
  for (const day of days) {
    merged.set(day.date, merged.has(day.date) ? mergeDays(merged.get(day.date)!, day) : day);
  }

  return {
    days: [...merged.values()].sort((a, b) => a.date.localeCompare(b.date)),
    samples,
    source,
  };
}
