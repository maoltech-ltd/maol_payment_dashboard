"use client";

import Link from "next/link";
import { useSession } from "@/components/session";
import { ErrorNote, FilterRow, Guard, Json, Mono, PageHeader, Pager, Panel, Search, Select, Status, Table } from "@/components/ui";
import { useApi, useFilters } from "@/lib/api";
import { dateTime, label, money } from "@/lib/format";
import type { Page, Webhook } from "@/lib/types";

function Webhooks() {
  const { can } = useSession();
  const { query } = useFilters();
  const { data, error, loading, reload } = useApi<Page<Webhook>>(`webhooks?${query(["provider", "reference", "page"])}`);
  return (
    <>
      <PageHeader title="Webhooks" />
      <FilterRow>
        <Search name="reference" placeholder="Exact payment reference" />
        <Select name="provider" title="Any provider" options={["paystack", "monnify", "flutterwave"]} />
      </FilterRow>
      {error && <ErrorNote message={error} retry={reload} />}
      <Panel flush>
        <Table caption="Webhooks from payment providers" rows={data?.content} loading={loading} rowKey={(row) => `${row.provider}${row.id}`} empty="No webhooks match."
          expand={(row) => <Json title="Payload" value={row.payload} />}
          columns={[
            { head: "Provider", cell: (row) => label(row.provider) },
            { head: "Event", cell: (row) => row.event || "–" },
            { head: "Reference", cell: (row) => row.reference ? can("transactions.view") ? <Link className="text-brand underline underline-offset-2" href={`/transactions/${encodeURIComponent(row.reference)}`}><Mono>{row.reference}</Mono></Link> : <Mono>{row.reference}</Mono> : "–" },
            { head: "Status", cell: (row) => (row.status ? <Status value={row.status} /> : "–") },
            { head: "Amount", right: true, cell: (row) => (row.amount ? money(row.amount, row.currency) : "–") },
            { head: "Received", right: true, cell: (row) => dateTime(row.createdAt) },
          ]} />
        <Pager page={data} />
      </Panel>
    </>
  );
}

export default function WebhooksPage() {
  return <Guard permission="webhooks.view"><Webhooks /></Guard>;
}
