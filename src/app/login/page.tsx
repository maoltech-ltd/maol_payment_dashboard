import type { Metadata } from "next";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  return (
    <main className="grid min-h-dvh bg-rail lg:grid-cols-[1fr_30rem]">
      <div className="flex flex-col justify-end p-8 text-rail-ink lg:p-14">
        <p className="max-w-[18ch] text-4xl font-semibold leading-tight tracking-tight lg:text-6xl">Maol Payment</p>
        <p className="mt-3 max-w-[44ch] text-base text-rail-muted">Payments, providers and messages for every connected app.</p>
      </div>
      <div className="flex flex-col justify-center bg-panel px-8 py-12 lg:px-14">
        <h1 className="mb-6 text-2xl font-semibold tracking-tight">Sign in</h1>
        <LoginForm next={typeof next === "string" ? next : "/"} />
      </div>
    </main>
  );
}
