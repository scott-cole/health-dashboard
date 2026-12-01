-- Run this in the Supabase SQL editor before enabling the credentials in .env.local.

create table if not exists public.daily_metrics (
  date date primary key,
  steps integer,
  distance_km double precision,
  active_energy_kcal double precision,
  exercise_minutes integer,
  flights_climbed integer,
  sleep jsonb,
  heart_rate jsonb,
  hrv_ms double precision,
  weight_kg double precision,
  body_fat_percent double precision,
  respiratory_rate double precision,
  blood_oxygen_percent double precision,
  workouts jsonb,
  source text,
  updated_at timestamptz not null default now()
);

create table if not exists public.health_samples (
  id bigint generated always as identity primary key,
  date date not null,
  type text not null,
  value double precision,
  text_value text,
  unit text,
  start_at timestamptz not null,
  end_at timestamptz not null,
  source text not null default 'unknown',
  metadata jsonb,
  inserted_at timestamptz not null default now(),
  constraint health_samples_type_start_end_source_key
    unique (type, start_at, end_at, source)
);

create index if not exists health_samples_date_idx on public.health_samples (date desc);
create index if not exists health_samples_type_date_idx on public.health_samples (type, date desc);

create table if not exists public.ingest_events (
  id bigint generated always as identity primary key,
  received_at timestamptz not null default now(),
  source text,
  days_received integer not null default 0,
  days_written integer not null default 0,
  samples_received integer not null default 0,
  samples_written integer not null default 0,
  status text not null default 'ok',
  message text
);

create index if not exists ingest_events_received_at_idx on public.ingest_events (received_at desc);

alter table public.daily_metrics enable row level security;
alter table public.health_samples enable row level security;
alter table public.ingest_events enable row level security;
