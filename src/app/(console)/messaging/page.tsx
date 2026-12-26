"use client";

import { BarList, TimeChart } from "@/components/charts";
import { Empty, ErrorNote, Guard, PageHeader, Pager, Panel, RangePicker, Select, Status, Table, cx } from "@/components/ui";
import { RANGE, useApi, useFilters } from "@/lib/api";
import { ago, appName, count, dateTime, label, ms, percent } from "@/lib/format";
import type { Page } from "@/lib/types";

interface Group { key: string; count: number; sent: number; failed: number; recipients: number; lastAt: string | null; successRate: number | null }
interface ProviderUse { channel: string; provider: string; used: number; sent: number; failed: number; skipped: number; avgMs: number; lastAt: string | null; successRate: number | null }
interface Messaging {
  byChannel: Group[]; byApp: Group[]; providers: ProviderUse[]; series: { bucket: string; sent: number; failed: number }[];
  service?: { lastSeenAt: string; configured?: Record<string, Record<string, boolean>>; keyedApps?: string[] };
}
interface Attempt { provider: string; status: string; error: string; durationMs: number }
interface Delivery { id: number; occurredAt: string; app: string; channel: string; status: string; provider: string; template: string; recipientCount: number; recipients: string; error: string; durationMs: number; attempts: Attempt[] }

const CHANNELS = ["email", "sms", "push", "whatsapp", "identity", "file"];
const none = { used: 0, sent: 0, failed: 0, skipped: 0, avgMs: 0, lastAt: null, successRate: null };

/** Every known provider with its use, so ones never used still show up. */
function providerRows(data: Messaging, channel: string) {
  const configured = data.service?.configured ?? {};
  const rows = new Map<string, ProviderUse & { configured?: boolean }>();
  for (const [name, providers] of Object.entries(configured)) {
    if (channel && name !== channel) continue;
    for (const [provider, ready] of Object.entries(providers)) rows.set(`${name}/${provider}`, { ...none, channel: name, provider, configured: ready });
  }
  for (const use of data.providers) rows.set(`${use.channel}/${use.provider}`, { ...use, configured: configured[use.channel]?.[use.provider] });
  return [...rows.values()].sort((a, b) => CHANNELS.indexOf(a.channel) - CHANNELS.indexOf(b.channel) || b.used - a.used);
}

