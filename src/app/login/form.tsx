"use client";

import { Button, ErrorNote, Field, useAction } from "@/components/ui";

/** Only paths on this site: anything else could send staff to a fake page. */
function safeNext(next: string): string {
  try {
    const url = new URL(next, window.location.origin);
    return url.origin === window.location.origin && !url.pathname.startsWith("/login") ? url.pathname + url.search : "/";
  } catch {
    return "/";
  }
}

export function LoginForm({ next }: { next: string }) {
  const { busy, error, run } = useAction();
  return (
    <form
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        run(async () => {
          const response = await fetch("/api/session", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
          });
          const body = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(body.error ?? "Sign in failed. Try again.");
          window.location.assign(body.user?.mustChangePassword ? "/account" : safeNext(next));
        });
      }}
    >
      <Field title="Email"><input name="email" type="email" autoComplete="username" required autoFocus className="control w-full" /></Field>
      <Field title="Password"><input name="password" type="password" autoComplete="current-password" required className="control w-full" /></Field>
      {error && <ErrorNote message={error} />}
      <Button type="submit" kind="primary" busy={busy} className="w-full">{busy ? "Signing in…" : "Sign in"}</Button>
      <p className="mt-4 text-[13px] text-muted">Forgot your password? Ask an administrator to reset it.</p>
    </form>
  );
}
