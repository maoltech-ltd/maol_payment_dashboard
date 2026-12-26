"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useSession } from "@/components/session";
import { Button, Confirm, CopyValue, Dialog, ErrorNote, Facts, Field, Guard, Mono, PageHeader, Panel, RangePicker, Status, Table, useAction } from "@/components/ui";
import { RANGE, api, useApi, useFilters } from "@/lib/api";
import { ago, appName, count, dateTime, label, money } from "@/lib/format";
import type { App, Credentials, MessagingApp } from "@/lib/types";

interface Response { content: App[]; messagingApps: MessagingApp[]; supportedProviders: string[]; envDefaultProvider: string }

function KeysDialog({ keys, onClose }: { keys: Credentials; onClose: () => void }) {
  return (
    <Dialog title={`Keys for ${keys.clientId}`} onClose={onClose}>
      <p className="mb-4">Copy the secret key now. It is not stored, so it cannot be shown again.</p>
      <CopyValue title="Client ID" value={keys.clientId} />
      <CopyValue title="Public key" value={keys.publicKey} />
      <CopyValue title="Secret key" value={keys.secretKey} />
      <div className="mt-4 flex justify-end"><Button kind="primary" onClick={onClose}>I have saved the keys</Button></div>
    </Dialog>
  );
}

function ConnectDialog({ onClose, onDone }: { onClose: () => void; onDone: (keys: Credentials) => void }) {
  const { busy, error, run } = useAction();
  return (
    <Dialog title="Connect an app" onClose={onClose}>
      <form onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        run(async () => {
          const body = { name: form.get("name"), clientId: form.get("clientId"), currency: form.get("currency"), partner: form.get("partner") === "yes" };
          onDone((await api<{ credentials: Credentials }>("services", { method: "POST", body })).credentials);
        });
      }}>
        <Field title="Name"><input name="name" required maxLength={150} className="control w-full" /></Field>
        <Field title="Client ID" hint="Lowercase letters, numbers, - and _. This cannot be changed later."><input name="clientId" required maxLength={50} pattern="[a-z0-9_\-]+" className="control w-full font-mono" /></Field>
        <Field title="Currency"><input name="currency" defaultValue="NGN" required minLength={3} maxLength={3} className="control w-full uppercase" /></Field>
        <Field title="Access" hint="Separate partners only see their own customers. Choose first-party only for an app that uses ShareDrive sign-in.">
          <select name="partner" className="control w-full"><option value="yes">Separate partner</option><option value="no">First-party app</option></select>
        </Field>
        {error && <ErrorNote message={error} />}
        <div className="flex justify-end gap-2"><Button onClick={onClose}>Cancel</Button><Button type="submit" kind="primary" busy={busy}>Connect app</Button></div>
      </form>
    </Dialog>
  );
}

function ProviderSelect({ app, response, onSaved }: { app: App; response: Response; onSaved: () => void }) {
  const { busy, error, run } = useAction();
  return (
    <div>
      <select aria-label={`Default provider for ${app.name}`} className="control" disabled={busy} value={app.defaultProvider}
        onChange={(event) => { const provider = event.target.value; run(async () => { await api(`services/${encodeURIComponent(app.clientId)}/provider`, { method: "PUT", body: { provider } }); onSaved(); }); }}>
        <option value="">Server default ({label(response.envDefaultProvider)})</option>
        {response.supportedProviders.map((provider) => <option key={provider} value={provider}>{label(provider)}</option>)}
      </select>
      <p className="mt-1 text-[13px] text-muted">Applies to new payments and payouts straight away.</p>
      {error && <ErrorNote message={error} />}
    </div>
  );
}

