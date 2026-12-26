"use client";

import Link from "next/link";
import { useSession } from "@/components/session";
import { ErrorNote, FilterRow, Guard, PageHeader, Pager, Panel, Search, Select, Table } from "@/components/ui";
import { useApi, useFilters } from "@/lib/api";
import { ago, appName, count, dateTime } from "@/lib/format";
import type { App, Page } from "@/lib/types";

interface Customer { id: string; firstName: string; lastName: string; email: string; phone: string; service: string; accountVerified: boolean; createdAt: string; payments: number; lastPaymentAt: string | null }

function Customers() {
  const { can } = useSession();
  const { query } = useFilters();
  const { data, error, loading, reload } = useApi<Page<Customer>>(`customers?${query(["search", "service", "page"])}`);
  const { data: apps } = useApi<{ content: App[] }>(can("services.view") ? "services" : null);
  return (
    <>
      <PageHeader title="Customers" />
      <FilterRow>
        <Search placeholder="Name, email, phone or customer ID" />
        {apps && <Select name="service" title="Any app" options={apps.content.map((app) => [app.clientId, appName(app.clientId, app.name)] as [string, string])} />}
      </FilterRow>
      {error && <ErrorNote message={error} retry={reload} />}
      <Panel flush>
        <Table caption="Customers" rows={data?.content} loading={loading} rowKey={(row) => row.id} empty="No customers match."
          columns={[
            { head: "Customer", cell: (row) => <><div className="font-medium">{`${row.firstName} ${row.lastName}`.trim() || "No name"}</div><div className="text-[13px] text-muted">{row.email}</div></> },
            { head: "Phone", cell: (row) => row.phone || "–" },
            { head: "App", cell: (row) => appName(row.service) },
            { head: "Bank account", cell: (row) => (row.accountVerified ? "Verified" : "Not verified") },
            { head: "Transactions", right: true, cell: (row) => row.payments > 0 && can("transactions.view") ? <Link className="text-brand underline underline-offset-2" href={`/transactions?userId=${encodeURIComponent(row.id)}`}>{count(row.payments)}</Link> : count(row.payments) },
            { head: "Last payment", right: true, cell: (row) => ago(row.lastPaymentAt) },
            { head: "Joined", right: true, cell: (row) => dateTime(row.createdAt) },
          ]} />
        <Pager page={data} />
      </Panel>
    </>
  );
}

export default function CustomersPage() {
  return <Guard permission="customers.view"><Customers /></Guard>;
}
