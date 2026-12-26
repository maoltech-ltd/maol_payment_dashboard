"use client";

import { AlertTriangle, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Circle, Clock, Copy, RotateCcw, X, XCircle } from "lucide-react";
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { count, label } from "@/lib/format";
import { useFilters } from "@/lib/api";
import { useSession } from "./session";

export const cx = (...parts: (string | false | undefined | null)[]) => parts.filter(Boolean).join(" ");

const BUTTON = {
  primary: "bg-brand text-brand-ink hover:opacity-90",
  plain: "border border-line bg-panel text-ink hover:bg-sunken",
  danger: "border border-line bg-panel text-danger hover:bg-sunken",
  ghost: "text-muted hover:bg-sunken hover:text-ink",
};
export const buttonClass = (kind: keyof typeof BUTTON = "plain") =>
  cx("inline-flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 font-medium transition disabled:opacity-50", BUTTON[kind]);

export function Button({ kind = "plain", busy, children, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof BUTTON; busy?: boolean }) {
  return (
    <button type="button" {...props} disabled={busy || props.disabled} aria-busy={busy || undefined} className={cx(buttonClass(kind), className)}>
      {children}
    </button>
  );
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <title>{`${title} · Maol Payment`}</title>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Panel({ title, note, action, children, flush }: { title?: string; note?: string; action?: ReactNode; children: ReactNode; flush?: boolean }) {
  return (
    <section className="min-w-0 rounded-lg border border-line bg-panel">
      {title && (
        <div className="flex flex-wrap items-start justify-between gap-2 px-5 pb-1 pt-4">
          <div>
            <h2 className="font-semibold">{title}</h2>
            {note && <p className="text-[13px] text-muted">{note}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={flush ? "pt-2" : "px-5 pb-5 pt-3"}>{children}</div>
    </section>
  );
}

export function ErrorNote({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div role="alert" className="my-3 flex flex-wrap items-center gap-3 rounded-md border border-line bg-panel px-4 py-3">
      <AlertTriangle size={18} className="shrink-0 text-danger" aria-hidden />
      <span className="min-w-0 flex-1">{message}</span>
      {retry && <Button onClick={retry}><RotateCcw size={15} aria-hidden />Try again</Button>}
    </div>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="px-5 py-10 text-center text-muted">{children}</p>;

const STATUS: Record<string, { icon: typeof Circle; color: string; text?: string }> = {
  completed: { icon: CheckCircle2, color: "var(--good)" }, success: { icon: CheckCircle2, color: "var(--good)" }, sent: { icon: CheckCircle2, color: "var(--good)" },
  successful: { icon: CheckCircle2, color: "var(--good)" }, paid: { icon: CheckCircle2, color: "var(--good)" }, active: { icon: CheckCircle2, color: "var(--good)" }, configured: { icon: CheckCircle2, color: "var(--good)" },
  failed: { icon: XCircle, color: "var(--critical)" }, suspended: { icon: XCircle, color: "var(--critical)" }, disabled: { icon: XCircle, color: "var(--critical)" },
  pending: { icon: Clock, color: "var(--warning)" }, scheduled: { icon: Clock, color: "var(--warning)" }, refunded: { icon: RotateCcw, color: "var(--muted)" },
  skipped: { icon: Circle, color: "var(--muted)", text: "Not set up" }, seen: { icon: Circle, color: "var(--muted)", text: "Not registered" }, missing: { icon: Circle, color: "var(--muted)", text: "Not set up" },
};
export function Status({ value }: { value: string }) {
  const { icon: Icon, color, text } = STATUS[value.toLowerCase()] ?? { icon: Circle, color: "var(--muted)" };
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap align-middle">
      <Icon size={15} style={{ color }} aria-hidden />
      {text ?? label(value.toUpperCase())}
    </span>
  );
}

export function HttpStatus({ code }: { code: number }) {
  const color = code >= 500 || code === 0 ? "var(--critical)" : code >= 400 ? "var(--warning)" : "var(--good)";
  const Icon = code >= 400 || code === 0 ? XCircle : CheckCircle2;
  return <span className="num inline-flex items-center gap-1.5 align-middle"><Icon size={15} style={{ color }} aria-hidden />{code || "No reply"}</span>;
}

export const Mono = ({ children }: { children: ReactNode }) => <span className="break-words font-mono text-[13px]">{children}</span>;

export interface Column<T> { head: string; cell: (row: T) => ReactNode; right?: boolean }

export function Table<T>({ rows, columns, rowKey, expand, empty = "Nothing to show yet.", loading, caption }: {
  rows: T[] | undefined; columns: Column<T>[]; rowKey: (row: T) => string | number; expand?: (row: T) => ReactNode; empty?: ReactNode; loading?: boolean; caption: string;
}) {
  const [open, setOpen] = useState<string | number | null>(null);
  if (!rows) return <Empty>{loading ? "Loading…" : "Not available."}</Empty>;
  if (rows.length === 0) return <Empty>{empty}</Empty>;
  return (
    <div className={cx("overflow-x-auto transition-opacity", loading && "opacity-60")} aria-busy={loading}>
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-[13px] text-muted">
            {expand && <th className="w-10"><span className="sr-only">Details</span></th>}
            {columns.map((column) => (
              <th key={column.head} scope="col" className={cx("whitespace-nowrap px-3 py-2 font-medium first:pl-5 last:pr-5", column.right && "text-right")}>{column.head}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const key = rowKey(row);
            const isOpen = open === key;
            return (
              <Fragment key={key}>
                <tr className="border-b border-line last:border-0 hover:bg-sunken/60">
                  {expand && (
                    <td className="pl-3">
                      <button type="button" aria-expanded={isOpen} aria-label={isOpen ? "Hide details" : "Show details"} onClick={() => setOpen(isOpen ? null : key)} className="grid size-8 place-items-center rounded-md text-muted hover:bg-sunken hover:text-ink">
                        <ChevronDown size={16} className={cx("transition", isOpen && "rotate-180")} aria-hidden />
                      </button>
                    </td>
                  )}
                  {columns.map((column) => (
                    <td key={column.head} className={cx("px-3 py-2.5 align-middle first:pl-5 last:pr-5", column.right && "num text-right whitespace-nowrap")}>{column.cell(row)}</td>
                  ))}
                </tr>
                {expand && isOpen && <tr className="border-b border-line bg-sunken/50"><td colSpan={columns.length + 1} className="px-5 py-4">{expand(row)}</td></tr>}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Pager({ page }: { page: { page: number; size: number; totalElements: number; totalPages: number } | undefined }) {
  const { set } = useFilters();
  if (!page || page.totalElements === 0) return null;
  const first = page.page * page.size + 1;
  const go = (next: number) => set({ page: next ? String(next) : "" });
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
      <span className="num text-muted">{count(first)}–{count(Math.min(first + page.size - 1, page.totalElements))} of {count(page.totalElements)}</span>
      <span className="flex gap-2">
        <Button aria-label="Previous page" disabled={page.page === 0} onClick={() => go(page.page - 1)}><ChevronLeft size={16} aria-hidden /></Button>
        <Button aria-label="Next page" disabled={page.page + 1 >= page.totalPages} onClick={() => go(page.page + 1)}><ChevronRight size={16} aria-hidden /></Button>
      </span>
    </nav>
  );
}

export const FilterRow = ({ children }: { children: ReactNode }) => <div className="mb-5 flex flex-wrap items-end gap-2">{children}</div>;

export function Select({ name, title, options }: { name: string; title: string; options: (string | [string, string])[] }) {
  const { get, set } = useFilters();
  return (
    <select aria-label={title} value={get(name)} onChange={(event) => set({ [name]: event.target.value })} className="control">
      <option value="">{title}</option>
      {options.map((option) => {
        const [value, text] = typeof option === "string" ? [option, label(option)] : option;
        return <option key={value} value={value}>{text}</option>;
      })}
    </select>
  );
}

export function Search({ name = "search", placeholder }: { name?: string; placeholder: string }) {
  const { get, set } = useFilters();
  const current = get(name);
  return (
    // Keyed so the box follows the URL when filters are cleared.
    <form key={current} role="search" className="min-w-0 flex-1 basis-56" onSubmit={(event) => { event.preventDefault(); set({ [name]: String(new FormData(event.currentTarget).get("q") ?? "").trim() }); }}>
      <input name="q" type="search" defaultValue={current} placeholder={placeholder} aria-label={placeholder} className="control w-full" onBlur={(event) => { const value = event.target.value.trim(); if (value !== current) set({ [name]: value }); }} />
    </form>
  );
}

const RANGES: [string, string][] = [["24h", "Last 24 hours"], ["7d", "Last 7 days"], ["30d", "Last 30 days"], ["90d", "Last 90 days"], ["custom", "Custom dates"]];

export function RangePicker({ fallback = "7d" }: { fallback?: string }) {
  const { get, set } = useFilters();
  const custom = Boolean(get("from"));
  const today = new Date().toLocaleDateString("en-CA");
  return (
    <>
      <select aria-label="Date range" className="control" value={custom ? "custom" : get("range") || fallback}
        onChange={(event) => { const value = event.target.value; set(value === "custom" ? { range: "", from: today, to: today } : { range: value, from: "", to: "" }); }}>
        {RANGES.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
      {custom && (
        <>
          <input type="date" aria-label="From" className="control" value={get("from")} max={get("to") || today} onChange={(event) => event.target.value && set({ from: event.target.value })} />
          <input type="date" aria-label="To" className="control" value={get("to") || today} min={get("from")} max={today} onChange={(event) => event.target.value && set({ to: event.target.value })} />
        </>
      )}
    </>
  );
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={onClose} className="w-[min(32rem,calc(100vw-2rem))] rounded-lg border border-line bg-panel p-0">
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
        <h2 id={id} className="text-base font-semibold">{title}</h2>
        <button type="button" aria-label="Close" onClick={() => ref.current?.close()} className="grid size-8 place-items-center rounded-md text-muted hover:bg-sunken"><X size={18} aria-hidden /></button>
      </div>
      <div className="px-5 py-4">{children}</div>
    </dialog>
  );
}

export function Field({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <label className="mb-4 block">
      <span className="mb-1 block font-medium">{title}</span>
      {children}
      {hint && <span className="mt-1 block text-[13px] text-muted">{hint}</span>}
    </label>
  );
}

/** Runs one action at a time and keeps its error for display. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

export function Confirm({ title, children, action, danger, onConfirm, onClose }: { title: string; children: ReactNode; action: string; danger?: boolean; onConfirm: () => Promise<void>; onClose: () => void }) {
  const { busy, error, run } = useAction();
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="mb-4">{children}</div>
      {error && <ErrorNote message={error} />}
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button kind={danger ? "danger" : "primary"} busy={busy} onClick={() => run(onConfirm)}>{action}</Button>
      </div>
    </Dialog>
  );
}

export function CopyValue({ title, value }: { title: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mb-3">
      <div className="mb-1 font-medium">{title}</div>
      <div className="flex items-center gap-2 rounded-md bg-sunken py-1.5 pl-3 pr-1.5">
        <code className="min-w-0 flex-1 break-all font-mono text-[13px]">{value}</code>
        <Button kind="ghost" onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true), () => setCopied(false))}><Copy size={15} aria-hidden />{copied ? "Copied" : "Copy"}</Button>
      </div>
    </div>
  );
}

export function Json({ title, value }: { title: string; value: unknown }) {
  return (
    <div className="min-w-0">
      <h3 className="mb-1 text-[13px] font-medium text-muted">{title}</h3>
      <pre tabIndex={0} className="max-h-80 overflow-auto rounded-md border border-line bg-panel p-3 font-mono text-[12.5px] leading-relaxed">{value ? JSON.stringify(value, null, 2) : "Empty"}</pre>
    </div>
  );
}

export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid min-w-0 grid-cols-[minmax(7rem,auto)_minmax(0,1fr)] gap-x-6 gap-y-2.5">
      {items.map(([term, value]) => <Fragment key={term}><dt className="text-muted">{term}</dt><dd className="min-w-0 break-words">{value || "–"}</dd></Fragment>)}
    </dl>
  );
}

/** Hides a page from roles without access. The API enforces it as well. */
export function Guard({ permission, children }: { permission: string; children: ReactNode }) {
  const { can } = useSession();
  if (can(permission)) return children;
  return <Empty>Your role does not include this page. Ask an administrator if you need it.</Empty>;
}
