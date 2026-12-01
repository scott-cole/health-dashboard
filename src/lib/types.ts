export type SleepStages = {
  total?: number;
  inBed?: number;
  awake?: number;
  deep?: number;
  core?: number;
  rem?: number;
};

export type HeartRateSummary = {
  resting?: number;
  average?: number;
  min?: number;
  max?: number;
};

export type Workout = {
  type: string;
  start?: string;
  minutes?: number;
  distanceKm?: number;
  calories?: number;
};

export type DayMetrics = {
  date: string;
  steps?: number;
  distanceKm?: number;
  activeEnergyKcal?: number;
  exerciseMinutes?: number;
  flightsClimbed?: number;
  sleep?: SleepStages;
  heartRate?: HeartRateSummary;
  hrvMs?: number;
  weightKg?: number;
  bodyFatPercent?: number;
  respiratoryRate?: number;
  bloodOxygenPercent?: number;
  workouts?: Workout[];
  source?: string;
};

export type HealthSample = {
  date?: string;
  type: string;
  value?: number;
  textValue?: string;
  unit?: string;
  startAt: string;
  endAt: string;
  source?: string;
  metadata?: Record<string, unknown>;
};

export type NormalisedPayload = {
  days: DayMetrics[];
  samples: HealthSample[];
  source: string;
};

export type DashboardData = {
  days: DayMetrics[];
  mode: "demo" | "live";
  lastIngestAt: string | null;
};
