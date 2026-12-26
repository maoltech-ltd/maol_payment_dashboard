import type { NextRequest } from "next/server";

export const SESSION_COOKIE = "maol_console";

export function consoleApi(path: string): string {
  const base = (process.env.MAOL_PAYMENT_API_URL || "http://localhost:1111/api/v1").replace(/\/+$/, "");
  return `${base}/console/${path}`;
}

/** Browsers send Origin on every write, so a mismatch means another site is
 * trying to use this session. */
export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Passes the visitor's address on for the audit log and sign-in limits. */
export function clientHeaders(request: NextRequest): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const name of ["x-forwarded-for", "x-real-ip", "user-agent"]) {
    const value = request.headers.get(name);
    if (value) headers[name] = value;
  }
  return headers;
}

export const unreachable = () =>
  Response.json({ error: "The payment service is not responding. Try again shortly." }, { status: 502 });
