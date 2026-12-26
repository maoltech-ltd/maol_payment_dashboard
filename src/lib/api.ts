"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function api<T>(path: string, init?: { method?: string; body?: unknown; signal?: AbortSignal }): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/console/${path}`, {
      method: init?.method ?? "GET",
      headers: init?.body === undefined ? undefined : { "content-type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init?.signal,
    });
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new ApiError("Could not reach the server. Check your connection and try again.", 0);
  }
  const text = await response.text();
  let body: { error?: string; code?: string } | undefined;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    body = undefined;
  }
  if (response.ok) return body as T;
  if (response.status === 401) {
    // Full navigation, so no signed-in state survives. The cookie is cleared
    // first or the sign-in page would bounce straight back.
    await fetch("/api/session", { method: "DELETE" }).catch(() => undefined);
    const here = window.location.pathname + window.location.search;
    window.location.assign(`/login?next=${encodeURIComponent(here)}`);
  }
  if (body?.code === "password_change_required" && window.location.pathname !== "/account") window.location.assign("/account");
  throw new ApiError(body?.error ?? "Something went wrong. Try again.", response.status);
}

/** Loads a path and reloads when it changes. The previous data stays
 * available while loading so screens do not flash. */
export function useApi<T>(path: string | null) {
  const [version, setVersion] = useState(0);
  const key = path === null ? null : `${path}#${version}`;
  const [state, setState] = useState<{ key: string | null; data?: T; error?: string }>({ key: null });

  useEffect(() => {
    if (path === null || key === null) return;
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal })
      .then((data) => setState({ key, data }))
      .catch((error: Error) => {
        if (error.name !== "AbortError") setState((previous) => ({ key, data: previous.data, error: error.message }));
      });
    return () => controller.abort();
  }, [path, key]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data: state.data, error: state.key === key ? state.error : undefined, loading: key !== null && state.key !== key, reload };
}

/** Filters live in the URL, so a filtered view can be bookmarked or shared. */
export function useFilters() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const get = (name: string) => params.get(name) ?? "";
  const set = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    if (!("page" in changes)) next.delete("page");
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false });
  };
  /** Query string for the API: the named filters, plus fixed extras. */
  const query = (names: string[], extra: Record<string, string> = {}) => {
    const out = new URLSearchParams(extra);
    for (const name of names) if (get(name)) out.set(name, get(name));
    return out.toString();
  };
  return { get, set, query };
}

export const RANGE = ["range", "from", "to"];
