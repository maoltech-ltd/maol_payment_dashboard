"use client";

import Link from "next/link";
import { BarList, TimeChart } from "@/components/charts";
import { useSession } from "@/components/session";
import { Welcome } from "@/components/shell";
import { Empty, ErrorNote, Mono, PageHeader, Panel, RangePicker, Table, cx } from "@/components/ui";
import { RANGE, useApi, useFilters } from "@/lib/api";
import { ago, appName, count, dateTime, label, money, percent } from "@/lib/format";
import type { App, Breakdown, Overview } from "@/lib/types";

/** Change against the previous period of the same length. */
function Delta({ now, before, points, goodWhen = "up" }: { now: number | null; before: number | null; points?: boolean; goodWhen?: "up" | "down" }) {
  if (now === null || before === null || (!points && before === 0)) return <span className="text-muted">No earlier data to compare</span>;
  const change = points ? now - before : ((now - before) / before) * 100;
  const rounded = Math.round(change * 10) / 10;
  if (rounded === 0) return <span className="text-muted">Same as previous period</span>;
  const good = rounded > 0 === (goodWhen === "up");
  return (
    <span className="text-muted">
      <span className={cx("num font-medium", good ? "text-brand" : "text-danger")}>{rounded > 0 ? "▲" : "▼"} {Math.abs(rounded).toLocaleString("en-NG")}{points ? " pts" : "%"}</span> vs previous period
    </span>
  );
}

function Stat({ title, value, children }: { title: string; value: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 bg-panel px-5 py-4">
      <div className="text-muted">{title}</div>
      <div className="mt-0.5 truncate text-[26px] font-semibold leading-tight tracking-tight">{value}</div>
      <div className="mt-1 text-[13px]">{children}</div>
    </div>
  );
}

function Split({ title, rows, currency, name = label }: { title: string; rows: Breakdown[]; currency: string; name?: (key: string) => string }) {
  return (
    <Panel title={title}>
      {rows.length === 0 ? <Empty>No payments in this period.</Empty> : (
        <BarList format={(value) => money(value, currency, true)}
          rows={[...rows].sort((a, b) => b.amount - a.amount).slice(0, 6).map((row) => ({ key: row.key, name: name(row.key), value: row.amount, detail: `${count(row.count)} payments, ${percent(row.successRate)} successful` }))} />
      )}
    </Panel>
  );
}

