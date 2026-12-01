import { isValidIngestKey } from "@/lib/auth";
import { storeIngest } from "@/lib/db";
import { normaliseIngest } from "@/lib/normalise";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isValidIngestKey(request)) {
    return Response.json(
      { ok: false, error: "Invalid or missing API key" },
      { status: 401, headers: { "WWW-Authenticate": 'Bearer realm="Health Ingest"' } },
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Request body must be valid JSON" }, { status: 400 });
  }

  let payload;
  try {
    payload = normaliseIngest(raw);
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Invalid payload" },
      { status: 400 },
    );
  }

  if (!payload.days.length && !payload.samples.length) {
    return Response.json(
      {
        ok: false,
        error:
          "No metrics found. Send { days: [...] }, { samples: [...] }, { data: {...} }, or a single day object.",
      },
      { status: 422 },
    );
  }

  try {
    const result = await storeIngest(payload);
    return Response.json({
      ok: true,
      source: payload.source,
      dates: payload.days.map((day) => day.date),
      ...result,
    });
  } catch (error) {
    console.error("Ingest failed", error);
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Storage failed" },
      { status: 500 },
    );
  }
}

export async function GET() {
  return Response.json({
    endpoint: "/api/ingest",
    method: "POST",
    auth: "Bearer <INGEST_API_KEY> or x-api-key",
  });
}
