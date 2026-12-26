import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, clientHeaders, consoleApi, isSameOrigin, unreachable } from "@/lib/server";

// The session token lives only in an httpOnly cookie, so page scripts can
// never read it.

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return Response.json({ error: "Request blocked" }, { status: 403 });
  let upstream: Response;
  try {
    upstream = await fetch(consoleApi("auth/login"), {
      method: "POST",
      headers: { ...clientHeaders(request), "content-type": "application/json" },
      body: await request.text(),
      cache: "no-store",
    });
  } catch {
    return unreachable();
  }
  const body = await upstream.json().catch(() => ({ error: "Sign in failed" }));
  if (!upstream.ok) return Response.json(body, { status: upstream.status });

  const { token, expiresAt, ...session } = body;
  const secure = (request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "")) === "https";
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
  return Response.json(session);
}

export async function DELETE(request: NextRequest) {
  if (!isSameOrigin(request)) return Response.json({ error: "Request blocked" }, { status: 403 });
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    // Best effort: the browser is signed out even if the service is down.
    await fetch(consoleApi("auth/logout"), { method: "POST", headers: { authorization: `Bearer ${token}` } }).catch(() => undefined);
  }
  jar.delete(SESSION_COOKIE);
  return new Response(null, { status: 204 });
}