export default function OverviewPage() {
  const session = useSession();
  const { get, set, query } = useFilters();
  const allowed = session.can("dashboard.view");
  const { data, error, loading, reload } = useApi<Overview>(allowed ? `overview?${query([...RANGE, "service", "currency"])}` : null);
  const { data: apps } = useApi<{ content: App[] }>(allowed && session.can("services.view") ? "services" : null);
  if (!allowed) return <Welcome session={session} />;

  const currency = data?.currency ?? "NGN";
  const seesTransactions = session.can("transactions.view");
  return (
    <>
      <PageHeader title="Overview">
        <RangePicker />
        {apps && (
          <select aria-label="App" className="control" value={get("service")} onChange={(event) => set({ service: event.target.value })}>
            <option value="">All apps</option>
            {apps.content.map((app) => <option key={app.clientId} value={app.clientId}>{appName(app.clientId, app.name)}</option>)}
          </select>
        )}
        {(data?.currencies?.length ?? 0) > 1 && (
          <select aria-label="Currency" className="control" value={currency} onChange={(event) => set({ currency: event.target.value })}>
            {data!.currencies!.map((item) => <option key={item.currency}>{item.currency}</option>)}
          </select>
        )}
      </PageHeader>
      {error && <ErrorNote message={error} retry={reload} />}
      {!data ? !error && <Empty>Loading…</Empty> : (
        <div className={cx("space-y-5 transition-opacity", loading && "opacity-60")} aria-busy={loading}>
          {data.stalePending.count > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-line bg-panel px-5 py-3">
              <span className="min-w-0 flex-1"><strong className="font-semibold">{count(data.stalePending.count)} payments</strong> worth {money(data.stalePending.amount, currency)} have been pending for over an hour. The oldest is from {dateTime(data.stalePending.oldest)}.</span>
              {seesTransactions && <Link href={`/transactions?status=PENDING&sortDir=asc${get("service") ? `&service=${encodeURIComponent(get("service"))}` : ""}`} className="font-medium text-brand underline underline-offset-2">Review pending</Link>}
            </div>
          )}
          <div className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
            <Stat title="Money in" value={money(data.totals.moneyIn, currency, data.totals.moneyIn >= 1e7)}><Delta now={data.totals.moneyIn} before={data.previous.moneyIn} /></Stat>
            <Stat title="Money out" value={money(data.totals.moneyOut, currency, data.totals.moneyOut >= 1e7)}><span className="text-muted">Payouts and withdrawals</span></Stat>
            <Stat title="Success rate" value={percent(data.totals.successRate)}><Delta points now={data.totals.successRate} before={data.previous.successRate} /></Stat>
            <Stat title="Failed" value={count(data.totals.failed)}><Delta goodWhen="down" now={data.totals.failed} before={data.previous.failed} /></Stat>
            <Stat title="Transactions" value={count(data.totals.count)}><Delta now={data.totals.count} before={data.previous.count} /></Stat>
            <Stat title="Pending" value={count(data.totals.pending)}><span className="text-muted">{money(data.totals.pendingAmount, currency)} waiting</span></Stat>
            <Stat title="Value of failed payments" value={money(data.totals.failedAmount, currency, data.totals.failedAmount >= 1e7)}><Delta goodWhen="down" now={data.totals.failedAmount} before={data.previous.failedAmount} /></Stat>
            <Stat title="Fees recorded" value={money(data.totals.fees, currency)}><span className="text-muted">On completed payments</span></Stat>
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            <Panel title="Money in and out" note="Completed payments. Transfers between customers are not counted.">
              <TimeChart title="Money in and out over time" kind="line" rows={data.series} format={(value) => money(value, currency)}
                series={[{ key: "moneyIn", name: "Money in", color: "var(--series-1)" }, { key: "moneyOut", name: "Money out", color: "var(--series-2)" }]} />
            </Panel>
            <Panel title="Completed and failed" note="Number of payments that reached an outcome">
              <TimeChart title="Completed and failed payments over time" kind="stack" rows={data.series}
                series={[{ key: "completed", name: "Completed", color: "var(--series-1)" }, { key: "failed", name: "Failed", color: "var(--critical)" }]} />
            </Panel>
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <Split title="By provider" rows={data.byProvider} currency={currency} />
            <Split title="By app" rows={data.byService} currency={currency} name={(key) => appName(key)} />
            <Split title="By type" rows={data.byType} currency={currency} />
          </div>
          {data.recentFailures && (
            <Panel title="Latest failed payments" flush action={<Link href="/transactions?status=FAILED" className="font-medium text-brand underline underline-offset-2">See all failed</Link>}>
              <Table caption="Latest failed payments" rows={data.recentFailures} rowKey={(row) => row.id} empty="No failed payments."
                columns={[
                  { head: "Reference", cell: (row) => <Link href={`/transactions/${encodeURIComponent(row.reference)}`} className="text-brand underline underline-offset-2"><Mono>{row.reference}</Mono></Link> },
                  { head: "App", cell: (row) => appName(row.serviceClientId) },
                  { head: "Provider", cell: (row) => label(row.paymentProvider) },
                  { head: "Amount", right: true, cell: (row) => money(row.amount, row.currency) },
                  { head: "When", right: true, cell: (row) => ago(row.createdAt) },
                ]} />
            </Panel>
          )}
        </div>
      )}
    </>
  );
}
