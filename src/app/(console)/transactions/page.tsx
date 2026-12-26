"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { useSession } from "@/components/session";
import { Button, ErrorNote, FilterRow, Guard, Mono, PageHeader, Pager, Panel, Search, Select, Status, Table, buttonClass } from "@/components/ui";
import { useApi, useFilters } from "@/lib/api";
import { appName, count, dateTime, label, money } from "@/lib/format";
import type { App, Page, Transaction } from "@/lib/types";

const FILTERS = ["status", "type", "direction", "provider", "service", "userId", "search", "from", "to", "sortBy", "sortDir"];
const EXPORT_LIMIT = 50000;

function Transactions() {
  const { can } = useSession();
  const { get, set, query } = useFilters();
  const { data, error, loading, reload } = useApi<Page<Transaction>>(`transactions?${query([...FILTERS, "page"])}`);
  const { data: apps } = useApi<{ content: App[] }>(can("services.view") ? "services" : null);
  const filtered = FILTERS.some((name) => get(name));
  return (
    <>
      <PageHeader title="Transactions">
        {can("transactions.export") && (
          <a href={`/api/console/transactions/export?${query(FILTERS)}`} download className={buttonClass()}><Download size={16} aria-hidden />Export CSV</a>
        )}
      </PageHeader>
      <FilterRow>
        <Search placeholder="Reference, description, recipient or customer ID" />
        <Select name="status" title="Any status" options={["COMPLETED", "PENDING", "FAILED", "REFUNDED", "SCHEDULED"]} />
        <Select name="type" title="Any type" options={["PAYMENT", "DEPOSIT", "WITHDRAWAL", "TRANSFER"]} />
        <Select name="provider" title="Any provider" options={["paystack", "monnify", "flutterwave", "internal"]} />
        {apps && <Select name="service" title="Any app" options={apps.content.map((app) => [app.clientId, appName(app.clientId, app.name)] as [string, string])} />}
        <input type="date" aria-label="From date" className="control" value={get("from")} onChange={(event) => set({ from: event.target.value })} />
        <input type="date" aria-label="To date" className="control" value={get("to")} min={get("from")} onChange={(event) => set({ to: event.target.value })} />
        <select aria-label="Sort" className="control" value={`${get("sortBy")}:${get("sortDir")}`} onChange={(event) => { const [sortBy, sortDir] = event.target.value.split(":"); set({ sortBy, sortDir }); }}>
          <option value=":">Newest first</option><option value=":asc">Oldest first</option><option value="amount:desc">Largest first</option><option value="amount:asc">Smallest first</option>
        </select>
        {filtered && <Button kind="ghost" onClick={() => set(Object.fromEntries(FILTERS.map((name) => [name, ""])))}>Clear</Button>}
      </FilterRow>
      {error && <ErrorNote message={error} retry={reload} />}
      {data && data.totalElements > EXPORT_LIMIT && can("transactions.export") && <p className="mb-3 text-muted">An export holds the first {count(EXPORT_LIMIT)} rows. Narrow the dates to get the rest.</p>}
      <Panel flush>
        <Table caption="Transactions" rows={data?.content} loading={loading} rowKey={(row) => row.id} empty={filtered ? "No transactions match these filters." : "No transactions yet."}
          columns={[
            { head: "Reference", cell: (row) => <Link href={`/transactions/${encodeURIComponent(row.reference)}`} className="text-brand underline underline-offset-2"><Mono>{row.reference}</Mono></Link> },
            { head: "Status", cell: (row) => <Status value={row.status} /> },
            { head: "Type", cell: (row) => <span className="whitespace-nowrap">{label(row.type.toUpperCase())} {row.type.toUpperCase() === "TRANSFER" && (row.direction === "credit" ? "in" : "out")}</span> },
            { head: "App", cell: (row) => appName(row.serviceClientId) },
            { head: "Provider", cell: (row) => <span className="whitespace-nowrap">{label(row.paymentProvider)}</span> },
            { head: "Amount", right: true, cell: (row) => money(row.amount, row.currency) },
            { head: "Created", right: true, cell: (row) => dateTime(row.createdAt) },
          ]} />
        <Pager page={data} />
      </Panel>
    </>
  );
}

export default function TransactionsPage() {
  return <Guard permission="transactions.view"><Transactions /></Guard>;
}
