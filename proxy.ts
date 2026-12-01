import { NextResponse, type NextRequest } from "next/server";

/** Optional HTTP Basic auth for the dashboard UI. Ingest uses its own API key. */
export function proxy(request: NextRequest) {
  const user = process.env.DASHBOARD_USERNAME;
  const password = process.env.DASHBOARD_PASSWORD;
  if (!user || !password) return NextResponse.next();

  const header = request.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    try {
      const decoded = atob(header.slice(6));
      const separator = decoded.indexOf(":");
      const suppliedUser = decoded.slice(0, separator);
      const suppliedPassword = decoded.slice(separator + 1);
      if (suppliedUser === user && suppliedPassword === password) {
        return NextResponse.next();
      }
    } catch {
      // Invalid base64 falls through to the 401 response.
    }
  }

  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Health Dashboard", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