function MessagingView() {
  const { get, query } = useFilters();
  const { data, error, loading, reload } = useApi<Messaging>(`messaging?${query([...RANGE, "channel", "app"])}`);
  const deliveries = useApi<Page<Delivery>>(`messaging/deliveries?${query([...RANGE, "channel", "app", "status", "provider", "page"])}`);
  const appOptions = [...new Set([...(data?.byApp.map((row) => row.key) ?? []), ...(get("app") ? [get("app")] : [])])];
  const providerOptions = [...new Set(data ? providerRows(data, get("channel")).map((row) => row.provider) : [])];
  return (
    <>
      <PageHeader title="Messaging">
        <RangePicker />
        <Select name="channel" title="All channels" options={CHANNELS} />
        <Select name="app" title="All apps" options={appOptions.map((app) => [app, appName(app)] as [string, string])} />
      </PageHeader>
      {error && <ErrorNote message={error} retry={reload} />}
      {!data ? !error && <Empty>Loading…</Empty> : (
        <div className={cx("mb-5 space-y-5 transition-opacity", loading && "opacity-60")} aria-busy={loading}>
          <p className="text-muted">{data.service ? `maol_service last reported ${ago(data.service.lastSeenAt).toLowerCase()}.` : "maol_service has not reported yet. Activity appears here once its updated version is running."}</p>
              <Panel title="Sent and failed" note="A message counts as sent when any provider accepted it">
                <TimeChart title="Messages sent and failed over time" kind="stack" rows={data.series} series={[{ key: "sent", name: "Sent", color: "var(--series-1)" }, { key: "failed", name: "Failed", color: "var(--critical)" }]} />
              </Panel>
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="By channel">
              {data.byChannel.length === 0 ? <Empty>Nothing sent in this period.</Empty> : <BarList rows={data.byChannel.map((row) => ({ key: row.key, name: label(row.key), value: row.count, detail: `${percent(row.successRate)} successful` }))} />}
            </Panel>
            <Panel title="By app">
              {data.byApp.length === 0 ? <Empty>No apps were active.</Empty> : <BarList rows={data.byApp.slice(0, 5).map((row) => ({ key: row.key, name: appName(row.key), value: row.count, detail: `${count(row.failed)} failed` }))} />}
            </Panel>
          </div>
            <Panel title="Provider use" note="If one provider fails, the next is tried, so one message can use several" flush>
              <Table caption="Use of each messaging provider" rows={providerRows(data, get("channel"))} rowKey={(row) => `${row.channel}/${row.provider}`} empty="No provider activity in this period."
                columns={[
                  { head: "Provider", cell: (row) => <span className="whitespace-nowrap font-medium">{label(row.provider)}</span> },
                  { head: "Channel", cell: (row) => <span className="whitespace-nowrap">{label(row.channel)}</span> },
                  { head: "Keys", cell: (row) => (row.configured === undefined ? "–" : <Status value={row.configured ? "configured" : "missing"} />) },
                  { head: "Times used", right: true, cell: (row) => count(row.used) },
                  { head: "Sent", right: true, cell: (row) => count(row.sent) },
                  { head: "Failed", right: true, cell: (row) => count(row.failed) },
                  { head: "Success", right: true, cell: (row) => percent(row.successRate) },
                  { head: "Average time", right: true, cell: (row) => (row.used ? ms(row.avgMs) : "–") },
                  { head: "Last used", right: true, cell: (row) => ago(row.lastAt) },
                ]} />
            </Panel>
        </div>
      )}
      <Panel title="Delivery log" note="Message text is never recorded, and recipients are partly hidden" flush action={
        <div className="flex flex-wrap gap-2">
          <Select name="status" title="Any result" options={[["sent", "Sent"], ["failed", "Failed"]]} />
          <Select name="provider" title="Any provider" options={providerOptions} />
        </div>}>
        {deliveries.error && <ErrorNote message={deliveries.error} retry={deliveries.reload} />}
        <Table caption="Message deliveries" rows={deliveries.data?.content} loading={deliveries.loading} rowKey={(row) => row.id} empty="No messages match."
          expand={(row) => row.attempts.length === 0 ? <p>{row.error || "No provider was tried."}</p> : (
            <ol className="space-y-2">{row.attempts.map((attempt, index) => (
              <li key={index} className="flex flex-wrap items-center gap-x-4 gap-y-1"><span className="num w-4 text-muted">{index + 1}</span><span className="w-36 font-medium">{label(attempt.provider)}</span><Status value={attempt.status} /><span className="num text-muted">{ms(attempt.durationMs)}</span>{attempt.status === "failed" && <span className="min-w-0">{attempt.error}</span>}</li>
            ))}</ol>
          )}
          columns={[
            { head: "Channel", cell: (row) => <><span className="whitespace-nowrap">{label(row.channel)}</span>{row.template && <span className="block text-[13px] text-muted">{row.template}</span>}</> },
            { head: "App", cell: (row) => appName(row.app) },
            { head: "To", cell: (row) => row.recipients || "–" },
            { head: "Result", cell: (row) => <Status value={row.status} /> },
            { head: "Provider", cell: (row) => <span className="whitespace-nowrap">{row.provider ? label(row.provider) : "–"}</span> },
            { head: "When", right: true, cell: (row) => dateTime(row.occurredAt) },
          ]} />
        <Pager page={deliveries.data} />
      </Panel>
    </>
  );
}

export default function MessagingPage() {
  return <Guard permission="messaging.view"><MessagingView /></Guard>;
}