function Apps() {
  const { can } = useSession();
  const { query } = useFilters();
  const { data, error, loading, reload } = useApi<Response>(`services?${query(RANGE)}`);
  const [connecting, setConnecting] = useState(false);
  const [keys, setKeys] = useState<Credentials>();
  const [confirm, setConfirm] = useState<{ app: App; kind: "status" | "keys" }>();
  const id = confirm && encodeURIComponent(confirm.app.clientId);
  const suspending = confirm?.app.status === "active";

  return (
    <>
      <PageHeader title="Connected apps">
        <RangePicker />
        {can("services.manage") && <Button kind="primary" onClick={() => setConnecting(true)}><Plus size={16} aria-hidden />Connect app</Button>}
      </PageHeader>
      {error && <ErrorNote message={error} retry={reload} />}
      <div className="space-y-5">
        <Panel title="Payments" note="Apps using maol_payment" flush>
          <Table caption="Apps connected to maol_payment" rows={data?.content.map((app) => ({ ...app, name: appName(app.clientId, app.name) }))} loading={loading} rowKey={(row) => row.clientId} empty="No apps are connected yet."
            expand={(app) => (
              <div className="grid gap-6 lg:grid-cols-2">
                <Facts items={[
                  ["Client ID", <Mono key="i">{app.clientId}</Mono>],
                  ["Public key", app.publicKey ? <Mono key="p">{app.publicKey}</Mono> : app.registered ? "" : "Set in the server environment"],
                  ["Access", app.partner ? "Separate partner" : "First-party app"],
                  ["Balance held", app.registered ? money(app.mainBalance, app.currency) : ""],
                  ["Connected", dateTime(app.createdAt)],
                ]} />
                <div className="space-y-4">
                  <div><div className="mb-1 text-muted">Payment provider</div>{can("services.manage") && data ? <ProviderSelect app={app} response={data} onSaved={reload} /> : label(app.effectiveProvider)}</div>
                  <div className="flex flex-wrap gap-2">
                    {can("transactions.view") && <Link className="inline-flex h-9 items-center text-brand underline underline-offset-2" href={`/transactions?service=${encodeURIComponent(app.clientId)}`}>See transactions</Link>}
                    {app.registered && can("services.keys") && <Button onClick={() => setConfirm({ app, kind: "keys" })}>Replace keys</Button>}
                    {app.registered && can("services.manage") && <Button kind={app.status === "active" ? "danger" : "plain"} onClick={() => setConfirm({ app, kind: "status" })}>{app.status === "active" ? "Suspend" : "Reactivate"}</Button>}
                  </div>
                </div>
              </div>
            )}
            columns={[
              { head: "App", cell: (app) => <span className="font-medium">{app.name}</span> },
              { head: "Status", cell: (app) => <Status value={app.status} /> },
              { head: "Provider", cell: (app) => <span className="whitespace-nowrap">{label(app.effectiveProvider)}</span> },
              { head: "Customers", right: true, cell: (app) => count(app.customers) },
              { head: "Payments", right: true, cell: (app) => count(app.payments) },
              { head: "Failed", right: true, cell: (app) => count(app.failed) },
              { head: "Completed value", right: true, cell: (app) => money(app.volume, app.currency) },
              { head: "Last payment", right: true, cell: (app) => ago(app.lastPaymentAt) },
            ]} />
        </Panel>
        <Panel title="Messaging" note="Apps using maol_service for email, SMS, push, identity checks and files" flush>
          <Table caption="Apps connected to maol_service" rows={data?.messagingApps} loading={loading} rowKey={(row) => row.app} empty="maol_service has not reported any activity in this period."
            columns={[
              { head: "App", cell: (row) => can("messaging.view") ? <Link className="font-medium text-brand underline underline-offset-2" href={`/messaging?app=${encodeURIComponent(row.app)}`}>{appName(row.app)}</Link> : <span className="font-medium">{appName(row.app)}</span> },
              { head: "Own API key", cell: (row) => (row.hasKey ? "Yes" : "No") },
              { head: "Messages and checks", right: true, cell: (row) => count(row.messages) },
              { head: "Failed", right: true, cell: (row) => count(row.failed) },
              { head: "API requests", right: true, cell: (row) => count(row.requests) },
              { head: "Last active", right: true, cell: (row) => ago(row.lastAt) },
            ]} />
        </Panel>
      </div>
      {connecting && <ConnectDialog onClose={() => setConnecting(false)} onDone={(created) => { setConnecting(false); setKeys(created); reload(); }} />}
      {keys && <KeysDialog keys={keys} onClose={() => setKeys(undefined)} />}
      {confirm?.kind === "status" && (
        <Confirm title={`${suspending ? "Suspend" : "Reactivate"} ${confirm.app.name}?`} action={suspending ? "Suspend app" : "Reactivate app"} danger={suspending} onClose={() => setConfirm(undefined)}
          onConfirm={async () => { await api(`services/${id}/status`, { method: "PUT", body: { status: suspending ? "suspended" : "active" } }); setConfirm(undefined); reload(); }}>
          {suspending ? "Every request it makes will be refused straight away, so its customers cannot pay or withdraw until you reactivate it." : "It can make requests again with its current keys."}
        </Confirm>
      )}
      {confirm?.kind === "keys" && (
        <Confirm title={`Replace keys for ${confirm.app.name}?`} action="Replace keys" danger onClose={() => setConfirm(undefined)}
          onConfirm={async () => { const result = await api<{ credentials: Credentials }>(`services/${id}/keys`, { method: "POST" }); setConfirm(undefined); setKeys(result.credentials); reload(); }}>
          The current keys stop working immediately. The app cannot take payments until its server has the new ones.
        </Confirm>
      )}
    </>
  );
}

export default function AppsPage() {
  return <Guard permission="services.view"><Apps /></Guard>;
}
