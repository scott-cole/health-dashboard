import { timingSafeEqual } from "node:crypto";

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function isValidIngestKey(request: Request): boolean {
  const expected = process.env.INGEST_API_KEY;
  if (!expected) return process.env.NODE_ENV !== "production";

  const header = request.headers.get("authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7) : "";
  const provided = bearer || request.headers.get("x-api-key") || "";
  return Boolean(provided) && safeEqual(provided, expected);
}
