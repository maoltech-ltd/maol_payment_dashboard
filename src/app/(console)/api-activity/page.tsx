"use client";

import { Button, ErrorNote, Guard, HttpStatus, Mono, PageHeader, Pager, Panel, RangePicker, Select, Table } from "@/components/ui";
import { RANGE, useApi, useFilters } from "@/lib/api";
import { ago, appName, count, dateTime, ms } from "@/lib/format";
import type { Page } from "@/lib/types";

interface Endpoint { source: string; method: string; route: string; calls: number; failed: number; serverErrors: number; avgMs: number; lastAt: string | null }
interface Request { id: number; occurredAt: string; source: string; app: string; method: string; route: string; status: number; durationMs: number; ipAddress: string; userAgent: string; error: string }

const SORTS: Record<string, (a: Endpoint, b: Endpoint) => number> = {
  "": (a, b) => b.calls - a.calls || a.route.localeCompare(b.route),
  failed: (a, b) => b.failed - a.failed || b.calls - a.calls,
  slow: (a, b) => b.avgMs - a.avgMs,
};

function ApiActivity() {
  const { get, set, query } = useFilters();
  const { data, error, loading, reload } = useApi<{ content: Endpoint[] }>(`api/endpoints?${query(RANGE)}`);
  const requests = useApi<Page<Request>>(`api/requests?${query([...RANGE, "source", "app", "method", "route", "status", "page"])}`);
  const endpoints = data?.content.filter((row) => !get("source") || row.source === get("source")).sort(SORTS[get("order")] ?? SORTS[""]);
  return (
    <>
      <PageHeader title="API activity">
        <RangePicker />
        <Select name="source" title="Both services" options={["maol_payment", "maol_service"]} />
      </PageHeader>
      {error && <ErrorNote message={error} retry={reload} />}
      <div className="space-y-5">
        <Panel title="Endpoints" note={endpoints && `${count(endpoints.length)} endpoints, including unused ones`} flush action={<Select name="order" title="Most used first" options={[["failed", "Most failures first"], ["slow", "Slowest first"]]} />}>
          <div className="max-h-[32rem] overflow-y-auto">
            <Table caption="API endpoints" rows={endpoints} loading={loading} rowKey={(row) => `${row.source}${row.method}${row.route}`}
              columns={[
                { head: "Endpoint", cell: (row) => <button type="button" className="text-left text-brand underline underline-offset-2" onClick={() => set({ source: row.source, method: row.method, route: row.route })}><Mono>{row.method} {row.route}</Mono></button> },
                { head: "Service", cell: (row) => row.source },
                { head: "Requests", right: true, cell: (row) => count(row.calls) },
                { head: "Failed", right: true, cell: (row) => count(row.failed) },
                { head: "Server errors", right: true, cell: (row) => count(row.serverErrors) },
                { head: "Average time", right: true, cell: (row) => (row.calls ? ms(row.avgMs) : "–") },
                { head: "Last used", right: true, cell: (row) => ago(row.lastAt) },
              ]} />
          </div>
        </Panel>
        <Panel title="Request log" note={get("route") ? `Only ${get("method")} ${get("route")}` : undefined} flush action={
          <div className="flex flex-wrap gap-2">
            {(get("route") || get("app")) && <Button kind="ghost" onClick={() => set({ route: "", method: "", app: "" })}>Show all requests</Button>}
            <Select name="status" title="Any result" options={[["success", "Successful"], ["failed", "Failed"], ["server_error", "Server errors"]]} />
          </div>}>
          {requests.error && <ErrorNote message={requests.error} retry={requests.reload} />}
          <Table caption="API requests" rows={requests.data?.content} loading={requests.loading} rowKey={(row) => row.id} empty="No requests match."
            columns={[
              { head: "Request", cell: (row) => <><Mono>{row.method} {row.route}</Mono>{row.error && <span className="block text-[13px] text-muted">{row.error}</span>}</> },
              { head: "App", cell: (row) => row.app ? <button type="button" className="text-brand underline underline-offset-2" onClick={() => set({ app: row.app })}>{appName(row.app)}</button> : "–" },
              { head: "Result", cell: (row) => <HttpStatus code={row.status} /> },
              { head: "Time", right: true, cell: (row) => ms(row.durationMs) },
              { head: "From", cell: (row) => <span title={row.userAgent} className="num whitespace-nowrap">{row.ipAddress || "–"}</span> },
              { head: "When", right: true, cell: (row) => dateTime(row.occurredAt) },
            ]} />
          <Pager page={requests.data} />
        </Panel>
      </div>
    </>
  );
}

export default function ApiActivityPage() {
  return <Guard permission="api.view"><ApiActivity /></Guard>;
}
