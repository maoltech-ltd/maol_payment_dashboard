"use client";

import { Activity, ArrowLeftRight, Boxes, KeyRound, LayoutDashboard, LogOut, Menu, MessageSquare, Moon, Plug, ScrollText, ShieldCheck, Users, UserRound, Wallet, Webhook, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { useApi } from "@/lib/api";
import type { Session } from "@/lib/types";
import { SessionProvider } from "./session";
import { Button, cx, Empty, ErrorNote } from "./ui";

export const NAV = [
  { group: "", items: [{ href: "/", text: "Overview", icon: LayoutDashboard, permission: "dashboard.view" }] },
  { group: "Payments", items: [
    { href: "/transactions", text: "Transactions", icon: ArrowLeftRight, permission: "transactions.view" },
    { href: "/settlements", text: "Settlements", icon: Wallet, permission: "settlements.view" },
    { href: "/customers", text: "Customers", icon: Users, permission: "customers.view" },
    { href: "/webhooks", text: "Webhooks", icon: Webhook, permission: "webhooks.view" },
  ] },
  { group: "Platform", items: [
    { href: "/apps", text: "Connected apps", icon: Boxes, permission: "services.view" },
    { href: "/providers", text: "Payment providers", icon: Plug, permission: "providers.view" },
    { href: "/messaging", text: "Messaging", icon: MessageSquare, permission: "messaging.view" },
    { href: "/api-activity", text: "API activity", icon: Activity, permission: "api.view" },
  ] },
  { group: "Administration", items: [
    { href: "/staff", text: "Staff", icon: UserRound, permission: "staff.view" },
    { href: "/roles", text: "Roles", icon: ShieldCheck, permission: "roles.view" },
    { href: "/audit", text: "Audit log", icon: ScrollText, permission: "audit.view" },
  ] },
];

const railItem = "flex h-9 w-full items-center gap-3 rounded-md px-3";

async function signOut() {
  await fetch("/api/session", { method: "DELETE" }).catch(() => undefined);
  window.location.assign("/login");
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
}

export function Shell({ children }: { children: ReactNode }) {
  const { data: session, error, reload } = useApi<Session>("me");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (!session) {
    return <main className="mx-auto max-w-lg p-6">{error ? <ErrorNote message={error} retry={reload} /> : <Empty>Loading…</Empty>}</main>;
  }
  // Until a temporary password is replaced, every other page is closed.
  const locked = session.user.mustChangePassword;
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <SessionProvider value={session}>
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-panel focus:px-3 focus:py-2">Skip to content</a>
      <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="flex h-14 items-center justify-between bg-rail px-4 text-rail-ink lg:hidden">
          <strong className="font-semibold">Maol Payment</strong>
          <button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)} className="grid size-10 place-items-center rounded-md">{open ? <X aria-hidden /> : <Menu aria-hidden />}</button>
        </div>
        <aside className={cx("bg-rail text-rail-ink lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto", !open && "hidden")}>
          <div className="hidden px-6 pb-2 pt-6 text-[17px] font-semibold lg:block">Maol Payment</div>
          <nav aria-label="Main" className="flex-1 px-3 py-2">
            {!locked && NAV.map(({ group, items }) => {
              const allowed = items.filter((item) => session.permissions.includes(item.permission));
              return allowed.length > 0 && (
                <div key={group} className="mb-4">
                  {group && <div className="px-3 pb-1 text-[13px] text-rail-muted">{group}</div>}
                  {allowed.map(({ href, text, icon: Icon }) => (
                    <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={isActive(href) ? "page" : undefined} className={cx(railItem, isActive(href) ? "bg-rail-active font-medium text-white" : "hover:bg-rail-active/60")}>
                      <Icon size={17} aria-hidden />{text}
                    </Link>
                  ))}
                </div>
              );
            })}
          </nav>
          <div className="border-t border-white/10 p-3">
            <div className="px-3 pb-2"><div className="truncate font-medium">{session.user.name}</div><div className="truncate text-[13px] text-rail-muted">{session.user.roleName}</div></div>
            <Link href="/account" onClick={() => setOpen(false)} className={cx(railItem, "hover:bg-rail-active/60")}><KeyRound size={17} aria-hidden />Change password</Link>
            <button type="button" onClick={toggleTheme} className={cx(railItem, "hover:bg-rail-active/60")}><Moon size={17} aria-hidden />Switch theme</button>
            <button type="button" onClick={signOut} className={cx(railItem, "hover:bg-rail-active/60")}><LogOut size={17} aria-hidden />Sign out</button>
          </div>
        </aside>
        <main id="content" className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[84rem]">
            {locked && pathname !== "/account"
              ? <Empty>Choose a new password to continue. <Link href="/account" className="text-brand underline">Change password</Link></Empty>
              : <Suspense fallback={<Empty>Loading…</Empty>}>{children}</Suspense>}
          </div>
        </main>
      </div>
    </SessionProvider>
  );
}

export function Welcome({ session }: { session: Session }) {
  const first = NAV.flatMap((group) => group.items).find((item) => session.permissions.includes(item.permission));
  return <Empty>{first ? <Link href={first.href}><Button>Go to {first.text}</Button></Link> : "Your role has no pages yet. Ask an administrator for access."}</Empty>;
}
