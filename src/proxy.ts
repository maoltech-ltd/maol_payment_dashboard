import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/server";

/** Sends signed-out visitors to the sign-in page. This is only for
 * convenience: maol_payment checks the session on every request. */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const url = request.nextUrl.clone();
  const next = url.pathname + url.search;
  url.pathname = "/login";
  url.search = next === "/" ? "" : `?next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!api|login|_next|favicon.ico|icon.svg).*)"] };
