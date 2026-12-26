import type { NextRequest } from "next/server";
import { SESSION_COOKIE, clientHeaders, consoleApi, isSameOrigin, unreachable } from "@/lib/server";

/** Forwards the browser's calls to maol_payment's /console API, adding the
 * session token from the cookie. Permissions are enforced over there. */
async function forward(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (path.some((part) => part === "." || part === "..")) return Response.json({ error: "Not found" }, { status: 404 });
  if (request.method !== "GET" && !isSameOrigin(request)) {
    return Response.json({ error: "Request blocked" }, { status: 403 });
  }
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return Response.json({ error: "Sign in to continue" }, { status: 401 });

  const body = request.method === "GET" ? undefined : await request.text();
  let upstream: Response;
  try {
    upstream = await fetch(consoleApi(path.map(encodeURIComponent).join("/")) + request.nextUrl.search, {
      method: request.method,
      headers: {
        ...clientHeaders(request),
        authorization: `Bearer ${token}`,
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body: body || undefined,
      cache: "no-store",
      signal: request.signal,
    });
  } catch {
    return unreachable();
  }
  const headers = new Headers({ "cache-control": "no-store" });
  for (const name of ["content-type", "content-disposition"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(upstream.status === 204 ? null : upstream.body, { status: upstream.status, headers });
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
