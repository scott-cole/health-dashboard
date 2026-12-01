import { readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { XMLParser } from "fast-xml-parser";
import type { HealthSample } from "../src/lib/types";

/** Minimal .env.local loader so the script works without extra dependencies. */
function loadEnv(): void {
  const path = resolve(process.cwd(), ".env.local");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    const [, key, raw] = match;
    if (process.env[key] !== undefined) continue;
    process.env[key] = raw.replace(/^["']|["']$/g, "");
  }
}

function asArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

function toIso(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function main(): void {
  loadEnv();

  const input = process.argv[2] ?? resolve(homedir(), "Downloads/export/export.xml");
  if (!existsSync(input)) {
    console.error(`File not found: ${input}`);
    process.exit(1);
  }

  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    trimValues: true,
    parseTagValue: false,
  });
  const xml = parser.parse(readFileSync(input, "utf8")) as Record<string, unknown>;
  const healthData = (xml.HealthData ?? xml.Export ?? xml) as Record<string, unknown>;

  const samples: HealthSample[] = [];

  for (const record of asArray<Record<string, unknown>>(healthData.Record as never)) {
    const startAt = toIso(record["@_startDate"]);
    if (!startAt) continue;
    const endAt = toIso(record["@_endDate"]) ?? startAt;
    const rawValue = typeof record["@_value"] === "string" ? record["@_value"] : undefined;
    const numeric = rawValue !== undefined && rawValue.trim() !== "" ? Number(rawValue) : NaN;
    samples.push({
      type: String(record["@_type"] ?? "Unknown"),
      value: Number.isFinite(numeric) ? numeric : undefined,
      textValue: Number.isFinite(numeric) ? undefined : rawValue,
      unit: typeof record["@_unit"] === "string" ? record["@_unit"] : undefined,
      startAt,
      endAt,
      source: typeof record["@_sourceName"] === "string" ? record["@_sourceName"] : "apple-health-export",
    });
  }

  for (const workout of asArray<Record<string, unknown>>(healthData.Workout as never)) {
    const startAt = toIso(workout["@_startDate"]);
    if (!startAt) continue;
    const endAt = toIso(workout["@_endDate"]) ?? startAt;
    samples.push({
      type: "workout",
      textValue: String(workout["@_workoutActivityType"] ?? "Workout"),
      startAt,
      endAt,
      source: "apple-health-export",
    });
  }

  if (!samples.length) {
    console.error("No records found in the export. Check that you passed export.xml.");
    process.exit(1);
  }

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const apiKey = process.env.INGEST_API_KEY;

  console.log(`Parsed ${samples.length} records. Posting to ${appUrl}/api/ingest ...`);

  fetch(`${appUrl}/api/ingest`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify({ source: "xml-import", samples }),
  })
    .then(async (response) => {
      const body = await response.text();
      console.log(body);
      if (!response.ok) process.exitCode = 1;
    })
    .catch((error) => {
      console.error("Request failed:", error);
      process.exitCode = 1;
    });
}

main();
