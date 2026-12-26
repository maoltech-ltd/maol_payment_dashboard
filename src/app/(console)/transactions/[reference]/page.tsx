"use client";

import { ArrowLeft, Flag, RefreshCw, SearchCheck } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/components/session";
import { Button, Confirm, Empty, ErrorNote, Facts, Guard, Json, Mono, PageHeader, Panel, Status, Table, useAction } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { appName, dateTime, label, money } from "@/lib/format";
import type { Transaction, Webhook } from "@/lib/types";

interface VerifyResult { transaction: Transaction; providerResult?: { status?: string } & Record<string, unknown>; providerChecked: boolean; drifted: boolean }

function Detail() {
  // Client-side params arrive still encoded.
  const reference = decodeURIComponent(useParams<{ reference: string }>().reference);
  const path = `transactions/${encodeURIComponent(reference)}`;
  const { can } = useSession();
  const { data, error, reload } = useApi<{ transaction: Transaction; webhooks: Webhook[] }>(path);
  const { busy, error: actionError, run } = useAction();
  const [verified, setVerified] = useState<VerifyResult>();
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);

  if (!data) return error ? <ErrorNote message={error} retry={reload} /> : <Empty>Loading…</Empty>;
  const tx = data.transaction;
  const settled = tx.status !== "PENDING";
  const incoming = tx.direction === "credit" && ["DEPOSIT", "PAYMENT"].includes(tx.type.toUpperCase());
  const flagged = tx.metadata?.adminFlagged === true;

  // A settled payment is only compared with the provider; nothing changes.
  const check = () => run(async () => {
    const result = await api<VerifyResult>(`${path}/verify${settled ? "?force=true" : ""}`, { method: "POST" });
    setVerified(result);
    setMessage(result.drifted ? "The provider reports a different status from ours. Look into this one."
      : !result.providerChecked ? "The provider was not asked about this payment."
      : settled ? "The provider agrees with our record." : `Checked with the provider. The payment is now ${result.transaction.status.toLowerCase()}.`);
    reload();
  });

  return (
    <>
      <Link href="/transactions" className="mb-3 inline-flex items-center gap-1.5 text-muted hover:text-ink"><ArrowLeft size={15} aria-hidden />All transactions</Link>
      <PageHeader title={money(tx.amount, tx.currency)}>
        {can("transactions.manage") && (
          <>
            <Button busy={busy} onClick={check}><SearchCheck size={16} aria-hidden />{settled ? "Compare with provider" : "Check with provider"}</Button>
            {incoming && tx.status === "FAILED" && <Button disabled={busy} onClick={() => setConfirming(true)}><RefreshCw size={16} aria-hidden />Retry</Button>}
            {!flagged && <Button busy={busy} onClick={() => run(async () => { await api(`${path}/flag`, { method: "POST" }); setMessage("Flagged for review."); reload(); })}><Flag size={16} aria-hidden />Flag</Button>}
          </>
        )}
      </PageHeader>
      {actionError && <ErrorNote message={actionError} />}
      {message && <p role="status" className="mb-4 rounded-md border border-line bg-brand-wash px-4 py-3">{message}</p>}
      <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
        <div className="min-w-0 space-y-5">
          <Panel title="Payment">
            <Facts items={[
              ["Status", <span key="s" className="flex flex-wrap gap-4"><Status value={tx.status} />{flagged && <span className="inline-flex items-center gap-1.5"><Flag size={14} aria-hidden />Flagged for review</span>}</span>],
              ["Reference", <Mono key="r">{tx.reference}</Mono>],
              ["Type", `${label(tx.type.toUpperCase())}, ${tx.direction === "credit" ? "money in" : "money out"}`],
              ["Description", tx.description],
              ["App", appName(tx.serviceClientId)],
              ["Provider", label(tx.paymentProvider)],
              ["Method", tx.paymentMethod.replace(/_/g, " ")],
              ["Fee", money(tx.fee, tx.currency)],
              ["Total", money(tx.totalAmount, tx.currency)],
              ["Created", dateTime(tx.createdAt)],
              ["Last updated", dateTime(tx.updatedAt)],
            ]} />
          </Panel>
          <Panel title="Webhooks received" flush>
            <Table caption="Webhooks for this payment" rows={data.webhooks} rowKey={(row) => `${row.provider}${row.id}`} empty="The provider has not sent anything about this payment."
              expand={(row) => <Json title="Payload" value={row.payload} />}
              columns={[{ head: "Event", cell: (row) => row.event || "–" }, { head: "Status", cell: (row) => <Status value={row.status || "unknown"} /> }, { head: "Received", right: true, cell: (row) => dateTime(row.createdAt) }]} />
          </Panel>
          {verified?.providerResult && <Json title="Provider response" value={verified.providerResult} />}
        </div>
        <div className="min-w-0 space-y-5">
          <Panel title="People">
            <Facts items={[
              ["Customer", can("customers.view") ? <Link key="c" className="text-brand underline underline-offset-2" href={`/customers?search=${encodeURIComponent(tx.userId)}`}><Mono>{tx.userId}</Mono></Link> : <Mono key="c">{tx.userId}</Mono>],
              ["Recipient", tx.recipientName], ["Account", tx.recipientAccount], ["Bank", tx.recipientBank],
              ["Balance before", tx.preBalance], ["Balance after", tx.postBalance], ["IP address", tx.ipAddress],
            ]} />
          </Panel>
          {tx.metadata && <Json title="Metadata" value={tx.metadata} />}
        </div>
      </div>
      {confirming && (
        <Confirm title="Retry this payment?" action="Retry payment" onClose={() => setConfirming(false)}
          onConfirm={async () => { const result = await api<{ message: string }>(`${path}/retry`, { method: "POST" }); setMessage(result.message); setConfirming(false); reload(); }}>
          We ask the provider again. If it confirms the money arrived, the payment is completed and the customer&apos;s wallet is credited.
        </Confirm>
      )}
    </>
  );
}

export default function TransactionPage() {
  return <Guard permission="transactions.view"><Detail /></Guard>;
}
