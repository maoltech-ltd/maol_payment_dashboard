"use client";

import { ErrorNote, Guard, HttpStatus, Json, Mono, PageHeader, Pager, Panel, RangePicker, Select, Status, Table, Empty } from "@/components/ui";
import { RANGE, useApi, useFilters } from "@/lib/api";
import { ago, count, dateTime, label, ms, percent } from "@/lib/format";
import type { Page } from "@/lib/types";

interface Provider { key: string; name: string; configured: boolean; default: boolean; calls: number; failedCalls: number; callSuccessRate: number | null; avgMs: number; lastErrorAt: string | null; transactions: number; transactionSuccessRate: number | null }
interface Operation { tag: string; calls: number; failed: number; avgMs: number; lastErrorAt: string | null; provider: string }
interface Call { id: number; createdAt: string; tag: string; method: string; url: string; status: string; responseCode: number; durationMs: number; error: string; request: unknown; response: unknown }

const operationName = (tag: string) => { const text = tag.replace(/_/g, " "); return text.charAt(0).toUpperCase() + text.slice(1); };

function Providers() {
  const { query } = useFilters();
  const { data, error, loading, reload } = useApi<{ providers: Provider[]; operations: Operation[] }>(`providers?${query(RANGE)}`);
  const calls = useApi<Page<Call>>(`providers/calls?${query([...RANGE, "provider", "status", "page"])}`);
  return (
    <>
      <PageHeader title="Payment providers"><RangePicker /></PageHeader>
      {error && <ErrorNote message={error} retry={reload} />}
      {data ? (
        <div className="mb-5 grid gap-5 2xl:grid-cols-[3fr_2fr]">
          <Panel title="Providers" flush>
            <Table caption="Payment providers" rows={data.providers} loading={loading} rowKey={(row) => row.key}
              columns={[
                { head: "Provider", cell: (row) => <><span className="font-medium">{row.name}</span>{row.default && <span className="block text-[13px] text-muted">Server default</span>}</> },
                { head: "Keys", cell: (row) => <Status value={row.configured ? "configured" : "missing"} /> },
                { head: "Payments", right: true, cell: (row) => count(row.transactions) },
                { head: "Payment success", right: true, cell: (row) => percent(row.transactionSuccessRate) },
                { head: "API calls", right: true, cell: (row) => count(row.calls) },
                { head: "Call success", right: true, cell: (row) => percent(row.callSuccessRate) },
                { head: "Average time", right: true, cell: (row) => (row.calls ? ms(row.avgMs) : "–") },
              ]} />
          </Panel>
          <Panel title="Calls by operation" flush>
            <div className="max-h-72 overflow-y-auto">
              <Table caption="Provider calls by operation" rows={data.operations} loading={loading} rowKey={(row) => row.tag} empty="No provider calls in this period."
                columns={[
                  { head: "Operation", cell: (row) => operationName(row.tag) },
                  { head: "Calls", right: true, cell: (row) => count(row.calls) },
                  { head: "Failed", right: true, cell: (row) => count(row.failed) },
                  { head: "Last failure", right: true, cell: (row) => (row.lastErrorAt ? ago(row.lastErrorAt) : "–") },
                ]} />
            </div>
          </Panel>
        </div>
      ) : !error && <Empty>Loading…</Empty>}
      <Panel title="Call log" note="Keys and ID numbers are hidden" flush action={
        <div className="flex flex-wrap gap-2">
          <Select name="provider" title="Any provider" options={["paystack", "monnify", "flutterwave", "verifyme"]} />
          <Select name="status" title="Any result" options={["success", "failed"].map((value) => [value, label(value.toUpperCase())] as [string, string])} />
        </div>}>
        {calls.error && <ErrorNote message={calls.error} retry={calls.reload} />}
        <Table caption="Calls to payment providers" rows={calls.data?.content} loading={calls.loading} rowKey={(row) => row.id} empty="No calls match."
          expand={(row) => <div className="space-y-3">{row.error && <p>{row.error}</p>}<div className="grid gap-4 lg:grid-cols-2"><Json title="Sent" value={row.request} /><Json title="Received" value={row.response} /></div></div>}
          columns={[
            { head: "Operation", cell: (row) => <span className="whitespace-nowrap">{operationName(row.tag)}</span> },
            { head: "Address", cell: (row) => <Mono>{row.method} {row.url}</Mono> },
            { head: "Result", cell: (row) => <HttpStatus code={row.responseCode} /> },
            { head: "Time", right: true, cell: (row) => ms(row.durationMs) },
            { head: "When", right: true, cell: (row) => dateTime(row.createdAt) },
          ]} />
        <Pager page={calls.data} />
      </Panel>
    </>
  );
}

export default function ProvidersPage() {
  return <Guard permission="providers.view"><Providers /></Guard>;
}
