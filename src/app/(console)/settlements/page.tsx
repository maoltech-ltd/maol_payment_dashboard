"use client";

import Link from "next/link";
import { useSession } from "@/components/session";
import { ErrorNote, FilterRow, Guard, Mono, PageHeader, Pager, Panel, Search, Select, Status, Table } from "@/components/ui";
import { useApi, useFilters } from "@/lib/api";
import { appName, count, dateTime, label } from "@/lib/format";
import type { App, Page } from "@/lib/types";

interface Settlement { id: number; transactionId: string; userId: string; amount: number; type: string; createdAt: string }

function Settlements() {
  const { can } = useSession();
  const { query } = useFilters();
  const { data, error, loading, reload } = useApi<Page<Settlement>>(`settlements?${query(["userId", "service", "page"])}`);
  const { data: apps } = useApi<{ content: App[] }>(can("services.view") ? "services" : null);
  return (
    <>
      <PageHeader title="Settlements" />
      <FilterRow>
        <Search name="userId" placeholder="Customer ID" />
        {apps && <Select name="service" title="Any app" options={apps.content.map((app) => [app.clientId, appName(app.clientId, app.name)] as [string, string])} />}
      </FilterRow>
      {error && <ErrorNote message={error} retry={reload} />}
      <Panel flush>
        <Table caption="Wallet settlements" rows={data?.content} loading={loading} rowKey={(row) => row.id} empty="No wallet settlements match."
          columns={[
            { head: "Transaction", cell: (row) => can("transactions.view") ? <Link className="text-brand underline underline-offset-2" href={`/transactions/${encodeURIComponent(row.transactionId.replace(/-(RF|REV)$/, ""))}`}><Mono>{row.transactionId}</Mono></Link> : <Mono>{row.transactionId}</Mono> },
            { head: "Kind", cell: (row) => <Status value={label(row.type.toUpperCase())} /> },
            { head: "Customer", cell: (row) => <Mono>{row.userId}</Mono> },
            { head: "Amount", right: true, cell: (row) => count(row.amount) },
            { head: "Settled", right: true, cell: (row) => dateTime(row.createdAt) },
          ]} />
        <Pager page={data} />
      </Panel>
    </>
  );
}

export default function SettlementsPage() {
  return <Guard permission="settlements.view"><Settlements /></Guard>;
}
